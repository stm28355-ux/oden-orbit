// 1枚だけ撮る：node tools/shot.mjs <ページ> <出力.png> [幅] [高さ] [押した後の式]
import { launch, attach, sleep } from './cdp.mjs'; import { serve } from './serve.mjs'; import { writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os';
const [, , url, out, w = '1366', h = '657', expr = '', wait = '300'] = process.argv; const port = 5400 + Math.floor(Math.random() * 500); const s = await serve(port);
const c = await launch({ port: port + 4000, userDataDir: `${tmpdir()}/odshot${port}` });
try { const { targetId } = await c.send('Target.createTarget', { url: 'about:blank' }); const p = await attach(c, targetId); await p.send('Runtime.enable');
  c.on((m) => { if (m.method === 'Runtime.exceptionThrown') console.log('ERR', m.params.exceptionDetails.exception?.description); if (m.method === 'Runtime.consoleAPICalled' && /error|warn/.test(m.params.type)) console.log(m.params.type, m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 1200)); });
  await p.send('Emulation.setDeviceMetricsOverride', { width: +w, height: +h, deviceScaleFactor: 1, mobile: false }); await p.send('Page.navigate', { url: `http://localhost:${port}/${url}` });
  for (let i = 0; i < 300 && !(await p.evaluate('window.__ready===true').catch(() => 0)); i++) await sleep(100); await sleep(200);
  if (expr) { console.log(JSON.stringify(await p.evaluate(expr))); await sleep(+wait); }
  const { data } = await p.send('Page.captureScreenshot', { format: 'png' }); writeFileSync(out, Buffer.from(data, 'base64')); console.log('撮った', out); } finally { await c.close(); s.close(); }
