// Build a local review desk beside the exports. Videos stay on disk.
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {parseArgs} from 'node:util';
const {positionals: [folder]} = parseArgs({allowPositionals:true});
if (!folder) throw Error('Pass the folder containing the exports.');
const clips=[];
for (const [cut,name,src] of [
  ['vogue','Vogue','daymark-story.mp4'],
  ['kt','ktmelodies','Daymark - ktmelodies.mp4'],
  ['original','Snoh Aalegra','Daymark - Snoh Aalegra.mp4'],
  ['press','Fitzpleasure · Form','Daymark - Fitzpleasure - Form.mp4'],
]) {
  process.env.STORY_CUT=cut;
  const {T,FPS}=await import('../story/time.js?'+cut);
  clips.push({name,src,fps:FPS,marks:{
    'Pull':T.grab,'Week':T.drops.scan,'List':T.stops[0],'Link':T.lifts[2],'Map':T.slam,
    'Cover':T.cover,...(cut==='press'?{'Chase':1350,'Print':1626,'Turn':1676}:{}),
    'Phone':T.pocket,'Ring':T.gather,'Tick':T.done,'Name':T.name
  }});
}
// The guide and review use a small subset of Markdown. Read the same text as the repo.
const inline = s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\*([^*]+)\*/g,'<em>$1</em>')
  .replace(/\[([^\]]+)\]\([^)]+\)/g,'$1');
async function section(file) {
  const doc=await readFile(new URL('../../docs/build/'+file+'.md',import.meta.url),'utf8');
  return doc.trim().split(/\n\n+/).map(block=>{
    if(block.startsWith('# '))return '<h1>'+inline(block.slice(2))+'</h1>';
    if(block.startsWith('## '))return '<h2>'+inline(block.slice(3))+'</h2>';
    const lines=block.split('\n');
    if(block.startsWith('|'))return '<div class="wrap"><table>'+lines.map((line,i)=>{
      if(i===1)return '';
      const el=i?'td':'th';
      return '<tr>'+line.slice(1,-1).split('|').map(c=>'<'+el+'>'+inline(c.trim())+'</'+el+'>').join('')+'</tr>';
    }).join('')+'</table></div>';
    if(block.startsWith('- [ ] '))return lines.map(line=>'<label class="test"><input type="checkbox"><span>'+inline(line.slice(6))+'</span></label>').join('');
    if(block.startsWith('- '))return '<ul>'+lines.map(l=>'<li>'+inline(l.slice(2))+'</li>').join('')+'</ul>';
    return '<p>'+inline(block)+'</p>';
  }).join('\n');
}
const template=await readFile(new URL('./review.html',import.meta.url),'utf8');
const html=template.replace('/* clips */',JSON.stringify(clips))
  .replace('<!-- guide -->',await section('FILM-QA'))
  .replace('<!-- observations -->',await section('FILM-REVIEW'));
await writeFile(join(folder,'Film review.html'),html);
