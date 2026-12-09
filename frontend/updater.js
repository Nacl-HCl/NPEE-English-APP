import { Capacitor, registerPlugin } from "@capacitor/core";
import {
  applyMirrorPrefix,
  evaluateUpdate,
  formatBytes,
  getUpdateIdentityKey,
  normalizeMirrorPrefix
} from "./updater_core.js";

const AppUpdater = registerPlugin("AppUpdater");

const DISMISSED_KEY = "citou_updater_dismissed_key";
const MIRROR_PREFIX_KEY = "citou_update_mirror_prefix";

const BUILTIN_WEB_VERSION = typeof __APP_WEB_VERSION__ !== "undefined" ? __APP_WEB_VERSION__ : "0.1.0";
const BUILTIN_WEB_BUILD = typeof __APP_WEB_BUILD__ !== "undefined" ? Number(__APP_WEB_BUILD__) : 0;
const PRIMARY_MANIFEST_URL =
  typeof __UPDATE_MANIFEST_URL__ !== "undefined"
    ? __UPDATE_MANIFEST_URL__
    : "https://nacl-hcl.github.io/NPEE-English-APP/version.json";
const FALLBACK_MANIFEST_URL =
  typeof __UPDATE_FALLBACK_MANIFEST_URL__ !== "undefined"
    ? __UPDATE_FALLBACK_MANIFEST_URL__
    : "https://github.com/Nacl-HCl/NPEE-English-APP/releases/latest/download/version.json";

const updaterState = {
  isNative: Capacitor.isNativePlatform(),
  checking: false,
  busy: false,
  progress: null,
  statusText: "",
  errorText: "",
  permissionPendingFile: "",
  appInfo: {
    nativeVersionCode: 1,
    nativeVersionName: "1.0.0",
    isUsingOtaBundle: false,
    activeOtaVersion: ""
  },
  evaluation: null,
  manifest: null
};

let progressListenerAttached = false;

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getMirrorPrefix() {
  try {
    return normalizeMirrorPrefix(localStorage.getItem(MIRROR_PREFIX_KEY) || "");
  } catch {
    return "";
  }
}

function saveMirrorPrefix(value) {
  const cleaned = normalizeMirrorPrefix(value);
  try {
    if (cleaned) {
      localStorage.setItem(MIRROR_PREFIX_KEY, cleaned);
    } else {
      localStorage.removeItem(MIRROR_PREFIX_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
  return cleaned;
}

function appendCacheBuster(url) {
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}t=${Date.now()}`;
}

async function fetchJsonText(url) {
  const bustUrl = appendCacheBuster(url);
  if (updaterState.isNative) {
    const res = await AppUpdater.fetchText({ url: bustUrl, timeoutMs: 12000 });
    return JSON.parse(res.body);
  }
  const resp = await fetch(bustUrl, { cache: "no-store" });
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status}`);
  }
  return await resp.json();
}

async function fetchManifestWithFallback() {
  const mirror = getMirrorPrefix();
  const candidates = [];

  if (PRIMARY_MANIFEST_URL) {
    candidates.push(PRIMARY_MANIFEST_URL);
  }
  if (FALLBACK_MANIFEST_URL) {
    const mirroredFallback = applyMirrorPrefix(FALLBACK_MANIFEST_URL, mirror);
    if (mirroredFallback !== FALLBACK_MANIFEST_URL) {
      candidates.push(mirroredFallback);
    }
    candidates.push(FALLBACK_MANIFEST_URL);
  }

  let lastError = null;
  for (const url of candidates) {
    try {
      const data = await fetchJsonText(url);
      if (data && typeof data === "object" && data.webVersion) {
        return data;
      }
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error("无法获取版本清单");
}

async function refreshAppInfo() {
  if (!updaterState.isNative) {
    return updaterState.appInfo;
  }
  try {
    const info = await AppUpdater.getAppInfo();
    updaterState.appInfo = {
      nativeVersionCode: Number(info.nativeVersionCode || 1),
      nativeVersionName: String(info.nativeVersionName || "1.0.0"),
      isUsingOtaBundle: Boolean(info.isUsingOtaBundle),
      activeOtaVersion: String(info.activeOtaVersion || "")
    };
  } catch {
    // keep defaults
  }
  return updaterState.appInfo;
}

function getCurrentVersionSnapshot() {
  return {
    webVersion: BUILTIN_WEB_VERSION,
    webBuildNumber: BUILTIN_WEB_BUILD,
    nativeVersionCode: updaterState.appInfo.nativeVersionCode,
    nativeVersionName: updaterState.appInfo.nativeVersionName,
    isNative: updaterState.isNative
  };
}

function updateTopBarIndicator(hasUpdate) {
  const dot = document.getElementById("top-update-dot");
  if (!dot) return;
  dot.classList.toggle("hidden", !hasUpdate);
}

function openUpdateModal() {
  const modal = document.getElementById("update-modal");
  if (!modal) return;
  modal.classList.remove("hidden");
  renderUpdateModal();
}

function closeUpdateModal() {
  const modal = document.getElementById("update-modal");
  if (!modal) return;
  modal.classList.add("hidden");
}

function dismissCurrentUpdateNotice() {
  const key = getUpdateIdentityKey(updaterState.manifest);
  if (key) {
    try {
      localStorage.setItem(DISMISSED_KEY, key);
    } catch {
      // ignore
    }
  }
  closeUpdateModal();
}

function renderStatusSummary(ev) {
  if (updaterState.checking) {
    return `<div class="update-banner info">正在检查 GitHub Pages 与 Releases 最新版本...</div>`;
  }
  if (updaterState.errorText) {
    return `<div class="update-banner error">${escapeHtml(updaterState.errorText)}</div>`;
  }
  if (!ev) {
    return `<div class="update-banner info">点击「立即检查」获取最新版本信息。</div>`;
  }

  const latest = ev.latest;
  const webSize = formatBytes(latest.webBundle?.size);
  const apkSize = formatBytes(latest.apk?.size);

  if (ev.mode === "ota") {
    return `
      <div class="update-banner accent">
        <div class="update-banner-head">
          <strong>发现前端热更新 · ${escapeHtml(latest.webVersion)}</strong>
          ${webSize ? `<span class="update-size-chip">${escapeHtml(webSize)}</span>` : ""}
        </div>
        <p>无需重新下载安装包，1~2 秒自动同步最新页面与功能，保留全部登录状态与配置。</p>
      </div>
    `;
  }

  if (ev.mode === "apk_required") {
    return `
      <div class="update-banner warn">
        <div class="update-banner-head">
          <strong>需要升级安装包 · v${escapeHtml(latest.nativeVersionName || latest.webVersion)}</strong>
          ${apkSize ? `<span class="update-size-chip">${escapeHtml(apkSize)}</span>` : ""}
        </div>
        <p>本次包含原生层改动，将在应用内下载新版 APK 并直接覆盖安装，无需卸载旧版。</p>
      </div>
    `;
  }

  if (ev.mode === "apk_optional") {
    return `
      <div class="update-banner accent">
        <div class="update-banner-head">
          <strong>发现新版本安装包 · v${escapeHtml(latest.nativeVersionName || latest.webVersion)}</strong>
          ${apkSize ? `<span class="update-size-chip">${escapeHtml(apkSize)}</span>` : ""}
        </div>
        <p>可直接下载新版 APK 覆盖安装，现有本地设置与账号保持不变。</p>
      </div>
    `;
  }

  return `<div class="update-banner ok">当前已是最新版本，无需更新。</div>`;
}

function renderProgressBar() {
  if (!updaterState.busy && !updaterState.statusText) return "";
  const pct = updaterState.progress?.progress;
  const hasKnownPct = typeof pct === "number" && pct >= 0;
  const barWidth = hasKnownPct ? Math.min(100, Math.max(4, pct)) : 38;
  const loaded = formatBytes(updaterState.progress?.bytesLoaded);
  const total = formatBytes(updaterState.progress?.bytesTotal);
  const sizeHint = loaded ? (total ? `${loaded} / ${total}` : loaded) : "";

  return `
    <div class="update-progress-wrap">
      <div class="update-progress-meta">
        <span>${escapeHtml(updaterState.statusText || "处理中...")}</span>
        <span>${hasKnownPct ? `${pct}%` : escapeHtml(sizeHint)}</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill ${hasKnownPct ? "" : "indeterminate"}" style="width: ${barWidth}%;"></div>
      </div>
    </div>
  `;
}

function renderActionButtons(ev) {
  if (updaterState.busy) {
    return `
      <div class="update-actions">
        <button class="btn btn-primary" type="button" disabled>正在更新，请勿关闭...</button>
      </div>
    `;
  }

  if (updaterState.permissionPendingFile) {
    return `
      <div class="update-actions">
        <button class="btn btn-primary" id="update-resume-install-btn" type="button">已开启权限，继续覆盖安装</button>
        <button class="btn btn-ghost" id="update-close-btn" type="button">稍后再说</button>
      </div>
    `;
  }

  if (!updaterState.isNative) {
    return `
      <div class="update-actions">
        <button class="btn btn-primary" id="update-check-btn" type="button" ${updaterState.checking ? "disabled" : ""}>立即检查</button>
        <button class="btn btn-ghost" id="update-close-btn" type="button">关闭</button>
      </div>
    `;
  }

  if (ev?.mode === "ota") {
    return `
      <div class="update-actions">
        <button class="btn btn-primary" id="update-apply-ota-btn" type="button">立即热更新</button>
        <button class="btn btn-ghost" id="update-dismiss-btn" type="button">稍后再说</button>
      </div>
    `;
  }

  if (ev?.mode === "apk_required" || ev?.mode === "apk_optional") {
    return `
      <div class="update-actions">
        <button class="btn btn-primary" id="update-apply-apk-btn" type="button">下载并覆盖安装</button>
        <button class="btn btn-ghost" id="update-dismiss-btn" type="button">稍后再说</button>
      </div>
    `;
  }

  return `
    <div class="update-actions">
      <button class="btn btn-primary" id="update-check-btn" type="button" ${updaterState.checking ? "disabled" : ""}>重新检查</button>
      <button class="btn btn-ghost" id="update-close-btn" type="button">关闭</button>
    </div>
  `;
}

function renderUpdateModal() {
  const container = document.getElementById("update-modal-body");
  if (!container) return;

  const ev = updaterState.evaluation;
  const info = updaterState.appInfo;
  const mirrorPrefix = getMirrorPrefix();
  const modeBadge = !updaterState.isNative
    ? "网页端"
    : info.isUsingOtaBundle
      ? "热更新模式"
      : "内置版本";
  const currentWebLabel = BUILTIN_WEB_BUILD > 0 ? `${BUILTIN_WEB_VERSION} (#${BUILTIN_WEB_BUILD})` : BUILTIN_WEB_VERSION;
  const currentNativeLabel = updaterState.isNative
    ? `v${info.nativeVersionName} (code ${info.nativeVersionCode})`
    : "浏览器运行";
  const notes = ev?.latest?.notes ? String(ev.latest.notes).trim() : "";

  const canManualApk =
    updaterState.isNative &&
    !updaterState.busy &&
    ev?.canFallbackToApk &&
    ev?.mode === "ota" &&
    Boolean(ev?.latest?.apk?.url);

  container.innerHTML = `
    <div class="modal-header">
      <h3 class="modal-title">应用更新</h3>
      <button class="btn btn-ghost btn-sm" id="update-modal-x-btn" type="button" ${updaterState.busy ? "disabled" : ""}>关闭</button>
    </div>

    <div class="update-version-grid">
      <div class="update-version-item">
        <span class="update-version-label">当前前端</span>
        <strong class="update-version-value">${escapeHtml(currentWebLabel)}</strong>
      </div>
      <div class="update-version-item">
        <span class="update-version-label">安装包内核</span>
        <strong class="update-version-value">${escapeHtml(currentNativeLabel)}</strong>
      </div>
      <div class="update-version-item">
        <span class="update-version-label">运行模式</span>
        <span class="update-mode-badge ${info.isUsingOtaBundle ? "ota" : ""}">${escapeHtml(modeBadge)}</span>
      </div>
    </div>

    ${renderStatusSummary(ev)}

    ${notes ? `<div class="update-notes"><span class="update-notes-label">更新说明</span><p>${escapeHtml(notes)}</p></div>` : ""}

    ${renderProgressBar()}

    ${renderActionButtons(ev)}

    <details class="update-advanced">
      <summary>高级设置与工具</summary>
      <div class="update-advanced-body">
        <label class="auth-field">
          <span>GitHub 下载加速前缀（可选，留空直连）</span>
          <div class="update-mirror-row">
            <input id="update-mirror-input" type="url" autocomplete="off" spellcheck="false" value="${escapeHtml(mirrorPrefix)}" placeholder="例如 https://gh-proxy.com/" />
            <button class="btn btn-ghost btn-sm" id="update-save-mirror-btn" type="button">保存</button>
          </div>
        </label>

        <div class="update-advanced-links">
          <button class="auth-server-link" id="update-force-check-btn" type="button" ${updaterState.checking || updaterState.busy ? "disabled" : ""}>手动刷新版本信息</button>
          ${canManualApk ? `<button class="auth-server-link" id="update-fallback-apk-btn" type="button">改为下载完整 APK 覆盖安装</button>` : ""}
          ${updaterState.isNative && info.isUsingOtaBundle && !updaterState.busy ? `<button class="auth-server-link danger" id="update-reset-ota-btn" type="button">回退到安装包内置版本</button>` : ""}
        </div>
      </div>
    </details>
  `;

  bindModalEvents();
}

function bindModalEvents() {
  document.getElementById("update-modal-x-btn")?.addEventListener("click", closeUpdateModal);
  document.getElementById("update-close-btn")?.addEventListener("click", closeUpdateModal);
  document.getElementById("update-dismiss-btn")?.addEventListener("click", dismissCurrentUpdateNotice);
  document.getElementById("update-check-btn")?.addEventListener("click", () => checkForUpdates({ silent: false }));
  document.getElementById("update-force-check-btn")?.addEventListener("click", () => checkForUpdates({ silent: false }));
  document.getElementById("update-apply-ota-btn")?.addEventListener("click", runOtaUpdate);
  document.getElementById("update-apply-apk-btn")?.addEventListener("click", runApkUpdate);
  document.getElementById("update-fallback-apk-btn")?.addEventListener("click", runApkUpdate);
  document.getElementById("update-resume-install-btn")?.addEventListener("click", resumeCachedApkInstall);
  document.getElementById("update-reset-ota-btn")?.addEventListener("click", resetToBuiltIn);

  document.getElementById("update-save-mirror-btn")?.addEventListener("click", () => {
    const input = document.getElementById("update-mirror-input");
    const saved = saveMirrorPrefix(input?.value || "");
    if (input) input.value = saved;
    updaterState.errorText = "";
    updaterState.statusText = saved ? "已保存加速前缀，正在重新检查..." : "已清除加速前缀，使用直连检查...";
    renderUpdateModal();
    checkForUpdates({ silent: false });
  });
}

async function attachProgressListener() {
  if (!updaterState.isNative || progressListenerAttached) return;
  progressListenerAttached = true;
  try {
    await AppUpdater.addListener("updateProgress", (event) => {
      updaterState.progress = event;
      if (event.stage === "downloading") {
        updaterState.statusText = event.kind === "apk" ? "正在下载新版安装包..." : "正在下载热更新资源...";
      } else if (event.stage === "extracting") {
        updaterState.statusText = "正在解压并切换资源...";
      } else if (event.stage === "verifying") {
        updaterState.statusText = "正在校验文件完整性...";
      }
      renderUpdateModal();
    });
  } catch {
    progressListenerAttached = false;
  }
}

async function checkForUpdates({ silent = false } = {}) {
  if (updaterState.checking || updaterState.busy) return;
  updaterState.checking = true;
  updaterState.errorText = "";
  if (!silent) {
    updaterState.statusText = "";
    renderUpdateModal();
  }

  try {
    await refreshAppInfo();
    const manifest = await fetchManifestWithFallback();
    const evaluation = evaluateUpdate(manifest, getCurrentVersionSnapshot());
    updaterState.manifest = manifest;
    updaterState.evaluation = evaluation;
    updaterState.statusText = "";
    updateTopBarIndicator(evaluation.hasUpdate);

    if (silent && evaluation.hasUpdate) {
      const key = getUpdateIdentityKey(manifest);
      let dismissedKey = "";
      try {
        dismissedKey = localStorage.getItem(DISMISSED_KEY) || "";
      } catch {
        dismissedKey = "";
      }
      if (key && dismissedKey !== key) {
        openUpdateModal();
      }
    }
  } catch (err) {
    if (!silent) {
      updaterState.errorText = `检查更新失败：${err?.message || "网络超时，可在下方高级设置配置 GitHub 加速前缀"}`;
      updaterState.statusText = "";
    }
  } finally {
    updaterState.checking = false;
    if (!silent) {
      renderUpdateModal();
    }
  }
}

async function runOtaUpdate() {
  const bundle = updaterState.evaluation?.latest?.webBundle;
  if (!bundle?.url || updaterState.busy) return;

  await attachProgressListener();
  updaterState.busy = true;
  updaterState.errorText = "";
  updaterState.progress = { kind: "ota", stage: "downloading", progress: 0, bytesLoaded: 0, bytesTotal: bundle.size || -1 };
  updaterState.statusText = "正在准备热更新...";
  renderUpdateModal();

  const mirror = getMirrorPrefix();
  const urls = [bundle.url];
  if (bundle.fallbackUrl) {
    const mirrored = applyMirrorPrefix(bundle.fallbackUrl, mirror);
    if (mirrored !== bundle.fallbackUrl) urls.push(mirrored);
    urls.push(bundle.fallbackUrl);
  }

  let lastErr = null;
  for (const url of urls) {
    try {
      await AppUpdater.applyWebBundle({
        url,
        version: updaterState.evaluation.latest.webVersion,
        sha256: bundle.sha256 || ""
      });
      updaterState.statusText = "资源已切换，正在重载界面...";
      renderUpdateModal();
      return;
    } catch (err) {
      lastErr = err;
    }
  }

  updaterState.busy = false;
  updaterState.progress = null;
  updaterState.statusText = "";
  updaterState.errorText = `热更新失败：${lastErr?.message || "请检查网络或配置加速前缀"}`;
  renderUpdateModal();
}

async function runApkUpdate() {
  const apk = updaterState.evaluation?.latest?.apk;
  if (!apk?.url || updaterState.busy) return;

  await attachProgressListener();
  updaterState.busy = true;
  updaterState.errorText = "";
  updaterState.permissionPendingFile = "";
  updaterState.progress = { kind: "apk", stage: "downloading", progress: 0, bytesLoaded: 0, bytesTotal: apk.size || -1 };
  updaterState.statusText = "正在下载新版 APK...";
  renderUpdateModal();

  const mirror = getMirrorPrefix();
  const urls = [];
  const mirrored = applyMirrorPrefix(apk.url, mirror);
  if (mirrored !== apk.url) urls.push(mirrored);
  urls.push(apk.url);

  let lastErr = null;
  for (const url of urls) {
    try {
      const res = await AppUpdater.downloadAndInstallApk({
        url,
        sha256: apk.sha256 || "",
        fileName: apk.fileName || "kaoyan-english-update.apk"
      });
      updaterState.busy = false;
      updaterState.progress = null;
      if (res?.status === "permission_required") {
        updaterState.permissionPendingFile = res.fileName || apk.fileName || "kaoyan-english-update.apk";
        updaterState.statusText = "请在系统设置中允许「安装未知应用」，返回后点击继续覆盖安装。";
      } else {
        updaterState.statusText = "已调起系统安装器，请确认「更新」完成覆盖安装。";
      }
      renderUpdateModal();
      return;
    } catch (err) {
      lastErr = err;
    }
  }

  updaterState.busy = false;
  updaterState.progress = null;
  updaterState.statusText = "";
  updaterState.errorText = `安装包下载失败：${lastErr?.message || "可在下方高级设置填写 GitHub 加速前缀"}`;
  renderUpdateModal();
}

async function resumeCachedApkInstall() {
  if (!updaterState.permissionPendingFile || updaterState.busy) return;
  try {
    const res = await AppUpdater.installCachedApk({
      fileName: updaterState.permissionPendingFile
    });
    if (res?.status === "permission_required") {
      updaterState.errorText = "尚未开启「允许安装未知应用」权限，请先在系统设置中开启。";
    } else {
      updaterState.permissionPendingFile = "";
      updaterState.errorText = "";
      updaterState.statusText = "已调起系统安装器，请确认「更新」完成覆盖安装。";
    }
  } catch (err) {
    updaterState.errorText = err?.message || "无法继续安装";
  }
  renderUpdateModal();
}

async function resetToBuiltIn() {
  if (!updaterState.isNative || updaterState.busy) return;
  updaterState.busy = true;
  updaterState.statusText = "正在恢复内置版本...";
  renderUpdateModal();
  try {
    await AppUpdater.resetToBuiltInBundle();
  } catch (err) {
    updaterState.busy = false;
    updaterState.statusText = "";
    updaterState.errorText = err?.message || "回退失败";
    renderUpdateModal();
  }
}

function initUpdater() {
  if (updaterState.isNative) {
    AppUpdater.notifyAppReady().catch(() => {});
  }

  document.getElementById("top-update-btn")?.addEventListener("click", () => {
    openUpdateModal();
    checkForUpdates({ silent: false });
  });

  document.getElementById("update-modal")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget && !updaterState.busy) {
      closeUpdateModal();
    }
  });

  setTimeout(() => {
    checkForUpdates({ silent: true });
  }, 2500);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initUpdater, { once: true });
} else {
  initUpdater();
}
