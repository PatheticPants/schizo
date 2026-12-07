// Plays the game in headless Chrome at phone and desktop sizes and saves a screenshot of every screen.
// Usage: npm run preview, then: npm run shots -- [url] [outDir]
import puppeteer from "puppeteer-core";
import { mkdirSync } from "node:fs";

const [url = "http://localhost:4173", out = "/tmp/shots"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
  args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"],
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run(name, viewport, answers) {
  const page = await browser.newPage();
  await page.setViewport(viewport);
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto(url, { waitUntil: "networkidle0" });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "networkidle0" });
  await sleep(900);
  const shot = (label, fullPage = true) => page.screenshot({ path: `${out}/${name}-${label}.png`, fullPage });

  await shot("1-briefing");
  await page.click(".actions .button");
  for (let round = 0; round < 5; round++) {
    await page.waitForSelector(".answer__input");
    await sleep(1500);
    const text = answers[round];
    if (text === null) {
      await page.type(".answer__input", "zzzz");
      await page.keyboard.press("Enter");
      await sleep(400);
      if (round === 0) await shot(`2-miss-${round}`);
      await page.click(".answer__foot .link-button");
    } else {
      await page.type(".answer__input", text.slice(0, -1), { delay: 15 });
      if (round === 0) await shot(`2-asking-${round}`);
      await page.type(".answer__input", text.slice(-1));
      await page.keyboard.press("Enter");
    }
    await page.waitForSelector(".finding");
    await sleep(350);
    if (round < 2) await shot(`3-reveal-${round}-early`, false);
    await sleep(2600);
    await shot(`3-reveal-${round}`);
    await page.click(".actions .button");
  }
  await page.waitForSelector(".debrief__head");
  await sleep(2600);
  await shot("4-debrief");
  await page.click('button[aria-label="Evidence locker"]');
  await sleep(500);
  await shot("5-locker", false);
  await page.keyboard.press("Escape");
  await sleep(300);
  await page.click('button[aria-label="How to play"]');
  await sleep(500);
  await shot("6-howto", false);
  if (errors.length) console.log(name, "errors:", errors);
  await page.close();
}

// PLAN is a JSON array of five answers to type, with null meaning "plead the Fifth".
// Without one, every question is passed, which still walks every screen.
const plan = process.env.PLAN ? JSON.parse(process.env.PLAN) : [null, null, null, null, null];
await run("mobile", { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, plan);
await run("desktop", { width: 1280, height: 900, deviceScaleFactor: 1 }, plan);
await browser.close();
