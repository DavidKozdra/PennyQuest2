/**
 * Boots the real game.js inside jsdom and returns its live internals.
 *
 * game.js is one big IIFE that reads window.KozEngine and immediately drives the
 * DOM, so it cannot simply be require()d. This harness reproduces what
 * index.html does — build the KozEngine namespace, provide the DOM nodes the
 * boot path touches — then evaluates the actual shipped file. game.js publishes
 * its internals onto window.PQ_TEST.core (see the TEST HOOK block at the bottom
 * of game.js), so tests exercise the same code players run.
 *
 * @jest-environment jsdom
 */
"use strict";

const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const ROOT = join(__dirname, "..", "..");
const COMPAT = join(ROOT, "game", "engine-compat");

// A jsdom test suite shares one window. Release the previous game's global
// listeners on each simulated page load so one key press reaches one game.
const bootCleanup = [];
function trackBootEvents(target) {
  const add = target.addEventListener;
  target.addEventListener = (...args) => {
    add.apply(target, args);
    bootCleanup.push(() => target.removeEventListener(...args));
  };
  return () => {
    target.addEventListener = add;
  };
}

function buildEngine() {
  const compat = (p) => require(join(COMPAT, p));
  return {
    Core: {
      gameStateManager: require("koz-engine-lib/Core/gameStateManager"),
      uiScreenController: require("koz-engine-lib/Core/uiScreenController"),
    },
    World: { seededRng: compat("seededRng") },
    SaveLoad: {
      saveApi: require("koz-engine-lib/SaveLoad/saveApi"),
      storageDrivers: require("koz-engine-lib/SaveLoad/storageDrivers"),
    },
    Economy: {
      stagedAcquisition: require("koz-engine-lib/Economy/stagedAcquisition"),
    },
    Items: { itemFactory: require("koz-engine-lib/Items/itemFactory") },
    Card: { collectionModel: compat("collectionModel") },
    VisualFX: { particleSystemCore: compat("particleSystemCore") },
    Rendering3D: {
      cameraRig: require("koz-engine-lib/Rendering3D/cameraRig"),
    },
    UI: {
      controlBindings: require("koz-engine-lib/UI/controlBindings"),
      characterController: require("koz-engine-lib/UI/characterController"),
      typewriterDialogue: compat("typewriterDialogue"),
    },
    Audio: { soundRegistry: compat("soundRegistry") },
  };
}

/**
 * Evaluate game.js against the current jsdom window and return window.PQ_TEST.core.
 * Each call gets a fresh save (localStorage is cleared) so tests do not leak
 * progress into each other.
 *
 * game.js seeds its run with `SeededRNG.startRun(Date.now())`, which is right for
 * players (every run differs) but makes tests unreproducible — anything drawn at
 * boot, like this run's three Raymond terms, would vary per test. Freezing
 * Date.now() during evaluation pins that seed so boots are identical.
 *
 * @param {object}  [opts]
 * @param {object}  [opts.localStorage] - Entries to seed into localStorage first.
 * @param {number}  [opts.seed] - Run seed. Pass a different value to vary the run.
 */
function bootGame({ localStorage: seedStorage = null, seed = 1337 } = {}) {
  const src = readFileSync(join(ROOT, "game.js"), "utf8");

  for (const cleanup of bootCleanup.splice(0)) cleanup();
  window.localStorage.clear();
  if (seedStorage) {
    for (const [k, v] of Object.entries(seedStorage))
      window.localStorage.setItem(k, v);
  }

  // Mount the same container skeleton index.html provides. These must be REAL,
  // attached nodes: game.js caches overlayRoot/screensRoot/tabrow at boot, and a
  // detached stub would silently swallow every modal it appends (the roll summary
  // included), which would make UI-flow tests pass for the wrong reason.
  const html = readFileSync(join(ROOT, "index.html"), "utf8");
  document.body.innerHTML = html.slice(
    html.indexOf(">", html.indexOf("<body")) + 1,
    html.indexOf('<script src="koz-engine.js"'),
  );
  document.body.removeAttribute("data-phone");
  window.KozEngine = buildEngine();
  window.PQ_TEST = {};
  window.requestAnimationFrame = () => 0;
  window.cancelAnimationFrame = () => {};
  window.matchMedia =
    window.matchMedia ||
    (() => ({ matches: false, addListener() {}, removeListener() {} }));
  window.scrollTo = () => {};
  // Audio is fire-and-forget in game.js; a no-op context keeps play() silent.
  window.AudioContext = function AudioContextStub() {
    return {
      createOscillator: () => ({
        connect() {},
        start() {},
        stop() {},
        frequency: { value: 0, setValueAtTime() {} },
        type: "",
      }),
      createGain: () => ({
        connect() {},
        gain: {
          value: 0,
          setValueAtTime() {},
          exponentialRampToValueAtTime() {},
          linearRampToValueAtTime() {},
        },
      }),
      get destination() {
        return {};
      },
      get currentTime() {
        return 0;
      },
      resume: () => Promise.resolve(),
      state: "running",
    };
  };

  // jsdom implements <canvas> but not its 2D context. The particle layer only
  // draws, so a no-op context is enough to get past boot.
  window.HTMLCanvasElement.prototype.getContext = () =>
    new Proxy(
      {},
      {
        get: (_t, prop) => (prop === "canvas" ? null : () => {}),
        set: () => true,
      },
    );

  // The skeleton above covers every id game.js looks up at boot. Anything still
  // missing gets a detached stub so boot survives, but the containers that matter
  // for UI flow (overlay-root, screens, tabrow) are real nodes in the document.
  const realGet = window.Document.prototype.getElementById.bind(document);
  document.getElementById = (id) =>
    realGet(id) || Object.assign(document.createElement("canvas"), { id });

  // Evaluate in the jsdom realm. `new Function` closes over the test file's
  // globals (where `window` is jsdom's), unlike vm.runInThisContext which would
  // compile into Node's realm and blow up on `window`.
  const realNow = Date.now;
  const restoreWindow = trackBootEvents(window);
  const restoreDocument = trackBootEvents(document);
  Date.now = () => seed;
  try {
    // eslint-disable-next-line no-new-func
    new Function(
      "window",
      "document",
      "location",
      "localStorage",
      `${src}\n//# sourceURL=game.js`,
    )(window, document, window.location, window.localStorage);
  } finally {
    Date.now = realNow;
    restoreWindow();
    restoreDocument();
  }

  if (!window.PQ_TEST.core) {
    throw new Error(
      "game.js did not publish PQ_TEST.core — did the TEST HOOK block get removed?",
    );
  }
  return window.PQ_TEST.core;
}

module.exports = { bootGame };
