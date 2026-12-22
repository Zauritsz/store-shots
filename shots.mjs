#!/usr/bin/env node
// node shots.mjs shots.json      Makes store pictures of a web page. Needs Chrome, Edge or Chromium, nothing else.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { spawn } from 'child_process'; import { pathToFileURL } from 'url';
const SIZES = { iphone: [1320, 2868, 400], ipad: [2064, 2752, 820], play: [1080, 1920, 400], wide: [2400, 1800, 1200] };   // width, height, width of the page inside
const stop = m => { console.error(m); process.exit(1); };
const file = process.argv[2] || stop('Use: node shots.mjs shots.json'), dir = path.dirname(path.resolve(file)), cfg = JSON.parse(fs.readFileSync(file, 'utf8'));
const list = d => { try { return fs.readdirSync(d); } catch { return []; } }, E = process.env, pw = E.LOCALAPPDATA ? path.join(E.LOCALAPPDATA, 'ms-playwright') : path.join(os.homedir(), process.platform === 'darwin' ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright');
const chrome = [E.CHROME, ...[E.PROGRAMFILES, E['PROGRAMFILES(X86)'], E.LOCALAPPDATA].filter(Boolean).flatMap(p => [p + '/Google/Chrome/Application/chrome.exe', p + '/Microsoft/Edge/Application/msedge.exe']),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  ...list(pw).filter(d => d.startsWith('chromium')).flatMap(d => ['chrome-win/headless_shell.exe', 'chrome-win/chrome.exe', 'chrome-linux/headless_shell', 'chrome-linux/chrome'].map(f => path.join(pw, d, f)))].find(p => p && fs.existsSync(p)) || stop('No Chrome, Edge or Chromium found. Put its path in the CHROME variable.');
const out = path.resolve(dir, cfg.out || 'out'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shots-')); fs.mkdirSync(out, { recursive: true });
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), url = f => pathToFileURL(f).href, jobs = [];
(cfg.shots?.length ? cfg.shots : stop('There are no shots in ' + file)).forEach((s, i) => {
  const src = path.resolve(dir, s.page); if (!fs.existsSync(src)) stop('Page not found: ' + s.page);
  let html = fs.readFileSync(src, 'utf8'); const base = `<base href="${url(path.dirname(src))}/">`; html = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, m => m + base) : base + html;
  if (s.run) { const add = `<script>addEventListener('load',()=>{${s.run}\n})</script>`; html = /<\/body>/i.test(html) ? html.replace(/<\/body>/i, () => add + '</body>') : html + add; }
  fs.writeFileSync(path.join(tmp, `p${i}.html`), html);
  for (const size of s.sizes || cfg.sizes || ['iphone']) {
    const [w, h, pw] = SIZES[size] || stop(`Unknown size "${size}". Use ${Object.keys(SIZES).join(', ')}.`), m = Math.round(w * .083), z = (w - 2 * m) / pw, top = Math.round(h * (w > h ? .24 : .165)), name = `${size}-${i + 1}.png`;
    const font = cfg.font ? `@font-face{font-family:H;src:url(${url(path.resolve(dir, cfg.font))});font-weight:100 900}` : '';
    fs.writeFileSync(path.join(tmp, name + '.html'), `<!DOCTYPE html><meta charset="utf-8"><style>${font}body{margin:0;width:${w}px;height:${h}px;overflow:hidden;position:relative;background:${cfg.background || '#FFC861'}}h1{position:absolute;left:${m}px;right:${m}px;top:0;height:${top}px;margin:0;display:flex;align-items:center;font:800 ${Math.round(Math.min(w, h) * .088)}px/1.06 H,system-ui;letter-spacing:-.02em;color:${cfg.ink || '#1B2036'}}iframe{position:absolute;left:${m}px;top:${top}px;width:${pw}px;height:${Math.ceil((h - top) / z)}px;border:0;background:#fff;transform:scale(${z});transform-origin:0 0;border-radius:${26 / (z > 2 ? 1 : 2)}px ${26 / (z > 2 ? 1 : 2)}px 0 0}</style><h1>${esc(s.text || '')}</h1><iframe src="p${i}.html"></iframe>`);
    jobs.push([name, w, h]);
  }
});
const shoot = ([name, w, h]) => new Promise(done => {
  const to = path.join(out, name); fs.rmSync(to, { force: true });
  const p = spawn(chrome, ['--headless', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--no-first-run', '--user-data-dir=' + path.join(tmp, 'u' + name), `--window-size=${w},${h}`, `--virtual-time-budget=${cfg.wait || 4000}`, '--screenshot=' + to, url(path.join(tmp, name + '.html'))], { stdio: 'ignore' });
  const t = setTimeout(() => p.kill(), 60000);
  p.on('error', () => {}).on('close', () => { clearTimeout(t); let ok = false; try { const b = fs.readFileSync(to); ok = b.readUInt32BE(16) === w && b.readUInt32BE(20) === h; } catch {} console.log((ok ? 'made   ' : 'FAILED ') + path.relative(process.cwd(), to)); done(ok); });
});
const results = []; await Promise.all(Array.from({ length: 4 }, async () => { for (let j; (j = jobs.shift());) results.push(await shoot(j)); }));   // four at a time
try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
process.exit(results.every(Boolean) ? 0 : 1);
