// Pictures of a level from any camera. Start a test copy (PORT=3920 FILL=0 ./run.sh), then run from a
// folder where `playwright` resolves: node shot.mjs PORT '[[name,x,y,z,lookX,lookY,lookZ]]'. Never point it
// at the live game: it joins and switches the level. Change the level id and the ws path below as needed.
import { chromium } from 'playwright';
import WebSocket from '/root/workplace/arena-sunder/node_modules/ws/wrapper.mjs';
const w=(ms)=>new Promise(r=>setTimeout(r,ms)), PORT=process.argv[2];
const ws=new WebSocket(`ws://127.0.0.1:${PORT}`); await new Promise(r=>ws.on('open',r));
ws.send(JSON.stringify({t:'join',name:'reflect test',key:'sunder-wake4-shots'})); await w(800);
ws.send(JSON.stringify({t:'choose',id:'sunder'})); await w(1500);
const views=JSON.parse(process.argv[3]);
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const p=await (await b.newContext({viewport:{width:960,height:540}})).newPage(); p.on('pageerror',e=>console.log('ERR',e.message));
await p.route('**/game.js',async r=>{const a=await r.fetch();let t=await a.text();
  for(const [x,y] of [['composer.render();','if(window.draw){composer.render();window.drawn=(window.drawn||0)+1}'],['camera.lookAt(0, 0, 0);','camera.lookAt(0, 0, 0); if(window.__cam){camera.position.set(...window.__cam.slice(0,3));camera.lookAt(...window.__cam.slice(3))}']]){if(!t.includes(x))console.log('missing',x);t=t.replace(x,y)}
  await r.fulfill({response:a,body:t})});
await p.goto(`http://127.0.0.1:${PORT}/`);await w(4000);
await p.addStyleTag({content:'body > *:not(canvas){display:none!important}'});
for(const [name,...cam] of views){const t=Date.now();await p.evaluate(c=>{window.__cam=c;window.drawn=0;window.draw=1},cam);
  await p.waitForFunction(()=>window.drawn>=2,null,{timeout:120000,polling:300});await p.evaluate(()=>window.draw=0);
  await p.screenshot({path:`${process.env.OUT||"."}/${name}.png`,timeout:120000});console.log(name,Date.now()-t,'ms')}
await b.close();ws.close();process.exit(0);
