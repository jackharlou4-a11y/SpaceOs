import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { chromium } from "playwright";
import { preview } from "vite";
import { body, step } from "./physics.ts";
let pair = [body(0, 0, 10, 2), body(50, 0, 5, -1)];
for (let i = 0; i < 300; i++) step(pair, 0.1);
assert.equal(pair.length, 1);
assert.equal(pair[0].m, 15);
assert(Math.abs(pair[0].vx - 1) < 1e-9);
let orbit = [body(0, 0, 1000, 0, -0.003162), body(100, 0, 1, 0, Math.sqrt(10))];
for (let i = 0; i < 5000; i++) step(orbit, 0.1);
assert(Math.abs(Math.hypot(orbit[1].x, orbit[1].y) - 100) < 1);
console.log("Physics passed");
const server = await preview({ preview: { port: 4175, host: "127.0.0.1" } });
const browser = await chromium.launch({
  executablePath: existsSync("/usr/bin/chromium")
    ? "/usr/bin/chromium"
    : undefined,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 1130, height: 770 },
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (e) => {
    if (e.type() === "error" && !e.text().includes("Failed to load resource"))
      errors.push(e.text());
  });
  await p.goto(server.resolvedUrls.local[0]);
  p.setDefaultTimeout(14000);
  const click = async (name, container = p) => {
    await container.getByRole("button", { name, exact: true }).first().click();
    console.log(name);
  };
  const dialog = p.getByRole("dialog");
  const close = async () => {
    await p.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
  };
  await p.locator(".scene canvas").waitFor();
  await click("Пауза");
  await click("Продолжить");
  await click("Марс");
  assert.equal(await p.locator("h1").textContent(), "Марс");
  await click("Избранное");
  await click("Исследовать");
  await click("Поверхность");
  await p.locator(".coordinates").waitFor();
  await click("Приблизить");
  await click("Сбросить вид");
  await close();
  await click("Солнечная система");
  await click("Перелёт");
  await click("Юпитер", dialog);
  await p.waitForTimeout(700);
  await click("Сбросить вид");
  await close();
  await click("Настройки");
  await click("Низкое");
  await p.getByRole("switch", { name: "Названия объектов" }).click();
  await close();
  await click("База знаний");
  await click("Сравнение объектов");
  await dialog.locator("select").last().selectOption("8");
  await close();
  await click("Атлас");
  await click("Карта созвездий");
  await dialog.locator("select").selectOption("1");
  await close();
  await click("Атлас");
  await click("Экзопланеты");
  await dialog.locator("input").fill("TRAPPIST-1");
  await dialog.locator("tbody tr").first().waitFor();
  assert.equal(await dialog.locator("tbody tr").count(), 7);
  await close();
  await click("Симулятор");
  await click("Очистить");
  await dialog.locator("canvas").click();
  await click("Сохранить");
  await click("Орбиты");
  await click("Загрузить");
  await dialog.getByText("1 / 100", { exact: true }).waitFor();
  await close();
  await click("Поиск");
  await dialog.locator("input").fill("earth");
  await click("Земля", dialog);
  await close();
  await click("База знаний");
  await click("Фототека NASA");
  await dialog.locator("img").first().waitFor({ state: "attached" });
  console.log(await dialog.locator("p").textContent());
  await close();
  await click("Атлас");
  await click("Чёрная дыра");
  await p.locator(".hole canvas").waitFor();
  await close();
  await click("RU");
  await click("English");
  for (let [width, height] of [
    [768, 1024],
    [390, 844],
    [320, 650],
    [1366, 768],
  ]) {
    await p.setViewportSize({ width, height });
    assert(
      await p.evaluate(() => {
        const a = document.querySelector(".summary").getBoundingClientRect(),
          b = document.querySelector("footer").getBoundingClientRect();
        return (
          document.documentElement.scrollWidth <= innerWidth &&
          a.bottom < b.top &&
          a.top > 0
        );
      }),
    );
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await click("Menu");
  await click("Library");
  await click("Bookmarks");
  await click("Mars", dialog);
  await close();
  assert.equal(await p.locator("h1").textContent(), "Mars");
  assert.deepEqual(errors, []);
  console.log("Browser tests passed");
} finally {
  await browser.close();
  await server.close();
}
