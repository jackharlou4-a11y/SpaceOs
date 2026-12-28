import { chromium } from "playwright";
import assert from "node:assert/strict";
import { preview } from "vite";
import { existsSync } from "node:fs";
const server = await preview({
  base: "/SpaceOS/",
  preview: { host: "127.0.0.1", port: 4177 },
});
const browser = await chromium.launchPersistentContext("", {
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  executablePath: existsSync("/usr/bin/chromium")
    ? "/usr/bin/chromium"
    : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const url = server.resolvedUrls.local[0];
  await page.goto(url);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  console.log(
    await page.evaluate(async () => ({
      scope: (await navigator.serviceWorker.ready).scope,
      files: (await (await caches.open((await caches.keys())[0])).keys())
        .length,
    })),
  );
  const client = await page.context().newCDPSession(page);
  assert.deepEqual(
    (await client.send("Page.getInstallabilityErrors")).installabilityErrors,
    [],
  );
  await page.context().setOffline(true);
  await page.reload();
  await page.locator(".scene canvas").waitFor();
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().tap();
  await click("Марс");
  assert.equal(await page.locator("h1").textContent(), "Марс");
  await click("Меню");
  await click("Атлас");
  await click("Экзопланеты");
  await page.locator("tbody tr").first().waitFor();
  console.log(await page.locator(".dialog strong").textContent());
  assert.deepEqual(errors, []);
  console.log("Offline /SpaceOS/ passed");
} finally {
  await browser.close();
  await server.close();
}
