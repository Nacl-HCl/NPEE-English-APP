import test from "node:test";
import assert from "node:assert/strict";
import {
  applyMirrorPrefix,
  compareSemver,
  evaluateUpdate,
  formatBytes,
  getUpdateIdentityKey,
  normalizeMirrorPrefix,
  parseSemver
} from "../frontend/updater_core.js";

test("parseSemver and compareSemver handle v-prefixed and plain versions", () => {
  assert.deepEqual(parseSemver("v0.2.0"), [0, 2, 0]);
  assert.deepEqual(parseSemver("1.4"), [1, 4, 0]);
  assert.equal(parseSemver("ota-15"), null);
  assert.equal(compareSemver("v0.2.0", "0.1.9"), 1);
  assert.equal(compareSemver("v0.2.0", "0.2.0"), 0);
  assert.equal(compareSemver("v0.1.0", "v0.2.0"), -1);
  assert.equal(compareSemver("ota-15", "v0.1.0"), null);
});

test("applyMirrorPrefix applies only once and only to GitHub URLs", () => {
  assert.equal(normalizeMirrorPrefix("https://gh-proxy.com"), "https://gh-proxy.com/");
  assert.equal(
    applyMirrorPrefix("https://github.com/Nacl-HCl/NPEE-English-APP/releases/download/v0.2.0/app.apk", "https://gh-proxy.com"),
    "https://gh-proxy.com/https://github.com/Nacl-HCl/NPEE-English-APP/releases/download/v0.2.0/app.apk"
  );
  assert.equal(
    applyMirrorPrefix("https://gh-proxy.com/https://github.com/a/b", "https://gh-proxy.com/"),
    "https://gh-proxy.com/https://github.com/a/b"
  );
  assert.equal(
    applyMirrorPrefix("https://nacl-hcl.github.io/NPEE-English-APP/version.json", "https://gh-proxy.com/"),
    "https://nacl-hcl.github.io/NPEE-English-APP/version.json"
  );
});

test("evaluateUpdate selects OTA for newer semver when native version meets requirement", () => {
  const res = evaluateUpdate(
    {
      webVersion: "v0.2.0",
      webBuildNumber: 12,
      minNativeVersionCode: 10,
      nativeVersionCode: 12,
      nativeVersionName: "0.2.0",
      webBundle: { url: "https://example.com/bundle.zip", sha256: "abc", size: 204800 },
      apk: { url: "https://github.com/x/y.apk", sha256: "def", size: 5242880 }
    },
    {
      webVersion: "v0.1.0",
      webBuildNumber: 10,
      nativeVersionCode: 10,
      nativeVersionName: "0.1.0",
      isNative: true
    }
  );
  assert.equal(res.hasUpdate, true);
  assert.equal(res.mode, "ota");
  assert.equal(res.canFallbackToApk, true);
});

test("evaluateUpdate handles non-semver OTA builds like ota-15 -> ota-16 and avoids loops", () => {
  const manifest = {
    webVersion: "ota-16",
    webBuildNumber: 16,
    minNativeVersionCode: 10,
    nativeVersionCode: 10,
    webBundle: { url: "https://example.com/bundle-16.zip" },
    apk: { url: "https://github.com/x/y.apk" }
  };

  const upgradeFromTag = evaluateUpdate(manifest, {
    webVersion: "v0.1.0",
    webBuildNumber: 10,
    nativeVersionCode: 10,
    isNative: true
  });
  assert.equal(upgradeFromTag.hasUpdate, true);
  assert.equal(upgradeFromTag.mode, "ota");

  const alreadyAt16 = evaluateUpdate(manifest, {
    webVersion: "ota-16",
    webBuildNumber: 16,
    nativeVersionCode: 10,
    isNative: true
  });
  assert.equal(alreadyAt16.hasUpdate, false);
  assert.equal(alreadyAt16.mode, "up_to_date");
});

test("evaluateUpdate forces apk_required when minNativeVersionCode exceeds current nativeVersionCode", () => {
  const res = evaluateUpdate(
    {
      webVersion: "v0.3.0",
      webBuildNumber: 20,
      minNativeVersionCode: 18,
      nativeVersionCode: 20,
      nativeVersionName: "0.3.0",
      webBundle: { url: "https://example.com/bundle.zip" },
      apk: { url: "https://github.com/x/y.apk" }
    },
    {
      webVersion: "v0.2.0",
      webBuildNumber: 12,
      nativeVersionCode: 12,
      nativeVersionName: "0.2.0",
      isNative: true
    }
  );
  assert.equal(res.hasUpdate, true);
  assert.equal(res.mode, "apk_required");
});

test("evaluateUpdate returns apk_optional when only nativeVersionCode increased without newer web bundle", () => {
  const res = evaluateUpdate(
    {
      webVersion: "v0.2.0",
      webBuildNumber: 12,
      minNativeVersionCode: 10,
      nativeVersionCode: 15,
      nativeVersionName: "0.2.0",
      apk: { url: "https://github.com/x/y.apk" }
    },
    {
      webVersion: "v0.2.0",
      webBuildNumber: 12,
      nativeVersionCode: 12,
      nativeVersionName: "0.2.0",
      isNative: true
    }
  );
  assert.equal(res.hasUpdate, true);
  assert.equal(res.mode, "apk_optional");
});

test("formatBytes and getUpdateIdentityKey return expected formatting", () => {
  assert.equal(formatBytes(512), "512 B");
  assert.equal(formatBytes(2048), "2.0 KB");
  assert.equal(formatBytes(3 * 1024 * 1024), "3.00 MB");
  assert.equal(
    getUpdateIdentityKey({ webVersion: "v0.2.0", webBuildNumber: 12, nativeVersionCode: 12 }),
    "v0.2.0#12#12"
  );
});
