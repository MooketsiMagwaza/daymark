// Build an offline, printable shot list with clickable video cues.
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const src = fileURLToPath(new URL('../out/field/',import.meta.url));
const dest = process.argv[2] || src;
const names = ['Night-Run','Night-Shift','First-Light','In-an-Instant','Room-for-Two'];
const accents = ['#e6ff48','#c7adff','#ff946e','#9bd5ff','#b5e1be'];
const features = [8,9,10,8,5];
const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const stamp = n => '0:'+n.toFixed(2).padStart(5,'0');
const projects = await Promise.all(names.map(async (name,i)=>{
  const id=String.fromCharCode(65+i);
  const {title,premise,shots}=JSON.parse(await readFile(join(src,id+'.json')));
  const frames = await Promise.all(shots.map(async (_,j)=>'data:image/jpeg;base64,'+(await readFile(join(src,id+String(j).padStart(2,'0')+'.jpg'))).toString('base64')));
  return {id,title,premise,shots,frames,cover:frames[features[i]],file:id+'-'+name+'.mp4',accent:accents[i]};
}));
const font = (await readFile(new URL('../../dist/fonts/figtree.woff2',import.meta.url))).toString('base64');
const doc = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Daymark / Five stories</title>
<style>
@font-face{font-family:Story;src:url(data:font/woff2;base64,${font});font-weight:300 900}
*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:20px}body{margin:0 auto;background:#141418;color:#f7f6ed;max-width:1510px;font:18px/1.42 Story,system-ui;padding:28px 4.5vw 80px}a{color:inherit}
header,nav,.tag,.line{display:flex;align-items:center;justify-content:space-between;gap:14px}header{font-size:23px;letter-spacing:-.05em;border-bottom:1px solid #49494d;padding-bottom:22px}header strong{display:flex;align-items:center;gap:12px}header svg{width:39px;height:39px}header a,nav a{text-decoration:none}small,.num,time,header a,.tag{font:600 13px/1.45 Story;letter-spacing:.06em;text-transform:uppercase;font-variant-numeric:tabular-nums}h1,h2,h3,p{margin:0}h1,h2{letter-spacing:-.061em;line-height:.99}h1{font-size:clamp(50px,7vw,110px);font-weight:600;margin:42px 0 15px}h2{font-size:clamp(40px,5vw,77px);margin:8px 0 16px}p{max-width:65ch;color:#c3c3c9}.intro{margin-bottom:32px}nav{display:grid;grid-template-columns:repeat(5,1fr);align-items:start;gap:1.3vw}nav img{display:block;width:100%;border-radius:8px;transition:transform .25s}nav a:hover img{transform:translateY(-6px)}nav a strong{display:block;font-size:clamp(15px,1.55vw,26px);letter-spacing:-.03em;line-height:1.1;margin-top:13px}nav b{color:var(--accent);margin-right:8px}main{margin-top:58px}section{padding:34px 0;border-top:1px solid #484850;margin:28px 0}.tag,.num,time{color:var(--accent,#ffec79)}.tag a{color:#bbb}
.layout{display:grid;grid-template-columns:minmax(230px,32%) 1fr;gap:3vw;align-items:start;margin-top:32px}aside{position:sticky;top:18px}video{display:block;background:#080809;max-height:84vh;aspect-ratio:9/16;width:100%;border-radius:8px;object-fit:contain}.line{padding-top:13px;font-size:15px}.line a{color:var(--accent)}
button{display:grid;grid-template-columns:clamp(90px,9.5vw,152px) 1fr;text-align:left;align-items:center;gap:22px;background:none;color:inherit;cursor:pointer;width:100%;padding:18px;border:0;border-top:1px solid #42424b;font:inherit}button:hover,button.live{background:#24242b}button.live{box-shadow:inset 3px 0 var(--accent)}button img{width:100%;border-radius:5px}button h3{font-size:clamp(21px,2vw,32px);letter-spacing:-.035em;margin:6px 0;line-height:1.1}button p{font-size:17px}button em{font-style:normal;display:block;color:var(--accent);font-weight:600;margin-top:11px}
.notes{display:grid;grid-template-columns:1fr 1fr;gap:30px}.notes h3{font-size:27px;letter-spacing:-.03em;margin:8px 0}.notes p{font-size:17px;margin:10px 0}footer{padding-top:25px;border-top:1px solid #49494d;font-size:16px;color:#c3c3c9}
@media(max-width:790px){nav{grid-template-columns:repeat(2,1fr);gap:24px 12px}nav a:last-child{grid-column:1/2}.layout,.notes{grid-template-columns:1fr}aside{position:static}video{max-height:68vh}button{grid-template-columns:87px 1fr;gap:14px;padding:15px 0}button p,button em{font-size:15px}time{font-size:12px}.tag{font-size:11px}}
@media print{body{background:white;color:#131319;padding:0}p,button p,button em,header a,footer,time,.tag{color:#17171b}nav{grid-template-columns:repeat(5,1fr)}aside,header a,.tag a{display:none}.layout{display:block}section{break-before:page}button{break-inside:avoid;grid-template-columns:88px 1fr;padding:12px}button p,button em{font-size:14px}h2{font-size:34px}button h3{font-size:19px}}
</style>
<header id="home"><strong><svg viewBox="0 0 40 40"><rect x="1" y="1" width="38" height="38" rx="10" fill="#ffec79"/><path d="M20 5Q21 18 35 20Q21 22 20 35Q19 22 5 20Q19 18 20 5"/><circle cx="20" cy="20" r="2" fill="#ffec79"/></svg>Daymark</strong><a href="#notes">Reference study ↘</a></header>
<h1>Five stories in 50 seconds.</h1>
<p class="intro">Five directions for one soundtrack. Each film uses the opening 50 seconds of alt-J’s “Fitzpleasure”. Choose a film, then select a shot to play from that cue.</p>
<nav>${projects.map(p=>`<a href="#${p.id}" style="--accent:${p.accent}"><img alt="" src="${p.cover}"><strong><b>${p.id}</b>${escape(p.title)}</strong></a>`).join('')}</nav>
<main>${projects.map(p=>`<section id="${p.id}" style="--accent:${p.accent}"><div class="tag">Film ${p.id} / ${p.shots.length} shots / 00:50 <a href="#home">All films ↑</a></div>
<h2>${escape(p.title)}</h2><p>${escape(p.premise)}</p>
<div class="layout"><aside><video playsinline controls preload="none" aria-label="${escape(p.title)}" poster="${p.cover}" src="${p.file}"></video><div class="line"><span>1080 × 1920 · 30 fps</span><a href="${p.file}">Open film ↗</a></div></aside><div>
${p.shots.map(([start,end,title,desc,copy],j)=>`<button data-time="${start}" data-end="${end}"><img alt="" src="${p.frames[j]}"><div><time>${String(j+1).padStart(2,'0')} &nbsp; / &nbsp; ${stamp(start)} – ${stamp(end)}</time><h3>${escape(title)}</h3><p>${escape(desc)}</p>${copy?`<em>${escape(copy)}</em>`:''}</div></button>`).join('')}</div></div></section>`).join('')}</main>
<section id="notes"><div class="tag">Direction notes <a href="#home">All films ↑</a></div><h2>What carries a cut?</h2>
<div class="notes">
<article><h3>Grok pitch · Olaf Motion</h3><p>At 0:00–0:06 the laptop stays at the same oblique angle. A long role description collapses to one face. The contrast makes the team reveal readable even at phone size.</p><p>At 0:13–0:24, blue, dark red and warm lamp light distinguish three beats of a checkout problem. At 0:25–0:35 a falling graph turns into a test. Its rebound answers the question posed by the drop.</p><p>In B, one record sleeve keeps the viewer oriented as the screens move. E keeps a table in view through a change in guest count. The moment a chair crosses the boundary gives the next action a reason.</p></article>
<article><h3>Raven R · Peter Pongo</h3><p>At 0:00–0:08, a close view of the red face gives way to a low wide shot. The hinge, the changing eyes and the shadow on the wall make a small mechanical turn expressive.</p><p>At 0:09–0:13 focus moves between the fish and the speaker. At 0:14–0:18 the room changes while the subject keeps its size. The return to a fixed wall at 0:19 leaves room for the final dance.</p><p>A follows a single bright race number through its changes in scale. C carries a point of light from the sky onto a print. D moves from a measured lens drawing to the glass itself and holds still while a print develops.</p></article>
<article><h3>The music edit</h3><p>The opening pauses around 0:04 and 0:11 leave room for hesitation. The pressure builds at 0:22.42. At 0:27.10 each film changes scale or state. At 0:40.44 the camera settles for a decision, a reply or a developing photograph. The answer arrives at 0:43.77. The tail at 0:48.77 belongs to the name.</p></article>
<article><h3>Footage and credits</h3><p>E intercuts original graphics with stock footage from Pexels, <a href="https://www.pexels.com/video/young-graphic-designers-working-together-5475311/">Young Graphic Designers Working Together</a> and <a href="https://www.pexels.com/video/a-team-planning-and-discussing-ideas-7686671/">A Team Planning and Discussing Ideas</a>. The two rooms stand in for a fictional team. Their shared plan is animated.</p></article>
</div></section>
<footer>Daymark · Private review copies. These are concept films. The interfaces and projects are staged for the stories.</footer>
<script>
const players=[...document.querySelectorAll('video')];
for (const player of players) {
  const shots=player.closest('section').querySelectorAll('button');
  player.onplay=()=>players.forEach(other=>{if(other!==player) other.pause()});
  player.ontimeupdate=()=>shots.forEach(b=>b.classList.toggle('live',+b.dataset.time<=player.currentTime && player.currentTime<+b.dataset.end));
  for(const b of shots)b.onclick=()=>{
    player.currentTime=+b.dataset.time;
    player.play();
    if(matchMedia('(max-width:790px)').matches)player.scrollIntoView({block:'center'});
  };
}
</script></html>`;
await writeFile(join(dest,'Storyboards.html'),doc);
console.log(projects.map(p=>[p.id,p.shots.length]));
