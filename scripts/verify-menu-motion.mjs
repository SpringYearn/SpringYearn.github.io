// Run against the local static export with Playwright installed or PLAYWRIGHT_PATH set.
// node scripts/verify-menu-motion.mjs http://127.0.0.1:4173
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const { chromium } = await import(process.env.PLAYWRIGHT_PATH ? pathToFileURL(process.env.PLAYWRIGHT_PATH).href : "playwright");
const origin = new URL(process.argv[2] || "http://127.0.0.1:4173");
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });

async function check(page, selector) {
  const menu = page.locator(".language-menu");
  const button = page.locator(selector).first();
  // A locator tap waits for a stable button and would miss taps mid-slide.
  const box = await button.boundingBox();
  assert.ok(box);
  await page.evaluate(() => {
    window.menuFrames = [];
    function sample() {
      const menu = document.querySelector(".language-menu");
      const rect = menu?.getBoundingClientRect();
      if (rect && rect.bottom > 0 && rect.top < innerHeight) {
        window.menuFrames.push((rect.left + rect.right) / 2);
      }
      window.menuFrameId = requestAnimationFrame(sample);
    }
    sample();
  });
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await menu.waitFor({ state: "visible" });
  // Include the browser's delayed :active state and the full release transition.
  await page.waitForTimeout(500);
  const finalCenter = await menu.evaluate(el => {
    const r = el.getBoundingClientRect();
    return (r.left + r.right) / 2;
  });
  await page.keyboard.press("Escape");
  await menu.waitFor({ state: "detached" });
  const frames = await page.evaluate(() => {
    cancelAnimationFrame(window.menuFrameId);
    return window.menuFrames;
  });
  assert.ok(frames.length > 5, "Insufficient samples for " + selector);
  const drift = Math.max(...frames.map(x => Math.abs(x - finalCenter)));
  assert.ok(drift < .15, selector + " shifted by " + drift + "px");
}

try {
  for (const path of ["/lab/", "/work/"]) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "no-preference"
    });
    page.setDefaultTimeout(6000);
    await page.route("**/*", route => new URL(route.request().url()).origin === origin.origin ? route.continue() : route.abort());
    await page.goto(new URL(path, origin).href);
    await page.evaluate(() => document.fonts.ready);
    await page.locator(".sort-select-trigger").first().scrollIntoViewIfNeeded();
    await check(page, ".sort-select-trigger");
    await page.locator(".mobile-menu-toggle").tap();
    await page.waitForFunction(() => {
      const rect = document.querySelector(".mobile-language-switch")?.getBoundingClientRect();
      return rect && rect.right < innerWidth;
    });
    await check(page, ".mobile-language-switch");
    await check(page, ".mobile-language-switch");
    await page.close();
    console.log(path, "menu centering passed");
  }
} finally {
  await browser.close();
}
