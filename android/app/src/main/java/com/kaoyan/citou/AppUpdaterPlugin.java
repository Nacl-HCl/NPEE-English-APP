package com.kaoyan.citou;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import androidx.core.content.pm.PackageInfoCompat;
import com.getcapacitor.Bridge;
import com.getcapacitor.JSObject;
import com.getcapacitor.Logger;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {

    private static final String TAG = "AppUpdaterPlugin";
    private static final String UPDATER_PREFS = "CitouAppUpdaterPrefs";
    private static final String KEY_PENDING_BUNDLE_PATH = "pending_bundle_path";
    private static final String KEY_PENDING_BUNDLE_VERSION = "pending_bundle_version";
    private static final String KEY_PENDING_BOOT_ATTEMPTS = "pending_boot_attempts";
    private static final String KEY_PREVIOUS_BUNDLE_PATH = "previous_bundle_path";
    private static final String KEY_ACTIVE_OTA_VERSION = "active_ota_version";
    private static final String KEY_LAST_BINARY_VERSION_CODE = "last_binary_version_code";

    private static final String OTA_BUNDLES_DIR = "ota_bundles";
    private static final String OTA_TMP_DIR = "ota_tmp";
    private static final String APK_UPDATES_DIR = "apk_updates";
    private static final int MAX_REDIRECTS = 5;
    private static final long WATCHDOG_TIMEOUT_MS = 12000L;

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private Runnable activeWatchdogRunnable;

    /**
     * Must run in MainActivity.onCreate BEFORE super.onCreate(savedInstanceState)
     * so Capacitor Bridge reads the verified/rolled-back CAP_SERVER_PATH on startup.
     */
    public static void verifyPendingBundleBeforeBoot(Context context) {
        SharedPreferences updaterPrefs = context.getSharedPreferences(UPDATER_PREFS, Context.MODE_PRIVATE);
        SharedPreferences webPrefs = context.getSharedPreferences(
            com.getcapacitor.plugin.WebView.WEBVIEW_PREFS_NAME,
            Context.MODE_PRIVATE
        );

        long currentVersionCode = readNativeVersionCode(context);
        long lastBinaryVersionCode = updaterPrefs.getLong(KEY_LAST_BINARY_VERSION_CODE, -1L);

        if (lastBinaryVersionCode != currentVersionCode) {
            updaterPrefs
                .edit()
                .clear()
                .putLong(KEY_LAST_BINARY_VERSION_CODE, currentVersionCode)
                .apply();
            webPrefs
                .edit()
                .putString(com.getcapacitor.plugin.WebView.CAP_SERVER_PATH, "")
                .apply();
            deleteRecursively(new File(context.getFilesDir(), OTA_BUNDLES_DIR));
            return;
        }

        String pendingPath = updaterPrefs.getString(KEY_PENDING_BUNDLE_PATH, "");
        if (pendingPath == null || pendingPath.isEmpty()) {
            return;
        }

        int attempts = updaterPrefs.getInt(KEY_PENDING_BOOT_ATTEMPTS, 0);
        boolean validBundle = isBundleDirectoryValid(new File(pendingPath));
        if (attempts >= 1 || !validBundle) {
            String previousPath = updaterPrefs.getString(KEY_PREVIOUS_BUNDLE_PATH, "");
            String rollbackPath = (previousPath != null && !previousPath.isEmpty() && isBundleDirectoryValid(new File(previousPath)))
                ? previousPath
                : "";
            webPrefs
                .edit()
                .putString(com.getcapacitor.plugin.WebView.CAP_SERVER_PATH, rollbackPath)
                .apply();
            updaterPrefs
                .edit()
                .remove(KEY_PENDING_BUNDLE_PATH)
                .remove(KEY_PENDING_BUNDLE_VERSION)
                .remove(KEY_PENDING_BOOT_ATTEMPTS)
                .apply();
            deleteRecursively(new File(pendingPath));
            Logger.warn(TAG, "Rolled back unconfirmed OTA bundle before boot: " + pendingPath);
        } else {
            updaterPrefs.edit().putInt(KEY_PENDING_BOOT_ATTEMPTS, attempts + 1).apply();
        }
    }

    @Override
    protected void handleOnDestroy() {
        cancelWatchdog();
        executor.shutdownNow();
        super.handleOnDestroy();
    }

    @PluginMethod
    public void getAppInfo(PluginCall call) {
        Context context = getContext();
        SharedPreferences updaterPrefs = context.getSharedPreferences(UPDATER_PREFS, Context.MODE_PRIVATE);
        SharedPreferences webPrefs = context.getSharedPreferences(
            com.getcapacitor.plugin.WebView.WEBVIEW_PREFS_NAME,
            Context.MODE_PRIVATE
        );

        String persistedPath = webPrefs.getString(com.getcapacitor.plugin.WebView.CAP_SERVER_PATH, "");
        boolean usingOta = persistedPath != null && !persistedPath.isEmpty() && isBundleDirectoryValid(new File(persistedPath));
        String activeOtaVersion = usingOta ? updaterPrefs.getString(KEY_ACTIVE_OTA_VERSION, "") : "";

        JSObject ret = new JSObject();
        ret.put("nativeVersionCode", readNativeVersionCode(context));
        ret.put("nativeVersionName", readNativeVersionName(context));
        ret.put("packageName", context.getPackageName());
        ret.put("activeBundlePath", usingOta ? persistedPath : "");
        ret.put("isUsingOtaBundle", usingOta);
        ret.put("activeOtaVersion", activeOtaVersion != null ? activeOtaVersion : "");
        call.resolve(ret);
    }

    @PluginMethod
    public void fetchText(PluginCall call) {
        String url = call.getString("url");
        if (url == null || url.trim().isEmpty()) {
            call.reject("Missing url parameter");
            return;
        }
        int timeoutMs = call.getInt("timeoutMs", 15000);

        executor.execute(() -> {
            HttpURLConnection conn = null;
            try {
                conn = openUrlWithRedirects(url.trim(), timeoutMs);
                int status = conn.getResponseCode();
                InputStream stream = status >= 400 ? conn.getErrorStream() : conn.getInputStream();
                String body = stream != null ? readStreamAsUtf8(stream) : "";
                if (status < 200 || status >= 300) {
                    call.reject("HTTP " + status + " fetching " + url);
                    return;
                }
                JSObject ret = new JSObject();
                ret.put("status", status);
                ret.put("body", body);
                call.resolve(ret);
            } catch (Exception ex) {
                call.reject("Network error: " + ex.getMessage(), ex);
            } finally {
                if (conn != null) {
                    conn.disconnect();
                }
            }
        });
    }

    @PluginMethod
    public void notifyAppReady(PluginCall call) {
        cancelWatchdog();
        Context context = getContext();
        SharedPreferences updaterPrefs = context.getSharedPreferences(UPDATER_PREFS, Context.MODE_PRIVATE);
        String pendingPath = updaterPrefs.getString(KEY_PENDING_BUNDLE_PATH, "");
        String pendingVersion = updaterPrefs.getString(KEY_PENDING_BUNDLE_VERSION, "");

        if (pendingPath != null && !pendingPath.isEmpty()) {
            SharedPreferences.Editor editor = updaterPrefs.edit();
            if (pendingVersion != null && !pendingVersion.isEmpty()) {
                editor.putString(KEY_ACTIVE_OTA_VERSION, pendingVersion);
            }
            editor
                .remove(KEY_PENDING_BUNDLE_PATH)
                .remove(KEY_PENDING_BUNDLE_VERSION)
                .remove(KEY_PENDING_BOOT_ATTEMPTS)
                .apply();

            pruneOldOtaBundles(new File(context.getFilesDir(), OTA_BUNDLES_DIR), new File(pendingPath));
        }

        JSObject ret = new JSObject();
        ret.put("confirmed", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void applyWebBundle(PluginCall call) {
        String url = call.getString("url");
        String version = call.getString("version");
        String expectedSha256 = call.getString("sha256", "");

        if (url == null || url.trim().isEmpty()) {
            call.reject("Missing url parameter");
            return;
        }
        if (version == null || version.trim().isEmpty()) {
            call.reject("Missing version parameter");
            return;
        }

        Context context = getContext();
        String sanitizedVersion = sanitizeName(version.trim(), "bundle");
        File tmpDir = new File(context.getCacheDir(), OTA_TMP_DIR);
        File tmpZip = new File(tmpDir, "bundle-" + System.currentTimeMillis() + ".zip");
        File bundlesRoot = new File(context.getFilesDir(), OTA_BUNDLES_DIR);
        File targetDir = new File(bundlesRoot, sanitizedVersion + "_" + System.currentTimeMillis());

        executor.execute(() -> {
            try {
                ensureDirectory(tmpDir);
                emitProgress("ota", "downloading", 0, 0L, -1L);
                String actualSha256 = downloadFileWithSha256(url.trim(), tmpZip, "ota", 30000);

                if (expectedSha256 != null && !expectedSha256.trim().isEmpty()) {
                    if (!actualSha256.equalsIgnoreCase(expectedSha256.trim())) {
                        throw new IOException("SHA-256 mismatch for web bundle");
                    }
                }

                emitProgress("ota", "extracting", 100, tmpZip.length(), tmpZip.length());
                unzipSafely(tmpZip, targetDir);

                if (!isBundleDirectoryValid(targetDir)) {
                    throw new IOException("Invalid web bundle: missing index.html");
                }

                SharedPreferences updaterPrefs = context.getSharedPreferences(UPDATER_PREFS, Context.MODE_PRIVATE);
                SharedPreferences webPrefs = context.getSharedPreferences(
                    com.getcapacitor.plugin.WebView.WEBVIEW_PREFS_NAME,
                    Context.MODE_PRIVATE
                );

                String previousPath = webPrefs.getString(com.getcapacitor.plugin.WebView.CAP_SERVER_PATH, "");
                String targetPath = targetDir.getAbsolutePath();

                updaterPrefs
                    .edit()
                    .putString(KEY_PREVIOUS_BUNDLE_PATH, previousPath != null ? previousPath : "")
                    .putString(KEY_PENDING_BUNDLE_PATH, targetPath)
                    .putString(KEY_PENDING_BUNDLE_VERSION, version.trim())
                    .putInt(KEY_PENDING_BOOT_ATTEMPTS, 1)
                    .apply();

                webPrefs
                    .edit()
                    .putString(com.getcapacitor.plugin.WebView.CAP_SERVER_PATH, targetPath)
                    .apply();

                armWatchdog(targetPath, previousPath != null ? previousPath : "");

                Bridge currentBridge = getBridge();
                if (currentBridge == null) {
                    throw new IllegalStateException("Capacitor bridge is unavailable");
                }
                currentBridge.setServerBasePath(targetPath);

                JSObject ret = new JSObject();
                ret.put("applied", true);
                ret.put("version", version.trim());
                ret.put("path", targetPath);
                call.resolve(ret);
            } catch (Exception ex) {
                deleteRecursively(targetDir);
                call.reject("Failed to apply web bundle: " + ex.getMessage(), ex);
            } finally {
                if (tmpZip.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    tmpZip.delete();
                }
            }
        });
    }

    @PluginMethod
    public void resetToBuiltInBundle(PluginCall call) {
        cancelWatchdog();
        Context context = getContext();
        SharedPreferences updaterPrefs = context.getSharedPreferences(UPDATER_PREFS, Context.MODE_PRIVATE);
        SharedPreferences webPrefs = context.getSharedPreferences(
            com.getcapacitor.plugin.WebView.WEBVIEW_PREFS_NAME,
            Context.MODE_PRIVATE
        );

        long currentVersionCode = readNativeVersionCode(context);
        updaterPrefs
            .edit()
            .clear()
            .putLong(KEY_LAST_BINARY_VERSION_CODE, currentVersionCode)
            .apply();
        webPrefs
            .edit()
            .putString(com.getcapacitor.plugin.WebView.CAP_SERVER_PATH, "")
            .apply();

        deleteRecursively(new File(context.getFilesDir(), OTA_BUNDLES_DIR));

        Bridge currentBridge = getBridge();
        if (currentBridge != null) {
            currentBridge.setServerAssetPath("public");
        }

        JSObject ret = new JSObject();
        ret.put("reset", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void canInstallPackages(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("allowed", hasInstallPermission(getContext()));
        call.resolve(ret);
    }

    @PluginMethod
    public void openInstallPermissionSettings(PluginCall call) {
        launchInstallPermissionSettings(getContext());
        JSObject ret = new JSObject();
        ret.put("opened", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void downloadAndInstallApk(PluginCall call) {
        String url = call.getString("url");
        String expectedSha256 = call.getString("sha256", "");
        String rawFileName = call.getString("fileName", "kaoyan-english-update.apk");

        if (url == null || url.trim().isEmpty()) {
            call.reject("Missing url parameter");
            return;
        }

        String fileName = sanitizeApkFileName(rawFileName);
        Context context = getContext();
        File apkDir = new File(context.getCacheDir(), APK_UPDATES_DIR);
        File apkFile = new File(apkDir, fileName);

        executor.execute(() -> {
            try {
                ensureDirectory(apkDir);
                pruneOtherFiles(apkDir, fileName);

                emitProgress("apk", "downloading", 0, 0L, -1L);
                String actualSha256 = downloadFileWithSha256(url.trim(), apkFile, "apk", 60000);

                emitProgress("apk", "verifying", 100, apkFile.length(), apkFile.length());
                if (expectedSha256 != null && !expectedSha256.trim().isEmpty()) {
                    if (!actualSha256.equalsIgnoreCase(expectedSha256.trim())) {
                        //noinspection ResultOfMethodCallIgnored
                        apkFile.delete();
                        throw new IOException("SHA-256 mismatch for APK file");
                    }
                }

                if (!hasInstallPermission(context)) {
                    launchInstallPermissionSettings(context);
                    JSObject ret = new JSObject();
                    ret.put("status", "permission_required");
                    ret.put("fileName", fileName);
                    call.resolve(ret);
                    return;
                }

                launchApkInstaller(context, apkFile);
                JSObject ret = new JSObject();
                ret.put("status", "installer_launched");
                ret.put("fileName", fileName);
                call.resolve(ret);
            } catch (Exception ex) {
                if (apkFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    apkFile.delete();
                }
                call.reject("Failed to download or install APK: " + ex.getMessage(), ex);
            }
        });
    }

    @PluginMethod
    public void installCachedApk(PluginCall call) {
        String rawFileName = call.getString("fileName", "kaoyan-english-update.apk");
        String fileName = sanitizeApkFileName(rawFileName);
        Context context = getContext();
        File apkFile = new File(new File(context.getCacheDir(), APK_UPDATES_DIR), fileName);

        if (!apkFile.isFile() || apkFile.length() == 0) {
            call.reject("Cached APK file not found");
            return;
        }

        if (!hasInstallPermission(context)) {
            launchInstallPermissionSettings(context);
            JSObject ret = new JSObject();
            ret.put("status", "permission_required");
            ret.put("fileName", fileName);
            call.resolve(ret);
            return;
        }

        try {
            launchApkInstaller(context, apkFile);
            JSObject ret = new JSObject();
            ret.put("status", "installer_launched");
            ret.put("fileName", fileName);
            call.resolve(ret);
        } catch (Exception ex) {
            call.reject("Failed to launch installer: " + ex.getMessage(), ex);
        }
    }

    private void armWatchdog(String targetPath, String previousPath) {
        cancelWatchdog();
        activeWatchdogRunnable = () -> {
            Context context = getContext();
            if (context == null) {
                return;
            }
            SharedPreferences updaterPrefs = context.getSharedPreferences(UPDATER_PREFS, Context.MODE_PRIVATE);
            String pendingPath = updaterPrefs.getString(KEY_PENDING_BUNDLE_PATH, "");
            if (!targetPath.equals(pendingPath)) {
                return;
            }

            SharedPreferences webPrefs = context.getSharedPreferences(
                com.getcapacitor.plugin.WebView.WEBVIEW_PREFS_NAME,
                Context.MODE_PRIVATE
            );
            String rollbackPath = (!previousPath.isEmpty() && isBundleDirectoryValid(new File(previousPath)))
                ? previousPath
                : "";

            webPrefs
                .edit()
                .putString(com.getcapacitor.plugin.WebView.CAP_SERVER_PATH, rollbackPath)
                .apply();
            updaterPrefs
                .edit()
                .remove(KEY_PENDING_BUNDLE_PATH)
                .remove(KEY_PENDING_BUNDLE_VERSION)
                .remove(KEY_PENDING_BOOT_ATTEMPTS)
                .apply();

            Bridge currentBridge = getBridge();
            if (currentBridge != null) {
                if (rollbackPath.isEmpty()) {
                    currentBridge.setServerAssetPath("public");
                } else {
                    currentBridge.setServerBasePath(rollbackPath);
                }
            }
            deleteRecursively(new File(targetPath));
            Logger.warn(TAG, "Watchdog rolled back OTA bundle that did not confirm ready: " + targetPath);
        };
        mainHandler.postDelayed(activeWatchdogRunnable, WATCHDOG_TIMEOUT_MS);
    }

    private void cancelWatchdog() {
        if (activeWatchdogRunnable != null) {
            mainHandler.removeCallbacks(activeWatchdogRunnable);
            activeWatchdogRunnable = null;
        }
    }

    private void emitProgress(String kind, String stage, int progress, long bytesLoaded, long bytesTotal) {
        JSObject data = new JSObject();
        data.put("kind", kind);
        data.put("stage", stage);
        data.put("progress", progress);
        data.put("bytesLoaded", bytesLoaded);
        data.put("bytesTotal", bytesTotal);
        notifyListeners("updateProgress", data);
    }

    private String downloadFileWithSha256(String urlStr, File destFile, String kind, int timeoutMs) throws Exception {
        HttpURLConnection conn = null;
        File parent = destFile.getParentFile();
        if (parent != null) {
            ensureDirectory(parent);
        }

        try {
            conn = openUrlWithRedirects(urlStr, timeoutMs);
            int status = conn.getResponseCode();
            if (status < 200 || status >= 300) {
                throw new IOException("HTTP " + status + " downloading " + urlStr);
            }

            long totalBytes = conn.getContentLengthLong();
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] buffer = new byte[16384];
            long loadedBytes = 0L;
            int lastReportedPct = -1;

            try (
                InputStream in = new BufferedInputStream(conn.getInputStream());
                FileOutputStream out = new FileOutputStream(destFile)
            ) {
                int read;
                while ((read = in.read(buffer)) != -1) {
                    out.write(buffer, 0, read);
                    digest.update(buffer, 0, read);
                    loadedBytes += read;
                    if (totalBytes > 0) {
                        int pct = (int) Math.min(99L, (loadedBytes * 100L) / totalBytes);
                        if (pct != lastReportedPct) {
                            lastReportedPct = pct;
                            emitProgress(kind, "downloading", pct, loadedBytes, totalBytes);
                        }
                    } else if (loadedBytes % (64 * 1024) < buffer.length) {
                        emitProgress(kind, "downloading", -1, loadedBytes, -1L);
                    }
                }
                out.getFD().sync();
            }

            return bytesToHex(digest.digest());
        } finally {
            if (conn != null) {
                conn.disconnect();
            }
        }
    }

    private static HttpURLConnection openUrlWithRedirects(String urlStr, int timeoutMs) throws IOException {
        String currentUrl = urlStr;
        for (int i = 0; i <= MAX_REDIRECTS; i++) {
            URL url = new URL(currentUrl);
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setInstanceFollowRedirects(false);
            conn.setConnectTimeout(timeoutMs);
            conn.setReadTimeout(timeoutMs);
            conn.setRequestProperty("User-Agent", "Citou-Android-Updater/1.0");

            int status = conn.getResponseCode();
            if (
                status == HttpURLConnection.HTTP_MOVED_PERM ||
                status == HttpURLConnection.HTTP_MOVED_TEMP ||
                status == HttpURLConnection.HTTP_SEE_OTHER ||
                status == 307 ||
                status == 308
            ) {
                String location = conn.getHeaderField("Location");
                conn.disconnect();
                if (location == null || location.trim().isEmpty()) {
                    throw new IOException("Redirect without Location header");
                }
                currentUrl = new URL(url, location).toString();
                continue;
            }
            return conn;
        }
        throw new IOException("Too many redirects");
    }

    private static void unzipSafely(File zipFile, File targetDir) throws IOException {
        ensureDirectory(targetDir);
        String destRootCanonical = targetDir.getCanonicalPath();
        byte[] buffer = new byte[16384];

        try (ZipInputStream zis = new ZipInputStream(new BufferedInputStream(new java.io.FileInputStream(zipFile)))) {
            ZipEntry entry;
            while ((entry = zis.getNextEntry()) != null) {
                String entryName = entry.getName();
                if (entryName == null || entryName.isEmpty()) {
                    continue;
                }
                File destFile = new File(targetDir, entryName);
                String destCanonical = destFile.getCanonicalPath();
                if (!destCanonical.equals(destRootCanonical) && !destCanonical.startsWith(destRootCanonical + File.separator)) {
                    throw new SecurityException("Blocked unsafe zip entry: " + entryName);
                }

                if (entry.isDirectory()) {
                    ensureDirectory(destFile);
                } else {
                    File parent = destFile.getParentFile();
                    if (parent != null) {
                        ensureDirectory(parent);
                    }
                    try (FileOutputStream fos = new FileOutputStream(destFile)) {
                        int count;
                        while ((count = zis.read(buffer)) != -1) {
                            fos.write(buffer, 0, count);
                        }
                    }
                }
                zis.closeEntry();
            }
        }
    }

    private static boolean hasInstallPermission(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            return true;
        }
        return context.getPackageManager().canRequestPackageInstalls();
    }

    private static void launchInstallPermissionSettings(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Intent intent = new Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:" + context.getPackageName())
            );
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(intent);
        }
    }

    private static void launchApkInstaller(Context context, File apkFile) {
        Uri apkUri = FileProvider.getUriForFile(
            context,
            context.getPackageName() + ".fileprovider",
            apkFile
        );
        Intent intent = new Intent(Intent.ACTION_VIEW);
        intent.setDataAndType(apkUri, "application/vnd.android.package-archive");
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        context.startActivity(intent);
    }

    private static boolean isBundleDirectoryValid(File dir) {
        return dir != null && dir.isDirectory() && new File(dir, "index.html").isFile();
    }

    private static long readNativeVersionCode(Context context) {
        try {
            PackageManager pm = context.getPackageManager();
            PackageInfo info = pm.getPackageInfo(context.getPackageName(), 0);
            return PackageInfoCompat.getLongVersionCode(info);
        } catch (Exception ex) {
            return 1L;
        }
    }

    private static String readNativeVersionName(Context context) {
        try {
            PackageManager pm = context.getPackageManager();
            PackageInfo info = pm.getPackageInfo(context.getPackageName(), 0);
            return info.versionName != null ? info.versionName : "1.0.0";
        } catch (Exception ex) {
            return "1.0.0";
        }
    }

    private static String readStreamAsUtf8(InputStream stream) throws IOException {
        try (InputStream in = stream; ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            int read;
            while ((read = in.read(buffer)) != -1) {
                out.write(buffer, 0, read);
            }
            return out.toString(StandardCharsets.UTF_8.name());
        }
    }

    private static String bytesToHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            sb.append(String.format(Locale.ROOT, "%02x", b & 0xff));
        }
        return sb.toString();
    }

    private static String sanitizeName(String input, String fallback) {
        String cleaned = input.replaceAll("[^A-Za-z0-9._-]", "_");
        return cleaned.isEmpty() ? fallback : cleaned;
    }

    private static String sanitizeApkFileName(String rawName) {
        String base = rawName != null ? new File(rawName).getName() : "";
        String cleaned = sanitizeName(base, "kaoyan-english-update.apk");
        if (!cleaned.toLowerCase(Locale.ROOT).endsWith(".apk")) {
            cleaned = cleaned + ".apk";
        }
        return cleaned;
    }

    private static void ensureDirectory(File dir) throws IOException {
        if (!dir.exists() && !dir.mkdirs()) {
            throw new IOException("Unable to create directory: " + dir.getAbsolutePath());
        }
    }

    private static void pruneOldOtaBundles(File rootDir, File keepDir) {
        File[] children = rootDir.listFiles();
        if (children == null) {
            return;
        }
        String keepPath = keepDir.getAbsolutePath();
        for (File child : children) {
            if (!child.getAbsolutePath().equals(keepPath)) {
                deleteRecursively(child);
            }
        }
    }

    private static void pruneOtherFiles(File dir, String keepFileName) {
        File[] children = dir.listFiles();
        if (children == null) {
            return;
        }
        for (File child : children) {
            if (!child.getName().equals(keepFileName)) {
                deleteRecursively(child);
            }
        }
    }

    private static void deleteRecursively(File target) {
        if (target == null || !target.exists()) {
            return;
        }
        if (target.isDirectory()) {
            File[] children = target.listFiles();
            if (children != null) {
                for (File child : children) {
                    deleteRecursively(child);
                }
            }
        }
        //noinspection ResultOfMethodCallIgnored
        target.delete();
    }
}
