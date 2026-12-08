import { createClient } from "@supabase/supabase-js";

export const STORAGE_KEY_URL = "supabase_url";
export const STORAGE_KEY_ANON_KEY = "supabase_anon_key";

const PLACEHOLDER_URLS = new Set(["", "https://your-project-ref.supabase.co"]);
const PLACEHOLDER_KEYS = new Set(["", "your-supabase-anon-key"]);

let _cachedClient = null;
let _cachedKey = "";

/**
 * Trim whitespace and strip trailing slashes from a Supabase Project URL.
 */
export function normalizeUrl(raw) {
  return String(raw || "")
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/(rest|auth|storage|realtime)\/v1$/i, "")
    .replace(/\/+$/, "");
}

function readStorageItem(key) {
  try {
    if (typeof window === "undefined" || !window.localStorage) return "";
    return String(window.localStorage.getItem(key) || "").trim();
  } catch {
    return "";
  }
}

export function getStoredConfig() {
  const url = normalizeUrl(readStorageItem(STORAGE_KEY_URL));
  const anonKey = readStorageItem(STORAGE_KEY_ANON_KEY);
  return {
    url: PLACEHOLDER_URLS.has(url) ? "" : url,
    anonKey: PLACEHOLDER_KEYS.has(anonKey) ? "" : anonKey,
  };
}

export function getEnvConfig() {
  const env = typeof import.meta !== "undefined" && import.meta.env ? import.meta.env : {};
  const url = normalizeUrl(env.VITE_SUPABASE_URL || "");
  const anonKey = String(env.VITE_SUPABASE_ANON_KEY || "").trim();
  return {
    url: PLACEHOLDER_URLS.has(url) ? "" : url,
    anonKey: PLACEHOLDER_KEYS.has(anonKey) ? "" : anonKey,
  };
}

/**
 * Resolve active Supabase credentials: localStorage first, then Vite build env fallback.
 */
export function getConfig() {
  const stored = getStoredConfig();
  if (stored.url && stored.anonKey) {
    return { url: stored.url, anonKey: stored.anonKey, source: "localStorage" };
  }
  const envCfg = getEnvConfig();
  if (envCfg.url && envCfg.anonKey) {
    return { url: envCfg.url, anonKey: envCfg.anonKey, source: "env" };
  }
  return { url: "", anonKey: "", source: "none" };
}

export function hasConfig() {
  const cfg = getConfig();
  return Boolean(cfg.url && cfg.anonKey);
}

export function resetClient() {
  _cachedClient = null;
  _cachedKey = "";
}

export function getClient() {
  const cfg = getConfig();
  if (!cfg.url || !cfg.anonKey) {
    const err = new Error("尚未配置 Supabase 连接信息，请先填写 Project URL 与 Anon Key");
    err.code = "SUPABASE_NOT_CONFIGURED";
    throw err;
  }
  const cacheKey = `${cfg.url}|${cfg.anonKey}`;
  if (_cachedClient && _cachedKey === cacheKey) {
    return _cachedClient;
  }
  _cachedClient = createClient(cfg.url, cfg.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  _cachedKey = cacheKey;
  return _cachedClient;
}

export function validateConfigInputs(url, anonKey) {
  const normalizedUrl = normalizeUrl(url);
  const trimmedKey = String(anonKey || "").trim();

  if (!normalizedUrl || PLACEHOLDER_URLS.has(normalizedUrl)) {
    return { valid: false, url: normalizedUrl, anonKey: trimmedKey, error: "请输入有效的 Supabase Project URL" };
  }
  let parsed;
  try {
    parsed = new URL(normalizedUrl);
  } catch {
    return { valid: false, url: normalizedUrl, anonKey: trimmedKey, error: "Project URL 格式不正确，需以 https:// 开头" };
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { valid: false, url: normalizedUrl, anonKey: trimmedKey, error: "Project URL 仅支持 https:// 或 http:// 协议" };
  }
  if (!trimmedKey || PLACEHOLDER_KEYS.has(trimmedKey)) {
    return { valid: false, url: normalizedUrl, anonKey: trimmedKey, error: "请输入 Supabase Anon Key" };
  }
  if (/\s/.test(trimmedKey) || trimmedKey.length < 20) {
    return { valid: false, url: normalizedUrl, anonKey: trimmedKey, error: "Anon Key 格式似乎不正确，请完整复制后再试" };
  }
  return { valid: true, url: normalizedUrl, anonKey: trimmedKey, error: "" };
}

export function saveConfig(url, anonKey) {
  const checked = validateConfigInputs(url, anonKey);
  if (!checked.valid) {
    throw new Error(checked.error);
  }
  try {
    window.localStorage.setItem(STORAGE_KEY_URL, checked.url);
    window.localStorage.setItem(STORAGE_KEY_ANON_KEY, checked.anonKey);
  } catch {
    throw new Error("无法写入本地存储（localStorage），请检查浏览器或应用权限");
  }
  resetClient();
  return getConfig();
}

export function clearStoredConfig() {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.removeItem(STORAGE_KEY_URL);
      window.localStorage.removeItem(STORAGE_KEY_ANON_KEY);
    }
  } catch {
    // ignore storage errors
  }
  resetClient();
  return getConfig();
}

export function getHostLabel() {
  const cfg = getConfig();
  if (!cfg.url) return "";
  try {
    return new URL(cfg.url).host;
  } catch {
    return cfg.url;
  }
}

/**
 * Test connectivity and schema readiness against a candidate Supabase project without mutating active state.
 */
export async function testConnection(url, anonKey) {
  const checked = validateConfigInputs(url, anonKey);
  if (!checked.valid) {
    return { ok: false, message: checked.error };
  }

  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), 10000) : null;

  try {
    const tempClient = createClient(checked.url, checked.anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
        storageKey: "__citou_conn_test__",
      },
      global: controller
        ? {
            fetch: (input, init = {}) => fetch(input, { ...init, signal: controller.signal }),
          }
        : undefined,
    });

    const res = await tempClient.from("words").select("id", { count: "exact", head: true });
    if (!res.error) {
      const count = typeof res.count === "number" ? res.count : 0;
      return {
        ok: true,
        wordCount: count,
        message:
          count > 0
            ? `连接成功（已检测到 ${count} 条词库数据）`
            : "连接成功（表结构已就绪，词库当前为空）",
      };
    }

    const msg = String(res.error.message || "");
    const code = String(res.error.code || "");
    const status = res.status;

    if (
      status === 401 ||
      status === 403 ||
      /invalid api key|jwt|apikey|unauthorized/i.test(msg)
    ) {
      return {
        ok: false,
        message: "Anon Key 无效或权限不足，请核对 Supabase Project Settings → API 中的 Key",
      };
    }

    if (
      code === "42P01" ||
      code === "PGRST205" ||
      /does not exist|could not find the table/i.test(msg)
    ) {
      return {
        ok: false,
        message: "已连接到 Supabase，但尚未建表（缺少 words 表），请先在 SQL Editor 运行 supabase/schema.sql",
      };
    }

    return {
      ok: false,
      message: `连接测试失败：${msg || "未知错误"}`,
    };
  } catch (err) {
    const name = err?.name || "";
    const msg = String(err?.message || "");
    if (name === "AbortError" || /failed to fetch|networkerror|load failed/i.test(msg) || err instanceof TypeError) {
      return {
        ok: false,
        message: "无法连接到该 Supabase 地址，请检查 Project URL 是否正确及网络是否通畅",
      };
    }
    return {
      ok: false,
      message: `连接测试失败：${msg || "未知错误"}`,
    };
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

const supabaseClientApi = {
  STORAGE_KEY_URL,
  STORAGE_KEY_ANON_KEY,
  normalizeUrl,
  getStoredConfig,
  getEnvConfig,
  getConfig,
  hasConfig,
  getClient,
  resetClient,
  validateConfigInputs,
  saveConfig,
  clearStoredConfig,
  getHostLabel,
  testConnection,
  createClient,
};

if (typeof window !== "undefined") {
  window.supabase = { createClient };
  window.supabaseClient = supabaseClientApi;
}

export default supabaseClientApi;
