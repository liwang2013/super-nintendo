// Re-creates every image in screenshots/.
//
//   npm i puppeteer-core
//   node scripts/screenshot.mjs            # all models, then the banner and social card
//   node scripts/screenshot.mjs gemini     # only shots whose name matches this pattern
//   node scripts/screenshot.mjs banner     # only the README banner and social card
//
// Needs a local Chrome (set CHROME_PATH if it is not in the macOS default location).
// The animated banner also needs img2webp, from Google's libwebp tools.
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import puppeteer from 'puppeteer-core';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = join(root, 'screenshots');
const chrome = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const size = { width: 1600, height: 1000 };

// Every page offers the same four themes, but each has its own control for them.
const pick = sel => (page, value) => page.select(sel, value);
const models = {
  'claude-opus-5.6': { hash: true, jungle: 'sunset' }, // reads #theme=… from the URL
  'gpt-6.3-astra': { set: pick('#theme'), sunny: 'Sunny Kingdom', lava: 'Lava Fortress', jungle: 'Jungle Sunset', retro: 'Retro Pixel' },
  'claude-sonnet-5.6': { set: pick('#theme'), retro: 'pixel' },
  'gpt-6.2-sol': { set: pick('#theme select'), sunny: '0', lava: '1', jungle: '2', retro: '3' },
  'gemini-4-neon': { set: pick('#ctrl-theme'), jungle: 'sunset' },
  'gemini-helium': { set: (page, v) => page.evaluate(s => document.querySelector(s).click(), `[data-theme="${v}"]`) },
  'muse-spark-1.3': { set: pick('#p-theme') },
  'grok-bot': { set: (page, v) => page.evaluate(s => document.querySelector(s).click(), `.theme-btn[data-theme="${v}"]`), jungle: 'sunset' },
  'deepseek-v4.1-flash-1017': { set: pick('#theme') },
};
const themes = ['sunny', 'lava', 'jungle', 'retro'];

const types = { '.html': 'text/html; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  try {
    const body = await readFile(join(root, path));
    res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

// Headless Chrome with a real GPU occasionally drops mid-run, so allow a few attempts.
async function withPage(label, viewport, run) {
  for (let attempt = 1; ; attempt++) {
    let browser;
    try {
      browser = await puppeteer.launch({
        executablePath: chrome,
        args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'],
      });
      const page = await browser.newPage();
      await page.setViewport(viewport);
      return await run(page);
    } catch (e) {
      console.log(`${label} attempt ${attempt} failed: ${e.message.split('\n')[0]}`);
      if (attempt === 3) throw e;
    } finally {
      await browser?.close().catch(() => {});
    }
  }
}

// Leaves only the 3D canvas visible, so worlds can be compared without their panels.
const hideUI = page => page.evaluate(() => {
  const area = c => c.clientWidth * c.clientHeight;
  [...document.querySelectorAll('canvas')].sort((a, b) => area(b) - area(a))[0].dataset.shot = '';
  document.head.insertAdjacentHTML('beforeend',
    '<style>body *{visibility:hidden!important}canvas[data-shot]{visibility:visible!important}</style>');
});

async function save(page, name, thumb) {
  await page.screenshot({ path: join(out, `${name}.webp`), type: 'webp', quality: 84 });
  if (thumb) await page.screenshot({
    path: join(out, 'thumbs', `${name}.webp`), type: 'webp', quality: 80,
    clip: { x: 0, y: 0, ...size, scale: 0.3 },
  });
}

// Every shot starts from a freshly opened page. Switching themes one after another would
// carry over settings such as the time of day, which some themes leave untouched.
const jobs = Object.keys(models).flatMap(name => themes.map(theme => ({ name, theme, label: `${name}-${theme}` })));

async function shoot({ name, theme, label }) {
  const cfg = models[name], value = cfg[theme] ?? theme, first = theme === 'sunny';
  await withPage(label, size, async page => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${base}/${name}.html${cfg.hash && !first ? `#theme=${value}` : ''}`, { waitUntil: 'load', timeout: 60_000 });
    await sleep(7000); // world generation and any opening camera move
    if (first) await save(page, name); // as the page opens, editor panel included
    else if (cfg.set) { await cfg.set(page, value); await sleep(3500); }
    await hideUI(page);
    await sleep(300);
    await save(page, label, true);
    console.log(label, errors.length ? `errors: ${errors.slice(0, 3).join(' | ')}` : 'ok');
  });
}

await mkdir(join(out, 'thumbs'), { recursive: true });
const only = process.argv[2];
const queue = only === 'banner' ? [] : jobs.filter(j => !only || new RegExp(only).test(j.label));
await Promise.all([1, 2, 3].map(async () => { while (queue.length) await shoot(queue.shift()); }));

// The README banner (animated) and the social card share one layout.
if (!only || only === 'banner') {
  const names = {
    'claude-opus-5.6': 'Claude Opus 5.6',
    'gpt-6.3-astra': 'GPT-6.3 Astra',
    'claude-sonnet-5.6': 'Claude Sonnet 5.6',
    'gpt-6.2-sol': 'GPT-6.2 Sol',
    'gemini-4-neon': 'Gemini 4 Neon',
    'gemini-helium': 'Gemini Helium',
    'muse-spark-1.3': 'Muse Spark 1.3',
    'grok-bot': 'Grok Bot',
    'deepseek-v4.1-flash-1017': 'DeepSeek V4.1 Flash',
  };
  const ids = Object.keys(models);
  const tmp = await mkdtemp(join(tmpdir(), 'parks-'));
  const args = ['-loop', '0', '-lossy', '-q', '72', '-m', '6'];
  await withPage('banner', { width: 1280, height: 560 }, async page => {
    await page.goto(`${base}/prompt.md`); // same origin, so the font loads
    await page.setContent(`<style>
      @font-face{font-family:T;src:url(${base}/assets/titan-one-latin.woff2)}
      body{margin:0;height:100vh;overflow:hidden;font-family:T;color:#1c2340}
      img.f{position:absolute;inset:0;width:100%;height:calc(100% - 92px);object-fit:cover}
      h1{position:absolute;left:44px;top:34px;margin:0;font:400 78px/1.05 T;color:#fff;-webkit-text-stroke:12px #1c2340;paint-order:stroke fill}
      #n{position:absolute;left:44px;bottom:120px;padding:10px 22px;background:#fff9ea;border:4px solid #1c2340;border-radius:18px;box-shadow:0 7px 0 #1c2340;font-size:30px}
      #r{position:absolute;inset:auto 0 0;height:88px;background:#4bab35;border-top:4px solid #1c2340;display:flex;justify-content:center;align-items:center;gap:32px}
      #r::before{content:"";position:absolute;left:calc(50% - 512px);width:1024px;border-top:6px dotted #f6dfa4}
      #r img{position:relative;width:88px;height:54px;object-fit:cover;border:4px solid #1c2340;border-radius:13px}
      #r img.on{border-color:#ffc928;box-shadow:0 0 0 4px #1c2340}
    </style>${ids.map(id => `<img class="f" src="${base}/screenshots/${id}-sunny.webp">`).join('')}
    <h1>One prompt,<br>nine theme parks</h1><div id="n"></div>
    <div id="r">${ids.map(id => `<img src="${base}/screenshots/thumbs/${id}-sunny.webp">`).join('')}</div>`, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const frame = (i, blend) => page.evaluate((i, blend, name) => {
      const big = [...document.querySelectorAll('img.f')], next = (i + 1) % big.length;
      big.forEach((x, k) => { x.style.opacity = k === i ? 1 : k === next ? blend : 0; x.style.zIndex = k === next && blend ? 0 : -1; });
      document.querySelectorAll('#r img').forEach((x, k) => x.classList.toggle('on', k === i));
      document.querySelector('#n').textContent = name;
    }, i, blend, names[ids[i]]);
    for (let i = 0; i < ids.length; i++) {
      for (const [blend, ms] of [[0, 1900], [0.33, 70], [0.67, 70]]) {
        await frame(i, blend);
        const file = join(tmp, `${i}-${blend}.png`);
        await page.screenshot({ path: file });
        args.push('-d', String(ms), file);
      }
    }
    await frame(0, 0);
    await page.setViewport({ width: 1200, height: 630 });
    await page.screenshot({ path: join(out, 'social-preview.jpg'), type: 'jpeg', quality: 86 });
  });
  await promisify(execFile)('img2webp', [...args, '-o', join(out, 'banner.webp')]);
  await rm(tmp, { recursive: true });
  console.log('banner ok');
}

server.close();
