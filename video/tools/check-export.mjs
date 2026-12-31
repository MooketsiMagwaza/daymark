// Inspect a local story export without importing any audio into the project.
import {execFileSync,spawnSync} from 'node:child_process';
import {basename} from 'node:path';
import assert from 'node:assert/strict';
import {cut, FPS, H, LENGTH, W} from '../story/time.js';

const file=process.argv[2];
if(!file) throw Error('Pass the mixed or silent MP4 as the first argument.');
const {streams}=JSON.parse(execFileSync('ffprobe',[
  '-v','error','-show_streams','-of','json',file
], {encoding:'utf8'}));
const video=streams.find(s=>s.codec_type==='video');
const audio=streams.find(s=>s.codec_type==='audio');
const silent=process.argv.includes('--silent');
assert.ok(video,'Missing picture');
assert.equal(Boolean(audio),!silent,'Check whether this should be the silent version');
assert.deepEqual([video.width,video.height,video.codec_name,video.pix_fmt],[W,H,'h264','yuv420p']);
assert.equal(video.color_space,'bt709');
for (const key of ['color_transfer','color_primaries']) {
  if (!video[key]) console.warn('Unspecified '+key+' in '+basename(file));
  else assert.equal(video[key],'bt709');
}
assert.equal(Number(video.nb_frames),LENGTH);
for(const key of ['avg_frame_rate','r_frame_rate']){
  const [a,b]=video[key].split('/').map(Number);
  assert.equal(a/b,FPS);
}
for(const s of [video,audio].filter(Boolean)){
  assert.ok(Math.abs(Number(s.duration)-LENGTH/FPS) <= 1/FPS,'Duration differs by more than one frame');
  assert.ok(Math.abs(Number(s.start_time)) <= 1/FPS,'Unexpected start time');
}
if(audio) assert.deepEqual([audio.codec_name,audio.channels,Number(audio.sample_rate)],['aac',2,48000]);
const options=['-hide_banner','-nostats','-xerror','-i',file,'-map','0:v:0'];
if(audio) options.push('-map','0:a:0','-af','ebur128=peak=true');
const result=spawnSync('ffmpeg',[...options,'-f','null','-'],{encoding:'utf8', maxBuffer:4<<20});
if(result.error)throw result.error;
assert.equal(result.status,0,result.stderr.slice(-600));
console.log(cut, basename(file), W+'×'+H, LENGTH+' frames',video.duration+' s',FPS+' fps',video.color_space);
if(audio){
  const summary=result.stderr.split('Summary:').at(-1);
  const level=Number(summary.match(/I:\s+([-\d.]+) LUFS/)?.[1]);
  const peak=Number(summary.match(/Peak:\s+([-\d.]+) dBFS/)?.[1]);
  assert.ok(Number.isFinite(level)&&Number.isFinite(peak),'No measurable programme audio');
  console.log(level+' LUFS integrated, '+peak+' dBTP');
  if(peak > -1 || Math.abs(level+14)>1)console.warn('Review the mix against the delivery target.');
}
