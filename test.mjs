import fs from 'fs'; import os from 'os'; import path from 'path'; import { spawnSync } from 'child_process'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), t = fs.mkdtempSync(path.join(os.tmpdir(), 'st-')); fs.cpSync(path.join(here, 'example'), t, { recursive: true });
let bad = 0; const is = (ok, w) => { console.log((ok ? 'ok   ' : 'FAIL ') + w); bad += !ok; }, run = f => spawnSync(process.execPath, [path.join(here, 'shots.mjs'), f], { encoding: 'utf8' });
const put = (n, o) => { const f = path.join(t, n); fs.writeFileSync(f, JSON.stringify(o)); return f; };
let r = run(path.join(t, 'shots.json')); is(r.status === 0, 'the example works ' + r.stderr); const f = n => fs.readFileSync(path.join(t, 'out', n));
is(fs.readdirSync(path.join(t, 'out')).length === 4, 'four pictures'); is(!f('iphone-1.png').equals(f('iphone-2.png')), '"run" changes the picture');
r = run(put('a.json', { shots: [{ page: 'nope.html' }] })); is(r.status === 1 && /not found/.test(r.stderr), 'says which page is missing');
r = run(put('b.json', { sizes: ['tv'], shots: [{ page: 'page.html' }] })); is(r.status === 1 && /Unknown size/.test(r.stderr), 'says which size is unknown');
fs.rmSync(t, { recursive: true, force: true, maxRetries: 5 }); console.log(bad ? bad + ' FAILED' : 'ALL PASSED'); process.exit(bad ? 1 : 0);
