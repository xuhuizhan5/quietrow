// Record the shipped UI in an isolated browser profile. The caption band lives outside the app.
import { chromium } from '@playwright/test';
import { preview } from 'vite';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { setTimeout as hold } from 'node:timers/promises';

const out = resolve(process.argv[2] ?? 'demo-output');
await mkdir(out, { recursive: true });
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
const size = { width: 1440, height: 900 };
const shots = [
  ['Touch typing', 'Follow the next key through a passage of everyday words.'],
  ['Corrections', 'Miss a letter? The caret holds its place while you correct it.'],
  ['Pause & resume', 'Take a breath. Your next keystroke picks up where you left off.'],
  ['Passage review', 'See your words per minute, accuracy, and the letters you corrected.'],
  [
    'Your progress',
    'Keep a practice history in your browser. Try a passage at xuhuizhan5.github.io/quietrow.',
  ],
];

let browser;
try {
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: 1, locale: 'en-US' });
  await page.route(origin + '/__film', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><html lang="en"><meta charset="utf-8">
    <style>
    *{box-sizing:border-box}body{margin:0;background:#203e40;color:#fffaf0}
    iframe{display:block;border:0;width:100vw;height:calc(100vh - 96px)}
    aside{height:96px;display:flex;align-items:center;gap:32px;padding:0 54px;border-top:3px solid #dfaa84}
    small{font:600 16px/1.4 system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#f2bd94;white-space:nowrap}
    strong{font:normal 26px/1.25 Georgia,serif;border-left:1px solid #718781;padding-left:32px}
    </style><iframe title="Quietrow" src="./"></iframe><aside><small></small><strong></strong></aside></html>`,
    }),
  );
  await page.goto(origin + '/__film');
  const app = page.frameLocator('iframe');
  await app.getByLabel('Passage length').selectOption('15');
  const input = app.getByRole('textbox', { name: 'Type the practice passage' });
  await input.focus();
  await input.evaluate(() => document.fonts.ready);
  const text = await app.locator('#accessible-passage').innerText();
  const caption = (index) =>
    page.evaluate(([name, line]) => {
      document.querySelector('small').textContent = name;
      document.querySelector('strong').textContent = line;
    }, shots[index]);
  const type = async (fragment) => {
    for (const [index, char] of [...fragment].entries()) {
      await page.keyboard.type(char);
      await hold(char === ' ' ? 170 : 104 + (index % 5) * 12);
    }
  };
  await caption(0);
  await page.screencast.start({ path: resolve(out, 'quietrow.webm'), size, fps: 25 });
  await hold(1100);
  const missAt = text.indexOf(' ') + 1;
  const pauseAt = text.indexOf(' ', Math.floor(text.length / 2)) + 1;
  await type(text.slice(0, missAt));
  await caption(1);
  await page.keyboard.type(text[missAt] === 'z' ? 'x' : 'z');
  await hold(900);
  await type(text.slice(missAt, pauseAt));
  await caption(2);
  await app.getByText('Paused · type to resume', { exact: true }).waitFor();
  await hold(750);
  await type(text.slice(pauseAt));
  await app.getByRole('heading', { name: 'Passage complete.' }).waitFor();
  await caption(3);
  await hold(3100);
  await app.getByRole('link', { name: 'Progress', exact: true }).click();
  await app.getByRole('cell', { name: 'Everyday' }).waitFor();
  await caption(4);
  await hold(3000);
  await page.screencast.stop();
} finally {
  await browser?.close();
  await server.close();
}
