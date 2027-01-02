// The thread behind door.js: answers each request with { status, type, body, cache }.
import { parentPort, workerData } from 'node:worker_threads';
import { library } from './library.js';

const { dir, root } = workerData, lib = library(dir, root);
parentPort.on('message', async ({ id, url, key }) => {
  let answer;
  try { answer = await lib.answer(url, key); } catch (e) { console.error(`replays: ${url.split('?')[0]}: ${e.message}`); answer = { status: 500, body: 'this could not be read' }; }
  parentPort.postMessage({ id, ...answer });
});
