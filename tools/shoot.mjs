// Dev tool, not shipped in game/: takes the screenshots in shots.json and
// plays a full game through in a real browser to prove the loop works.
// Run from the repo root: node tools/shoot.mjs [--play-only]
import { chromium } from '/opt/muse/assets/spaces/ts-runtime/dist/node_modules/playwright/index.mjs';
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { livingGrowths } from '../game/src/growth.js';

const ROOT = new URL('..', import.meta.url).pathname;
const GAME_URL = `file://${ROOT}game/index.html`;
const POLICY = '/var/lib/hatch-browser/rootfs-base/usr/share/hatch/chromium/webgl-allowed-domains.txt';
const policy = readFileSync(POLICY);
// The sandboxed browser reads the repo only through this allow-list.
const SANDBOX_READ = `--hatch-sandbox-read=${ROOT}`;

const SHOTS = JSON.parse(readFileSync(`${ROOT}shots.json`, 'utf8'));

function launchBrowser() {
  return chromium.launch({
    executablePath: '/opt/hatch/bin/hatch-chromium-sandbox',
    chromiumSandbox: true,
    headless: true,
    args: [
      '--allow-file-access-from-files', SANDBOX_READ,
      '--disable-sync', '--disable-domain-reliability', '--disable-component-update',
      '--disable-http2', '--disable-quic',
      `--hatch-webgl-allowed-domains-file=${POLICY}`,
      `--hatch-webgl-allowed-domains-sha256=${createHash('sha256').update(policy).digest('hex')}`,
    ],
  });
}

async function takeShots(browser) {
  for (const shot of SHOTS) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on('pageerror', (err) => errors.push(String(err)));
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    await page.goto(`${GAME_URL}${shot.query}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 15000 });
    await page.screenshot({ path: `${ROOT}screenshots/${shot.name}`, type: 'jpeg', quality: 82 });
    const size = statSync(`${ROOT}screenshots/${shot.name}`).size;
    console.log(`shot ${shot.name}: ${size} bytes ${size <= 262144 ? 'OK' : 'TOO BIG'}${errors.length ? ` ERRORS: ${errors.join(' | ')}` : ''}`);
    await page.close();
  }
}

/** A living growth of `word` (one that can still reach a bloom). */
function livingGrowth(word) {
  return livingGrowths(word)[0];
}

async function playThrough(browser) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(String(err)));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  await page.goto(GAME_URL, { waitUntil: 'load' });
  await page.waitForSelector('[data-action="start"]');
  console.log('title screen: OK');
  await page.click('[data-action="start"]');
  await page.waitForSelector('.tile.current');

  // One wrong guess first: it must cost a petal and explain itself.
  const petalsBefore = await page.locator('.petal.alive').count();
  await page.keyboard.type('zqxj');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  const petalsAfter = await page.locator('.petal.alive').count();
  const feedback = await page.locator('.feedback').innerText();
  console.log(`wrong guess: petals ${petalsBefore} -> ${petalsAfter}, feedback: "${feedback}"`);

  // Play to a bloom with real keyboard input.
  let steps = 0;
  for (steps = 0; steps < 10; steps += 1) {
    const over = await page.locator('.over-screen').count();
    if (over > 0) break;
    const current = await page.locator('.tile.current').allInnerTexts();
    const word = current.join('').toLowerCase();
    const growth = livingGrowth(word);
    if (growth === undefined) { console.log(`STUCK at ${word}: no living growth`); break; }
    await page.keyboard.type(growth);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    if (await page.locator('.over-screen').count() > 0) break;
    const note = await page.locator('.feedback').innerText();
    console.log(`  planted ${growth.toUpperCase()} from ${word.toUpperCase()}: ${note.slice(0, 90)}`);
  }
  const heading = await page.locator('.over-screen h1').innerText().catch(() => '(no end screen)');
  const finalScore = await page.locator('.final-score').innerText().catch(() => '');
  const chain = await page.locator('.over-screen .vine').innerText().catch(() => '');
  console.log(`end screen: "${heading}" | ${finalScore} | chain: ${chain}`);
  console.log(`playthrough steps: ${steps}, page errors: ${errors.length ? errors.join(' | ') : 'none'}`);
  await page.close();
}

const browser = await launchBrowser();
try {
  if (!process.argv.includes('--play-only')) await takeShots(browser);
  await playThrough(browser);
} finally {
  await browser.close();
}
console.log('done');
