// Threads-style continuous-stroke launch splash controller for CiTou.

const SPLASH_FAILSAFE_MS = 4800;
const EXIT_DURATION_MS = 440;

const timers = [];
let animationDone = false;
let appReady = false;
let dismissed = false;
let resolveReadyPromise = null;

const readyPromise = new Promise((resolve) => {
  resolveReadyPromise = resolve;
});

function clearScheduledTimers() {
  while (timers.length > 0) {
    clearTimeout(timers.pop());
  }
}

function scheduleTimeout(fn, delayMs) {
  const id = setTimeout(fn, delayMs);
  timers.push(id);
  return id;
}

function setThemeColor(hexColor) {
  const meta = document.getElementById("meta-theme-color");
  if (meta) {
    meta.setAttribute("content", hexColor);
  }
}

function finishDismiss(splashEl) {
  if (splashEl) {
    splashEl.classList.add("is-hidden");
    splashEl.setAttribute("aria-hidden", "true");
  }
  const criticalCss = document.getElementById("launch-splash-critical-css");
  if (criticalCss && criticalCss.parentNode) {
    criticalCss.parentNode.removeChild(criticalCss);
  }
  if (typeof resolveReadyPromise === "function") {
    resolveReadyPromise();
    resolveReadyPromise = null;
  }
}

function tryDismiss() {
  if (dismissed || !animationDone || !appReady) {
    return;
  }
  dismissed = true;
  clearScheduledTimers();

  const splashEl = document.getElementById("launch-splash");
  document.documentElement.classList.remove("splash-active");
  document.body?.classList.remove("splash-active");
  setThemeColor("#f5f5f7");

  if (!splashEl) {
    finishDismiss(null);
    return;
  }

  splashEl.classList.add("is-exiting");
  scheduleTimeout(() => finishDismiss(splashEl), EXIT_DURATION_MS);
}

function markAppReady() {
  if (appReady) {
    return;
  }
  appReady = true;
  tryDismiss();
}

function initStroke(pathEl) {
  if (!pathEl || typeof pathEl.getTotalLength !== "function") {
    return 0;
  }
  const len = pathEl.getTotalLength();
  pathEl.style.transition = "none";
  pathEl.style.strokeDasharray = `${len} ${len}`;
  pathEl.style.strokeDashoffset = `${len}`;
  pathEl.style.opacity = "1";
  return len;
}

function animateStroke(pathEl, durationMs, easing) {
  if (!pathEl) {
    return;
  }
  pathEl.style.transition = `stroke-dashoffset ${durationMs}ms ${easing}`;
  pathEl.style.strokeDashoffset = "0";
}

function playSplashAnimation() {
  const splashEl = document.getElementById("launch-splash");
  const mainPath = document.getElementById("splash-path-main");
  const handlePath = document.getElementById("splash-path-handle");
  const stemPath = document.getElementById("splash-path-stem");

  if (!splashEl || !mainPath || !handlePath || !stemPath) {
    animationDone = true;
    appReady = true;
    tryDismiss();
    return;
  }

  clearScheduledTimers();
  animationDone = false;
  dismissed = false;

  document.documentElement.classList.add("splash-active");
  document.body?.classList.add("splash-active");
  setThemeColor("#000000");

  splashEl.classList.remove("is-hidden", "is-exiting", "is-drawing", "is-settled");

  // Hard safety failsafe so offline/stalled auth never traps the user on black.
  scheduleTimeout(() => {
    animationDone = true;
    markAppReady();
  }, SPLASH_FAILSAFE_MS);

  const reducedMotion = Boolean(
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  if (reducedMotion) {
    [mainPath, handlePath, stemPath].forEach((pathEl) => {
      pathEl.style.transition = "none";
      pathEl.style.strokeDasharray = "none";
      pathEl.style.strokeDashoffset = "0";
      pathEl.style.opacity = "1";
    });
    splashEl.classList.add("is-settled");
    scheduleTimeout(() => {
      animationDone = true;
      tryDismiss();
    }, 480);
    return;
  }

  initStroke(mainPath);
  initStroke(handlePath);
  initStroke(stemPath);

  // Force layout reflow so initial dash offsets commit before transitions start.
  void splashEl.offsetWidth;

  requestAnimationFrame(() => {
    scheduleTimeout(() => {
      splashEl.classList.add("is-drawing");
      animateStroke(mainPath, 1560, "cubic-bezier(0.42, 0, 0.2, 1)");
    }, 100);

    scheduleTimeout(() => {
      animateStroke(handlePath, 560, "cubic-bezier(0.22, 1, 0.36, 1)");
    }, 560);

    scheduleTimeout(() => {
      animateStroke(stemPath, 500, "cubic-bezier(0.22, 1, 0.36, 1)");
    }, 1380);

    scheduleTimeout(() => {
      splashEl.classList.add("is-settled");
    }, 1900);

    scheduleTimeout(() => {
      animationDone = true;
      tryDismiss();
    }, 2360);
  });
}

function replay() {
  appReady = true;
  playSplashAnimation();
  return readyPromise;
}

const api = {
  markAppReady,
  readyPromise,
  replay
};

if (typeof window !== "undefined") {
  window.citouSplash = api;
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", playSplashAnimation, { once: true });
} else {
  playSplashAnimation();
}

export { markAppReady, readyPromise, replay };
export default api;
