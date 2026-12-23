// 重い測りを並べて走らせる小さな道具：par(仕事の配列, このファイルの URL) → 結果の配列
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
export async function par(jobs, url, n = Math.max(2, Math.floor(availableParallelism() * 0.5))) {
  const out = Array(jobs.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, jobs.length) }, () => new Promise((res, rej) => {
    const w = new Worker(url, { workerData: 'par' });
    const next = () => { if (i >= jobs.length) { w.terminate(); res(); return; } const k = i++; w.once('message', (m) => { out[k] = m; next(); }); w.postMessage(jobs[k]); };
    w.once('error', rej); next();
  })));
  return out;
}
export const worker = (fn) => { if (!isMainThread && workerData === 'par') { parentPort.on('message', async (j) => parentPort.postMessage(await fn(j))); return true; } return false; };
