// Render a silent film or a set of storyboard frames. Keep footage and music outside Git.
// node video/field/render.mjs A --boards   (or A, B, C, D, E without --boards to render)
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const id = process.argv[2], boards = process.argv.includes('--boards');
assert.match(id, /^[A-E]$/);
const root = fileURLToPath(new URL('../../',import.meta.url));
const out = join(root,'video/out/field');
const { title, premise, shots } = await import(`./${id}.js`);
let end = 0;
for (const shot of shots) {
  assert.equal(shot[0], end);
  assert.ok(shot[1] > end && shot.length === 5);
  end = shot[1];
}
assert.equal(end, 50);
await mkdir(out, {recursive:true});
const width = boards ? 432 : 1080, height = width * 16 / 9, fps = 30;
const source = await readFile(join(root,'video/field',id+'.js'));
const font = await readFile(join(root,'dist/fonts/figtree.woff2'));
const server = createServer(async ({url},res)=>{
  if (url==='/') return res.end('<!doctype html><meta charset=utf-8><canvas></canvas>');
  if (url==='/film.js') return res.writeHead(200,{'Content-Type':'text/javascript'}).end(source);
  if (url==='/font') return res.writeHead(200,{'Content-Type':'font/woff2'}).end(font);
  if (/^\/(5475311|7686671)-\d+.jpg$/.test(url) && process.env.FOOTAGE) {
    try { return res.writeHead(200,{'Content-Type':'image/jpeg'}).end(await readFile(join(process.env.FOOTAGE,url))); }
    catch { return res.end(); }
  }
  res.writeHead(404).end();
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser = await chromium.launch({executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args:['--use-angle=gl-egl','--ignore-gpu-blocklist','--disable-background-timer-throttling']});
try {
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.evaluate(async ({width,height})=>{
    const font = new FontFace('Story','url(/font)', {weight:'300 900'});
    document.fonts.add(await font.load());
    const {draw,media}=await import('/film.js');
    const canvas = document.querySelector('canvas');
    canvas.width=width; canvas.height=height;
    const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
    const grain=document.createElement('canvas');
    grain.width=grain.height=512;
    const g=grain.getContext('2d'), p=g.createImageData(512,512);
    let seed=511;
    for(let i=0;i<p.data.length;i+=4){
      seed=seed*16807%2147483647;
      p.data[i]=p.data[i+1]=p.data[i+2]=seed%256;
      p.data[i+3]=255;
    }
    g.putImageData(p,0,0);
    const pattern=ctx.createPattern(grain,'repeat');
    window.picture=async t=>{
      const clip=media?.(t);
      let frame=null;
      if (clip) {
        const n=Math.max(0,Math.min(clip[0]===5475311?446:321,Math.round(clip[1]*30)));
        frame=new Image();
        frame.src='/'+clip[0]+'-'+n+'.jpg';
        await frame.decode();
      }
      ctx.reset();
      ctx.save();
      ctx.scale(width/1080,width/1080);
      draw(ctx,t,frame);
      ctx.restore();
      ctx.save();
      ctx.translate(-Math.floor(t*10)*113%512,-Math.floor(t*10)*71%512);
      ctx.globalAlpha=.038;ctx.fillStyle=pattern;ctx.fillRect(0,0,width+512,height+512);
      ctx.restore();
      return canvas.toDataURL('image/jpeg',.947).split(',')[1];
    };
  },{width,height});
  const get = async t => Buffer.from(await page.evaluate(t=>window.picture(t),t),'base64');
  if(boards) {
    await writeFile(join(out,id+'.json'), JSON.stringify({title,premise,shots}));
    for (const [i,[a,b]] of shots.entries()) {
      const time=a+.63*(b-a);
      await writeFile(join(out,id+String(i).padStart(2,'0')+'.jpg'),await get(time));
    }
  } else {
    const ff=spawn(process.env.ENCODER || 'ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-crf','17','-preset','veryfast','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart',join(out,id+'.mp4')],{stdio:['pipe','inherit','inherit']});
    const finished=once(ff,'close');
    try {
      for(let n=0;n<50*fps;n++) {
        if (!ff.stdin.write(await get(n/fps))) await once(ff.stdin,'drain');
        if (n%300===0) console.log(id,n,'/',50*fps);
      }
    } finally { ff.stdin.end(); }
    assert.equal((await finished)[0],0);
  }
  console.log(id,title,'ready');
} finally { await browser.close(); server.close(); }
