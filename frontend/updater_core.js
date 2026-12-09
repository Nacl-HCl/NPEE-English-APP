const GITHUB_HOST_RE = /^https:\/\/(?:github\.com|raw\.githubusercontent\.com|objects\.githubusercontent\.com|release-assets\.githubusercontent\.com)\//i;

export function parseSemver(version) {
  if (typeof version !== "string") return null;
  const trimmed = version.trim();
  const match = /^v?(\d+)\.(\d+)(?:\.(\d+))?$/.exec(trimmed);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3] ?? 0)];
}

export function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return null;
  for (let i = 0; i < 3; i += 1) {
    if (pa[i] > pb[i]) return 1;
    if (pa[i] < pb[i]) return -1;
  }
  return 0;
}

export function normalizeMirrorPrefix(prefix) {
  if (typeof prefix !== "string") return "";
  const trimmed = prefix.trim();
  if (!trimmed) return "";
  if (!/^https?:\/\//i.test(trimmed)) return "";
  if (trimmed.endsWith("/") || trimmed.endsWith("=")) {
    return trimmed;
  }
  return `${trimmed}/`;
}

export function applyMirrorPrefix(url, prefix) {
  if (typeof url !== "string" || !url.trim()) return "";
  const cleanUrl = url.trim();
  const cleanPrefix = normalizeMirrorPrefix(prefix);
  if (!cleanPrefix) return cleanUrl;
  if (cleanUrl.startsWith(cleanPrefix)) return cleanUrl;
  if (!GITHUB_HOST_RE.test(cleanUrl)) return cleanUrl;
  return `${cleanPrefix}${cleanUrl}`;
}

export function formatBytes(bytes) {
  const n = Number(bytes || 0);
  if (!Number.isFinite(n) || n <= 0) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function getUpdateIdentityKey(manifest) {
  if (!manifest) return "";
  const webVer = manifest.webVersion || "";
  const webBuild = Number(manifest.webBuildNumber || 0);
  const nativeCode = Number(manifest.nativeVersionCode || 0);
  return `${webVer}#${webBuild}#${nativeCode}`;
}

export function evaluateUpdate(manifest, current) {
  const safeManifest = manifest && typeof manifest === "object" ? manifest : {};
  const safeCurrent = current && typeof current === "object" ? current : {};

  const currentWebVersion = String(safeCurrent.webVersion || "0.0.0");
  const currentWebBuild = Number(safeCurrent.webBuildNumber || 0);
  const currentNativeCode = Number(safeCurrent.nativeVersionCode || 1);
  const currentNativeName = String(safeCurrent.nativeVersionName || "1.0.0");
  const isNative = Boolean(safeCurrent.isNative);

  const latestWebVersion = String(safeManifest.webVersion || "");
  const latestWebBuild = Number(safeManifest.webBuildNumber || 0);
  const latestNativeCode = Number(safeManifest.nativeVersionCode || 0);
  const latestNativeName = String(safeManifest.nativeVersionName || "");
  const minNativeVersionCode = Number(safeManifest.minNativeVersionCode || 1);

  const hasApkUrl = Boolean(safeManifest.apk?.url);
  const hasWebBundleUrl = Boolean(safeManifest.webBundle?.url);

  const needsNativeApk = isNative && hasApkUrl && minNativeVersionCode > currentNativeCode;

  let hasNewerWeb = false;
  if (latestWebVersion) {
    const semverCmp = compareSemver(latestWebVersion, currentWebVersion);
    if (semverCmp !== null) {
      if (semverCmp > 0) {
        hasNewerWeb = true;
      } else if (semverCmp === 0 && latestWebBuild > currentWebBuild) {
        hasNewerWeb = true;
      }
    } else if (latestWebBuild > currentWebBuild) {
      hasNewerWeb = true;
    }
  }

  const hasNewerApk = isNative && hasApkUrl && latestNativeCode > currentNativeCode;

  let mode = "up_to_date";
  if (needsNativeApk) {
    mode = "apk_required";
  } else if (hasNewerWeb && hasWebBundleUrl) {
    mode = "ota";
  } else if (hasNewerApk) {
    mode = "apk_optional";
  }

  return {
    hasUpdate: mode !== "up_to_date",
    mode,
    canFallbackToApk: hasNewerApk,
    current: {
      webVersion: currentWebVersion,
      webBuildNumber: currentWebBuild,
      nativeVersionCode: currentNativeCode,
      nativeVersionName: currentNativeName,
      isNative
    },
    latest: {
      webVersion: latestWebVersion,
      webBuildNumber: latestWebBuild,
      nativeVersionCode: latestNativeCode,
      nativeVersionName: latestNativeName,
      minNativeVersionCode,
      publishedAt: safeManifest.publishedAt || "",
      notes: safeManifest.notes || "",
      webBundle: safeManifest.webBundle || null,
      apk: safeManifest.apk || null
    }
  };
}
