// 音の大きさをそろえるための測り（AI は音を聞けない）。どの音も、一番大きい 50ms の強さと長さを出す。node tools/sound.mjs
import { launch, attach, sleep } from './cdp.mjs'; import { serve } from './serve.mjs'; import { tmpdir } from 'node:os';
const s = await serve(5396), c = await launch({ port: 9396, userDataDir: `${tmpdir()}/odsnd${Date.now()}` });
try { const { targetId } = await c.send('Target.createTarget', { url: 'about:blank' }), p = await attach(c, targetId); await p.send('Page.navigate', { url: 'http://localhost:5396/package.json' }); await sleep(500);
  const r = await p.evaluate(`(async()=>{let T=0,ctx;const SR=24000,L=2,KS=['tick','lock','plate','no','whoosh','swing','stab','wish','eat','full','gift','drop','bye','boss','win','lose','big'];window.AudioContext=class{constructor(){ctx=new OfflineAudioContext(1,SR*(KS.length*L+26),SR);Object.defineProperty(ctx,'currentTime',{get:()=>T});Object.defineProperty(ctx,'state',{get:()=>'running'});return ctx;}};
    const a=await import('/src/ui/audio.js'),m=await import('/src/ui/sound.js');a.wake();for(let i=0;i<KS.length;i++){T=i*L;a.play(KS[i],3);await new Promise(r=>setTimeout(r,45));}
    T=KS.length*L;m.startSong();for(let i=0;i<26;i++){T+=.9;await new Promise(r=>setTimeout(r,310));}
    const b=(await OfflineAudioContext.prototype.startRendering.call(ctx)).getChannelData(0),W=SR/20,db=(x)=>Math.round(20*Math.log10(Math.max(1e-6,x))*10)/10,loud=(f,t)=>{let q=0,last=0;for(let i=f*SR;i+W<=t*SR;i+=W){let e=0;for(let j=0;j<W;j++)e+=b[i+j]**2;e=Math.sqrt(e/W);if(e>q)q=e;if(e>.002)last=i/SR-f;}return [db(q),Math.round(last*100)/100];};
    return JSON.stringify([...KS.map((k,i)=>[k,...loud(i*L,(i+1)*L)]),['流れる音',...loud(KS.length*L,KS.length*L+24)]]);})()`);
  for (const [k, d, l] of JSON.parse(r)) console.log(k.padEnd(8), `${d}dB`.padStart(9), `${l}秒`);
} finally { await c.close(); s.close(); }
