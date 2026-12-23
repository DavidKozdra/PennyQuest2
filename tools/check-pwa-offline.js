#!/usr/bin/env node
/*
 * Browser-level offline PWA regression gate.
 *
 * Serves the production bundle, installs its service worker in Chromium,
 * verifies the local engine, renderer and styles are cached, disconnects the
 * browser, then opens a 3D roll and the Pack Tree from the phone. Reloads
 * offline without WebGL to check the same scene and controls on that path.
 */
"use strict";

const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const HOST = "127.0.0.1";
const requiredPaths = [
  "/index.html",
  "/game.js",
  "/koz-engine.js",
  "/table3d.js",
  "/style.css",
  "/fps.css",
];
const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ttf": "font/ttf",
  ".webmanifest": "application/manifest+json; charset=utf-8",
};

function fail(message) {
  throw new Error(`check-pwa-offline: ${message}`);
}

function resolveAsset(requestUrl) {
  const pathname = decodeURIComponent(
    new URL(requestUrl, `http://${HOST}`).pathname,
  );
  const relativePath =
    pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const assetPath = path.resolve(DIST, relativePath);
  if (assetPath !== DIST && !assetPath.startsWith(`${DIST}${path.sep}`))
    return null;
  return assetPath;
}

function startServer() {
  if (!fs.existsSync(path.join(DIST, "index.html"))) {
    fail("dist/ is missing; run npm run build first");
  }

  const server = http.createServer((request, response) => {
    const assetPath = resolveAsset(request.url || "/");
    if (
      !assetPath ||
      !fs.existsSync(assetPath) ||
      !fs.statSync(assetPath).isFile()
    ) {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Not found");
      return;
    }

    const headers = {
      "Cache-Control": assetPath.endsWith(`${path.sep}sw.js`)
        ? "no-cache"
        : "public, max-age=0",
      "Content-Type":
        MIME_TYPES[path.extname(assetPath).toLowerCase()] ||
        "application/octet-stream",
    };
    response.writeHead(200, headers);
    if (request.method === "HEAD") response.end();
    else fs.createReadStream(assetPath).pipe(response);
  });

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, HOST, () => resolve(server));
  });
}

async function closeServer(server) {
  if (!server) return;
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
}

async function run() {
  let server;
  let browser;
  try {
    server = await startServer();
    const address = server.address();
    if (!address || typeof address === "string")
      fail("local server did not expose a TCP port");
    const baseUrl = `http://${HOST}:${address.port}`;

    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ serviceWorkers: "allow" });
    const page = await context.newPage();
    const pageErrors = [];
    const failedRequests = [];
    page.on("pageerror", (error) => pageErrors.push(String(error)));
    page.on("requestfailed", (request) => failedRequests.push(request.url()));

    await page.goto(`${baseUrl}/?source=pwa-check`, {
      waitUntil: "load",
      timeout: 60_000,
    });
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.waitForFunction(
      () => navigator.serviceWorker.controller !== null,
      null,
      { timeout: 60_000 },
    );

    const installed = await page.evaluate(async (required) => {
      const keys = await caches.keys();
      const appCacheName = keys.find((key) => key.endsWith("-app"));
      if (!appCacheName)
        return { keys, appCacheName: null, entries: 0, missing: required };
      const cache = await caches.open(appCacheName);
      const requests = await cache.keys();
      return {
        keys,
        appCacheName,
        entries: requests.length,
        missing: required.filter(
          (path) =>
            !requests.some((request) => new URL(request.url).pathname === path),
        ),
      };
    }, requiredPaths);
    if (!installed.appCacheName || installed.entries < 1) {
      fail(
        `service worker did not populate its app cache (${JSON.stringify(installed)})`,
      );
    }
    if (installed.missing.length)
      fail(`service worker missed ${installed.missing.join(", ")}`);

    pageErrors.length = 0;
    failedRequests.length = 0;
    await page.evaluate(() => performance.clearResourceTimings());
    await context.setOffline(true);
    await page.reload({ waitUntil: "load", timeout: 30_000 });

    if ((await page.evaluate(() => document.body.dataset.state)) !== "menu") {
      fail("offline reload did not reach the main menu");
    }

    await page.locator("#menu-continue").click();
    await page.locator("#intro-skip").click();
    await page.locator('[data-difficulty="meh"]').click();
    await page.waitForFunction(
      () =>
        document.body.dataset.state === "counter" &&
        Boolean(document.querySelector("#btn-crack")),
      null,
      { timeout: 10_000 },
    );

    const canvas = page.locator("#table-view");
    async function openRoll() {
      if (!(await canvas.isVisible()))
        fail("offline 3D table did not initialize");
      await canvas.click();
      const price = page.locator("#roll-result b");
      await price.waitFor({ state: "visible", timeout: 10000 });
      const amount = await price.textContent();
      // Pennies can pay zero, and marks can carry a penalty.
      if (!/^[+-]?\$\d+\.\d{2}$/.test(amount))
        fail(`missing price for the Kozdra pack (${amount})`);
      if (!(await page.locator("#phone-badge").isVisible()))
        fail("the handset did not flag the new receipt");
      return amount;
    }
    const receipt = await openRoll();
    await page.keyboard.press("p");
    if ((await page.locator("#phone-receipt b").textContent()) !== receipt)
      fail("the phone receipt and the table payout disagree");
    await page.locator('#phone [data-tab="tree"]').click();
    await page
      .locator('#phone [data-mastery-upgrade="bigRedButton"]')
      .waitFor();
    await page.keyboard.press("p");
    await page.locator("#btn-phone").waitFor({ state: "visible" });

    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, options) {
        return type === "webgl2" ? null : getContext.call(this, type, options);
      };
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload({ waitUntil: "load", timeout: 30_000 });
    await page.locator("#menu-continue").click();
    await page.locator("#btn-buy-pack").click();
    if ((await canvas.getAttribute("data-renderer")) !== "software")
      fail("offline 3D table did not fall back to software rendering");
    await openRoll();
    await page.locator("#btn-phone").click();
    await page.locator("#phone-receipt").waitFor({ state: "visible" });
    const failedCriticalRequests = failedRequests.filter((requestUrl) =>
      requiredPaths.includes(new URL(requestUrl).pathname),
    );
    if (pageErrors.length)
      fail(`offline page errors: ${pageErrors.join(" | ")}`);
    if (failedCriticalRequests.length) {
      fail(
        `offline critical requests failed: ${failedCriticalRequests.join(", ")}`,
      );
    }

    console.log(
      `check-pwa-offline: passed (${installed.entries} cached assets; ` +
        `3D rolls, phone receipts, Pack Tree and software rendering work offline)`,
    );
  } finally {
    if (browser) await browser.close();
    await closeServer(server);
  }
}

run().catch((error) => {
  console.error(error && error.stack ? error.stack : error);
  process.exitCode = 1;
});
