// Redraws every picture in docs/images: the real board with sample data in
// each theme, then the illustrations in mocks/index.html.
// Needs Playwright with Chromium, kept out of package.json on purpose:
//   npm i --no-save playwright && npx playwright install chromium
// To use the Chrome you already have, skip the second command and set
// PLAYWRIGHT_CHANNEL=chrome.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const out = (name) => `${root}docs/images/${name}.png`;
const themes = ['quiet', 'snow', 'christmas', 'ember', 'aurora', 'beach', 'vinyl', 'arcade', 'tape', 'terminal'];

const server = spawn(process.execPath, ['scripts/serve.mjs'], { cwd: root, env: { ...process.env, PORT: '8799' } });
await new Promise((r) => setTimeout(r, 800));
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, timezoneId: 'America/Chicago' });
  for (const t of themes) {
    await page.goto(`http://localhost:8799/?demo=1&now=2026-12-12T18:40&theme=${t}`);
    await page.waitForSelector('html[data-ready="1"]');
    await page.screenshot({ path: out(`board-${t}`) });
  }
  await page.goto('http://localhost:8799/?demo=1&now=2026-12-12T18:40&theme=snow');
  await page.waitForSelector('html[data-ready="1"]');
  await page.click('.place');
  await page.screenshot({ path: out('place') });
  const extras = [
    ['at-home', 'theme=ember', '#home-open'],
    ['radio', 'theme=vinyl', '#radio-open'],
    ['cards', 'theme=ember', '#home-open', '#home-cards'],
    ['calendar', 'theme=quiet', '#agenda-open'],
    ['channels', 'theme=ember&channels=1', '#channels-open'],
    ['webcam', 'theme=beach', '#cams-open'],
    ['alert', 'theme=snow&alert=1'],
    ['alert-page', 'theme=snow&alert=1', '#alert-open'],
  ];
  for (const [name, query, ...buttons] of extras) {
    await page.goto(`http://localhost:8799/?demo=1&now=2026-12-12T18:40&${query}`);
    await page.waitForSelector('html[data-ready="1"]');
    for (const button of buttons) await page.click(button);
    await page.screenshot({ path: out(name) });
  }
  await page.goto('http://localhost:8799/guide.html');
  await page.waitForLoadState('load');
  await page.screenshot({ path: out('guide') });
  const mocks = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await mocks.goto(`file://${root}mocks/index.html`);
  await mocks.waitForLoadState('load');
  for (const id of await mocks.$$eval('section.frame', (s) => s.map((x) => x.id))) {
    await (await mocks.$(`#${id}`)).screenshot({ path: out(id) });
  }
  console.log('Pictures written to docs/images');
} finally {
  await browser.close();
  server.kill();
}
