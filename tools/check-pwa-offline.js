#!/usr/bin/env node
/*
 * Browser-level offline PWA regression gate.
 *
 * Serves the production bundle, installs its service worker in Chromium,
 * verifies the local engine, renderer and styles are cached, disconnects the
 * browser, walks to the chair, opens a 3D roll and inspects a saved coin.
 * Exercise the desk and machine offline with and without WebGL.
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
    // WebGL program failures are reported to the console without throwing.
    page.on("console", (message) => {
      if (
        message.type() === "error" &&
        /THREE\.|WebGLProgram|Shader Error/.test(message.text())
      )
        pageErrors.push(message.text());
    });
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
    async function sitDown(walk) {
      const chair = page.locator(
        'body[data-posture="walking"] #chair-control.at-chair',
      );
      await chair.waitFor({ state: "visible" });
      if (await page.locator("#btn-crack").isVisible())
        fail("pack controls visible while walking");
      if (walk) {
        await page.keyboard.down("d");
        await page.waitForFunction(
          () =>
            parseFloat(document.querySelector("#chair-control").style.left) <
            49,
        );
        await page.keyboard.up("d");
        // Hit the wood above the prompt, exercising the actual raycast.
        const rect = await chair.boundingBox();
        await page.mouse.click(rect.x + rect.width / 2, rect.y - 23);
      } else await chair.click();
      await page.locator('body[data-posture="seated"] #btn-crack').waitFor();
    }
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
    // Compare actual pixels without relying on a random pack to contain
    // every mark or on a particular platform's font rasterizer.
    await page.evaluate(() => {
      const coin = {
        id: "offline-check",
        year: "1987",
        mint: "D",
        grade: 1,
        copper: true,
        red: false,
      };
      const face = (...marks) =>
        window.PennyTable.pennyFace({ ...coin, marks }).toDataURL();
      const images = new Set([face()]);
      for (const mark of [
        "Double Die Obverse",
        "Off-Center 25%",
        "Repunched Mint Mark",
        "BIE Error",
        "Zinc Bubbles",
        "Mystery Goo",
        "Raymond Mark",
        "Smudge Mark",
      ]) {
        const image = face(mark);
        if (images.has(image)) throw new Error("No distinct image for " + mark);
        images.add(image);
      }
      const stacked = face("Raymond Mark", "Smudge Mark");
      if (
        images.has(stacked) ||
        stacked !== face("Smudge Mark", "Raymond Mark")
      )
        throw new Error("Inconsistent stacked marks");
    });
    async function inspectSavedCoin() {
      await page.locator('#phone [data-tab="collection"]').click();
      await page.locator(".ccard .minted canvas").first().click();
      const model = page.locator("#pd-model canvas");
      if (
        (await model.getAttribute("data-renderer")) !==
        (await canvas.getAttribute("data-renderer"))
      )
        fail("unexpected renderer in the penny viewer");
      const front = await model.screenshot();
      await model.click();
      if (front.equals(await model.screenshot()))
        fail("flipping a saved penny did not reveal the reverse");
      await page.locator("#pd-x").click();
      await page.locator("#phone-back").click();
    }
    await sitDown(true);
    const receipt = await openRoll();
    await page.keyboard.press("p");
    if ((await page.locator("#phone-receipt b").textContent()) !== receipt)
      fail("the phone receipt and the table payout disagree");
    // Make the flip immediate so we compare two settled faces.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await inspectSavedCoin();
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.locator('#phone [data-tab="tree"]').click();
    await page
      .locator('#phone [data-mastery-upgrade="bigRedButton"]')
      .waitFor();
    await page.keyboard.press("p");
    await page.locator("#btn-phone").waitFor({ state: "visible" });

    async function visitDesk() {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(baseUrl + "/index.html?demo=desk", { waitUntil: "load" });
      const shortcut = page.locator('body[data-posture="walking"] #machine-go');
      const crank = page.locator('body[data-posture="machine"] #machine-roll');
      const { width, height } = page.viewportSize();
      if (width > height) {
        // At spawn the glass globe is to the right of the desk. A second
        // click on the physical crank turns it, without using either HUD key.
        await shortcut.waitFor();
        await page.mouse.click(width / 2 + height * 0.6, height * 0.34);
        await crank.waitFor();
        await page.mouse.click(width / 2, height * 0.63);
      } else {
        await shortcut.click();
        await crank.click();
      }
      await page.locator("#machine-status strong").waitFor();
      await page.locator("#machine-exit").click();
      await page.locator('body[data-posture="walking"] #btn-phone').click();
      await page.locator('#phone [data-tab="items"]').click();
      for (const kind of ["dollar", "charm"]) {
        if (kind === "charm")
          await page.locator('[data-items-tab="charms"]').click();
        await page.locator("#phone .view-item").click();
        const model = page.locator(
          'dialog[data-model="' + kind + '"] #pd-model canvas',
        );
        const before = await model.screenshot();
        await page.locator("#pd-next").click();
        if (before.equals(await model.screenshot()))
          fail("missing 3D " + kind + " variations");
        await page.locator("#pd-x").click();
      }
    }
    await visitDesk();
    await page.goto(baseUrl + "/index.html");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, options) {
        return type === "webgl2" ? null : getContext.call(this, type, options);
      };
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload({ waitUntil: "load", timeout: 30_000 });
    await page.locator("#menu-continue").click();
    await sitDown(false);
    await page.locator("#btn-buy-pack").click();
    if ((await canvas.getAttribute("data-renderer")) !== "software")
      fail("offline 3D table did not fall back to software rendering");
    await openRoll();
    await page.locator("#btn-phone").click();
    await page.locator("#phone-receipt").waitFor({ state: "visible" });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await inspectSavedCoin();
    await visitDesk();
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
        `walking, seating, 3D rolls, penny marks, coin flips, phone receipts, Pack Tree, Gumball Machine, desk items and software rendering work offline)`,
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
