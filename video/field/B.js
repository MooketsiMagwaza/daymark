// B · A radio show put together from three desks. The positions are in film pixels, at the plane of focus.
export const title = 'Night Shift';
export const premise = 'Three friends have a roof and four hours to put on a radio show. A sleeve, a running order and a sound check come together across three screens. The first listener is on the next roof.';
export const shots = [
  [0, 2.99, 'A signal', 'A green reflection tracks across the aluminium edge. Turn the handset face-on as the invitation types itself into a new project.', 'Rooftop radio'],
  [2.99, 5.74, 'The invitation', 'The switch goes green. Three initials land, then the phone falls away into a pool of light during the pause.', 'Tonight at eight.'],
  [5.74, 9.05, 'Split the work', 'Match the phone to three hinged displays. The sleeve, the run sheet and the recording meters tip into view in succession.', 'Three desks.'],
  [9.05, 12.38, 'One crew', 'Roll across the stack as each owner starts work. The sleeve moves up the lens and covers it.', 'One show.'],
  [12.38, 16.37, 'Make the sleeve', 'A cursor pulls out the record on a ruled canvas. Shrink the centre label into register and let the yellow stylus start to move.', 'NIGHT SHIFT'],
  [16.37, 20.75, 'Make time', 'Cut on the yellow to the running order. Three blocks slide into their slots. An orange scrubber catches up with the first track.', 'Running order'],
  [20.75, 22.42, 'Check the line', 'Skim a sound check at an oblique angle. The stereo bars separate and the status flips to ready.', 'Line check'],
  [22.42, 27.10, 'The long second', 'Dolly backwards and increase focal length together. The timer stays the same size while the screens behind it race forward. Lights out on the last fraction.', '03 / 02 / 01'],
  [27.10, 30.44, 'Open the channel', 'On the bass entrance, cut to acid green. A red lamp ignites on the hero screen. Six screens break formation behind the handset.', 'ON AIR'],
  [30.44, 33.77, 'Through the transmitter', 'Rush through alternating hoops of displays. The camera banks as they pass, revealing the following ring in the centre.', 'Night Shift'],
  [33.77, 37.10, 'Three close-ups', 'Hit the vinyl grooves, the scheduled set and the twin level meters in tight rhythmic match cuts. Each is still running.', 'NIGHT SHIFT / Running order / Live mix'],
  [37.10, 40.44, 'The array', 'Swing round the outside of the transmitter. Each display keeps its own foreshortening as it travels past the front element.', 'On air'],
  [40.44, 43.77, 'Across the street', 'Cut to near silence and a single handset. A note from the next roof arrives. Hold on the reply.', 'We can hear you.'],
  [43.77, 47.11, 'The whole room', 'The other displays open out from the reply into a wall. All three jobs have gone live. Follow the spinning record into the centre.', 'One show.'],
  [47.11, 50, 'Sign-off', 'The wall collapses into a square of light. The four-point mark turns upright at 48.77. Hold the name.', 'Daymark'],
];

const PI = Math.PI, TAU = 2 * PI;
const green = '#d3ff42', white = '#f7f4eb', ink = '#101114', lilac = '#b79aff', red = '#ff573a';
const unit = n => Math.max(0, Math.min(1, n));
const smooth = n => (n = unit(n), n * n * (3 - 2 * n));
const ease = (x, a, b) => smooth((x - a) / (b - a));
const mix = (a, b, k) => a + (b - a) * k;
const hit = t => Math.exp(-((t - 27.10) * 2.4 % 1 + 1) % 1 * 7);
function rect(c,x,y,w,h,r,color,stroke=0) {
  c.beginPath(); c.roundRect(x,y,w,h,r);
  if (stroke) { c.lineWidth=stroke; c.strokeStyle=color; c.stroke(); }
  else { c.fillStyle=color; c.fill(); }
}
function circle(c,x,y,r,color,stroke=0){
  if (r<=0) return;
  c.beginPath(); c.arc(x,y,r,0,TAU);
  if (stroke) { c.lineWidth=stroke; c.strokeStyle=color; c.stroke(); }
  else { c.fillStyle=color; c.fill(); }
}
function line(c,x,y,u,v,color,w=1) {
  c.beginPath(); c.moveTo(x,y); c.lineTo(u,v); c.strokeStyle=color; c.lineWidth=w; c.stroke();
}
function text(c,str,x,y,size,color=white,weight=600,align='left',width=1080,spacing=-.04) {
  c.font=weight+' '+size+'px Story, sans-serif'; c.letterSpacing=spacing*size+'px';
  c.textAlign=align; c.textBaseline='middle'; c.fillStyle=color; c.fillText(str,x,y,width);
}
function middle(c,str,x,y,size,color=white,weight=650,width=1080) {
  text(c,str,x,y,size,color,weight,'center',width);
}
function spark(c,x,y,s,color) {
  c.save(); c.translate(x,y); c.scale(s,s);
  c.beginPath(); c.moveTo(0,-1);
  for(let i=0; i<4; i++){c.bezierCurveTo(.1,-.29,.29,-.1,1,0); c.rotate(PI/2);}
  c.fillStyle=color; c.fill(); c.restore();
}
function tint(c,x,y,r,rgb,a=1) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'rgba('+rgb+','+a+')');g.addColorStop(1,'rgba('+rgb+',0)');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function pointer(c,x,y,color,name) {
  c.save(); c.translate(x,y); c.beginPath(); c.moveTo(0,0); c.lineTo(47,22);
  c.lineTo(25,28); c.lineTo(18,50); c.closePath();
  c.strokeStyle=ink; c.lineWidth=5; c.stroke(); c.fillStyle=color; c.fill();
  rect(c,37,38,89,42,21,color); middle(c,name,81,60,24,ink,700); c.restore();
}
function record(c,x,y,r,t) {
  if(r<1) return;
  c.save(); c.translate(x,y); c.scale(r/200,r/200);
  circle(c,0,0,200,'#090a0d');
  for(let i=83;i<199;i+=5)circle(c,0,0,i,i%3?'#28282f':'#44444a',1.4);
  c.save(); c.rotate(.2*Math.sin(t));
  for(let j=0;j<2;j++){
    c.beginPath(); c.arc(0,0,195,-.36,.23); c.lineTo(0,0); c.fillStyle='#ffffff19'; c.fill();c.rotate(PI);
  }
  c.restore();
  c.rotate(2.65*t);
  circle(c,0,0,78,green);circle(c,0,0,68,ink,1.6);
  spark(c,0,-36,22,ink); middle(c,'NS  /  01',0,37,17,ink,850);
  circle(c,0,0,10,ink); circle(c,0,0,4,white); c.restore();
}
function meters(c,x,y,w,h,t,color,n=50) {
  for(let i=0;i<n;i++) {
    const a=(.45+.55*Math.abs(Math.cos(9*i+2*t)))*(.55+.32*Math.cos(i*.3-t*7)+.1*Math.sin(t*24+i));
    const v=Math.max(4,h*a);
    rect(c,x+w*i/n,y-v/2,w/n*.68,v,4,color);
  }
}
function crew(c,x,y,t) {
  ['Lou','Sol','Aya'].forEach((s,i)=>{
    const a=ease(t,2.99+i*.4,3.38+i*.4);
    if(!a) return;
    c.save();c.translate(x+i*59,y);c.scale(a,a);
    circle(c,0,0,38,ink);circle(c,0,0,34,[lilac,green,red][i]);
    middle(c,s[0],0,1,34,ink,720);c.restore();
  });
}
function header(c,w,name,live) {
  spark(c,57,55,22,green); text(c,'Daymark',92,57,33,white,710);
  text(c,name,w-43,57,28,live?green:'#cccdd2',550,'right');
  line(c,29,101,w-29,101,'#3b3b42',2);
}
function handset(c,w,h,t,mode) {
  const x=w/2;
  header(c,w,mode==='message'?'Inbox':'Studio',false);
  if(mode==='message'){
    const k=ease(t,41.14,41.66);
    text(c,'Radio crew',36,196,67);
    text(c,'Tonight   /   20:04',40,260,27,'#babac1');
    rect(c,136,331,390,101,46,'#33343a'); middle(c,'Signal okay?',331,383,46);
    c.save();c.translate(35,478);c.scale(.4+k*.6,.4+k*.6);c.globalAlpha=.72+.28*k;
    rect(c,0,0,150+335*k,84+131*k,40,lilac);
    if(k<.85) for(let i=0;i<3;i++)circle(c,44+i*30,42-9*Math.sin(t*9-i),9,ink);
    else {
      text(c,'The next roof',26,40,26,ink);
      text(c,'We can hear',24,107,59,ink,730);
      text(c,'you.',24,165,59,ink,730);
    }
    c.restore();
    const reply=ease(t,42.4,42.72);
    c.save();c.translate(433,748);c.scale(reply,reply);circle(c,0,0,58,green);spark(c,0,0,38,ink);c.restore();
    meters(c,49,890,467,102,t,green,51);return;
  }
  if(mode==='intro'){
    text(c,'New project',40,170,39,'#a8abae');
    const typed='Rooftop radio'.slice(0,Math.floor(14*ease(t,.76,2.55)));
    text(c,typed,37,264,72,white,730,'left',476);
    const pos=Math.min(515,41+c.measureText(typed).width);
    if(t<3&&Math.sin(t*14)>-.6)rect(c,pos,222,4,81,1,green);
    rect(c,30,346,w-60,373,34,lilac);
    const k=ease(t,.34,1.7);
    record(c,x,533,161*k,t*.57);
    text(c,'Tonight at eight.',41,798,56,white,620,'left',469);
    crew(c,76,912,t);
    rect(c,313,868,209,89,45,t<3?'#45454b':green);
    middle(c,t<3?'Invite':t<3.4?'1 joined':t<3.8?'2 joined':'3 joined',417,914,34,t<3?white:ink);
  } else {
    rect(c,24,125,w-48,76,38,red);
    circle(c,178,164,11,white); text(c,'ON AIR',211,167,42,white,820);
    text(c,'Night Shift',x,304,86,white,760,'center',499);
    record(c,x,585,220+hit(t)*9,t);
    meters(c,48,872,464,88,t,green);
    middle(c,'20:00    /    ROOFTOP RADIO',x,957,24,'#c9c9d1',560);
  }
}
function sleeve(c,w,h,t) {
  header(c,w,'Lou   /   Canvas',true);
  const k= t<12.38?.78+.07*Math.sin(t*3):ease(t,12.47,14.08);
  for(let i=38;i<w;i+=33) for(let j=131;j<h;j+=33)circle(c,i,j,2,'#45444b');
  c.save();c.translate(115,138);
  rect(c,0,0,670,468,5,lilac);
  c.save(); c.beginPath();c.rect(0,0,670,468);c.clip();
  for(let i=0;i<15;i++)line(c,-100+i*70,490,10+i*70,-10,'#a485ed',3);
  text(c,'NIGHT',22,92,97,ink,890,'left',247,-.085);
  text(c,'SHIFT',22,179,97,ink,890,'left',224,-.085);
  spark(c,88,344,70,red);
  text(c,'ROOFTOP',26,438,24,ink,750);
  const radius=43+140*k;
  record(c,448,252,radius,t);
  c.translate(605,54); c.rotate(.2+.3*Math.sin(t*1.3));
  rect(c,-12,0,24,235,10,'#1a132a');rect(c,-8,0,16,223,8,green); circle(c,0,0,28,ink);
  circle(c,0,0,15,white); rect(c,-17,202,34,58,8,white);c.restore();
  if(t<15.62) {
    rect(c,448-radius,252-radius,radius*2,radius*2,0,green,3);
    for(const i of [-1,1])for(const j of [-1,1])rect(c,440+radius*i,244+radius*j,16,16,1,white);
    pointer(c,448+radius,252+radius,green,'Lou');
  }
  c.restore();
}
function schedule(c,w,h,t) {
  header(c,w,'Sol   /   Calendar',true);
  text(c,'Running order',43,184,60);
  const a=t<16.37?t-5.65:t-16.37;
  const rows=['Sound check','Opening set','After hours'];
  for(let i=0;i<3;i++){
    const y=240+i*123, k=ease(a,.17+i*.82,.92+i*.82);
    line(c,44,y,851,y,'#494950',1.5);
    text(c,['19:00','20:00','21:00'][i],48,y+57,30,'#dddce3',550);
    const x=mix(967,171+i*66,k);
    rect(c,x,y+10,510,105,24,[lilac,green,red][i]);
    text(c,rows[i],x+21,y+64,40,ink,700);
    circle(c,x+451,y+62,30,ink);middle(c,['A','L','S'][i],x+451,y+63,26,white);
    if(k>0 && k<1)pointer(c,x+330,y+51,white,'Sol');
  }
  const y=249+ease(a,1.37,4.25)*133;
  line(c,155,y,858,y,red,4);circle(c,155,y,8,red);
}
function mixer(c,w,h,t) {
  header(c,w,'Aya   /   Audio',true);
  text(c,t<27.1?'Line check':'Live mix',42,184,66);
  rect(c,637,146,215,78,39,t>=27.1?red:green);
  middle(c,t<21.72?'Testing':t<27.1?'Ready':'On air',744,186,34,t>=27.1?white:ink);
  rect(c,34,263,832,248,29,'#26262d');
  meters(c,61,388,780,204,t,lilac,98);
  for(let i=0;i<2;i++){
    text(c,'LR'[i],50,556+i*45,24,white,700);
    const level=.71+.11*Math.cos(11*t+i)+.1*Math.cos(23*t);
    for(let j=0;j<62;j++)rect(c,88+j*12.6,541+i*45,9,32,2,j/62<level?(j>51?red:green):'#3d3d3f');
  }
}
const faces=new Map();
function face(mode,t) {
  const tall=['intro','live','message'].includes(mode), w=tall?560:900,h=tall?1020:650;
  let cache=faces.get(mode);
  if(!cache){
    const el=document.createElement('canvas');el.width=w;el.height=h;
    cache={el,ctx:el.getContext('2d'),frame:-1};faces.set(mode,cache);
  }
  if(cache.frame===t)return cache.el;
  const c=cache.ctx;
  c.save(); c.fillStyle='#17171d';c.fillRect(0,0,w,h);
  if(tall)handset(c,w,h,t,mode);
  else if(mode==='sleeve')sleeve(c,w,h,t);
  else if(mode==='calendar')schedule(c,w,h,t);
  else if(mode==='mix')mixer(c,w,h,t);
  else {
    const left=Math.max(1,Math.ceil(27.1-t));
    c.fillStyle=green;c.fillRect(0,0,w,h);
    middle(c,t<24.1?'STANDBY':'0'+left,w/2,310,t<24.1?164:511,ink,830,830);
    middle(c,'NIGHT SHIFT    /    20:00',w/2,571,32,ink,700);
  }
  const shine=c.createLinearGradient(0,0,w,h*.4);
  const center=.5+.34*Math.sin(1.08*t);
  shine.addColorStop(0,'#ffffff02');shine.addColorStop(center,'#ffffff11');shine.addColorStop(1,'#ffffff00');
  c.fillStyle=shine;c.fillRect(0,0,w,h);c.restore();cache.frame=t;
  return cache.el;
}
// Rotate a glass pane around its local vertical, then roll the lens. Each vertical strip
// shares depth, so one perspective divide gives both endpoints of that strip.
function screen(c,t,mode,x,y,scale=1,yaw=0,roll=0,alpha=1) {
  if(alpha<=0 || scale<=0)return;
  const src=face(mode,t),w=src.width,h=src.height;
  if(x+scale*h*1.5<0||x-scale*h*1.5>1080||y-scale*h*1.5>1920||y+scale*h*1.5<0)return;
  const sin=Math.sin(yaw),cos=Math.cos(yaw),f=1430;
  const z=u=>f/(f+sin*u),X=u=>u*cos*z(u);
  c.save(); c.globalAlpha*=unit(alpha);c.translate(x,y);c.rotate(roll);c.scale(scale,scale);
  const rim=c.createLinearGradient(0,-h*.55,0,h*.55);
  ['#fbf9ed','#494853','#aeabb2','#202029','#666570','#dfdbd3','#373740'].forEach((s,i)=>rim.addColorStop(i/6,s));
  const pane=(offset,pad,color,stroke=0)=>{
    const left=-w/2-pad,right=-left,top=-h/2-pad,bottom=-top;
    const a=X(left)+offset,b=X(right)+offset,l=top*z(left),r=top*z(right);
    const radius=Math.min((b-a)/4,w===560?56:27);
    c.beginPath(); c.moveTo(a,l+radius);c.quadraticCurveTo(a,l,a+radius,l);
    c.lineTo(b-radius,r); c.quadraticCurveTo(b,r,b,r+radius);c.lineTo(b,bottom*z(right)-radius);
    c.quadraticCurveTo(b,-r,b-radius,-r);c.lineTo(a+radius,-l); c.quadraticCurveTo(a,-l,a,-l-radius);c.closePath();
    if(stroke){c.lineWidth=stroke;c.strokeStyle=color;c.stroke();}
    else{c.fillStyle=color;c.fill();}
  };
  pane(25*sin,19,rim);pane(0,18,'#08080b');pane(0,18,'#bab6bddd',2.8);
  pane(0,0,mode==='clock'?green:'#16161c');c.clip();
  const strips=Math.max(1,Math.ceil(Math.abs(sin)*Math.min(scale,1.7)*40));
  for(let i=0;i<strips;i++){
    const u=w*i/strips-w/2,v=w*(i+1)/strips-w/2;
    const slope=(z(v)-z(u))*h/(X(v)-X(u));
    // Centre each narrow patch on the ideal projection. The neighbouring patches
    // overlap by one display pixel to avoid hairline cracks while rolling.
    const bands=scale>.48?4:2, middle=(z(u)+z(v))*.5;
    const dx=X(v)-X(u), pad=Math.min(3, 1.3/scale);
    const padY=pad+Math.abs(z(v)-z(u))*h/(2*bands*middle);
    for(let j=0;j<bands;j++){
      const offset=(j+.5)/bands-.5;
      c.save();
      c.translate((X(u)+X(v))*.5,middle*h*offset);
      c.transform(1,slope*offset,0,middle,0,0);
      c.drawImage(src,u+w/2,j*h/bands,v-u,h/bands,-dx/2-pad*.5,-h/bands/2-padY*.5,dx+pad,h/bands+padY);
      c.restore();
    }
  }
  c.restore();
}
const types=['sleeve','calendar','mix'];
function stack(c,t,a,b,exit=0) {
  const order=[2,1,0];
  for(const i of order){
    const k=ease(t,a+i*.32,a+.69+i*.32),dir=i===1?-1:1;
    const lead=i===0?exit:0, v=Math.sin(t*1.3+i);
    screen(c,t,types[i],540+dir*(mix(1050,53,k)+48*v),mix(476+i*503+26*v,900,lead),
      mix(.74+.05*v,2.14,lead),mix(dir*(.4+v*.22),.04,lead),
      mix((i-1)*.13+b+v*.055,0,lead),k);
  }
}
function backdrop(c,t){
  c.fillStyle='#09090e';c.fillRect(0,0,1080,1920);
  const daylight=t>=27.10&&t<30.44 || t>=43.77&&t<47.11;
  if(daylight){
    c.fillStyle=green;c.fillRect(0,0,1080,1920);
    tint(c,200,1200,1100,'255,255,229',.46);
  } else {
    tint(c,540+430*Math.cos(t*.53),920+250*Math.sin(t*.9),1340,'132,94,248',.42);
    tint(c,900-130*Math.sin(t),1500,777,'244,76,42',.22);
  }
  c.save(); c.translate(540,960); c.rotate(.16*Math.sin(t*.54));
  const color=daylight?'#07140822':'#feeffc1b';
  for(let i=0;i<13;i++) {
    const r=120+109*((i+t*.54)%13);
    circle(c,0,0,r,color,i%3===0?2:1);
  }
  for(let i=0;i<12;i++){
    c.rotate(PI/6);line(c,0,214,0,1180,color);
    for(let j=0;j<5;j++)line(c,-9,320+j*180,9,320+j*180,color,2);
  }
  c.restore();
}
function orbit(c,t,wide,high,count,rot,base,depth,cam=1) {
  const bodies=[];
  for(let i=0;i<count;i++){
    const a=rot+TAU*i/count, k=1/(1-depth*Math.cos(a));
    bodies.push({k,a,i});
  }
  bodies.sort((p,q)=>p.k-q.k);
  for(const {k,a,i} of bodies) {
    const x=540+wide*Math.sin(a)*k*cam,y=960+high*Math.cos(a)*k*cam;
    screen(c,t,types[i%3],x,y,base*k*cam,.83*Math.sin(a),.29*Math.sin(2*a)+.08*Math.sin(t),.95);
  }
}
export function draw(c,t){
  c.save();
  backdrop(c,t);
  if(t<5.74){
    const open=ease(t,0,1.4), back=ease(t,4.06,5.74);
    tint(c,540,1040,760,'196,255,49',.19*open);
    screen(c,t,'intro',540,960,1.17+.31*(1-open)-.61*back,mix(-1.38,.21,open)-.43*back,-.16+.09*t-.54*back,1-back*.9);
  }else if(t<12.38){
    stack(c,t,5.55,.12*Math.sin(t*1.55),ease(t,11.22,12.38));
    const a=t<9.05?5.74:9.05;
    c.save();c.translate(540,952+68*(1-ease(t,a,a+.48)));
    c.globalAlpha=1-ease(t,10.76,11.62);
    rect(c,-430,-102,860,204,36,white);
    middle(c,t<9.05?'Three desks.':'One show.',0,5,131,ink,790,792);c.restore();
  }else if(t<22.42){
    const i=t<16.37?0:t<20.75?1:2, start=[12.38,16.37,20.75][i], end=[16.37,20.75,22.42][i];
    const angle=(t-start)/(end-start),dir=i===1?-1:1;
    const enter=ease(angle,0,.26),exit=ease(angle,.81,1);
    const color=[lilac,green,red][i];
    const label=['LOU','SOL','AYA'][i];
    c.save(); c.translate(540,945);c.rotate(-.19*dir);
    for(const row of [-1,1])middle(c,label,row*dir*205*(1-enter),row*513,360,color,860,1120);
    c.restore();
    screen(c,t,types[i],540+dir*(1-enter)*95,954+47*Math.sin(PI*angle),
      1.024+.73*(1-enter)+.14*exit,dir*(.85-.98*enter+.69*exit),
      dir*mix(-.23,.1,angle));
  }else if(t<27.10){
    const k=ease(t,22.42,26.93);
    // Move backwards from 280 to 1680, tracking focal length to hold the clock still.
    const dolly=mix(280,1680,k),p=dolly/(dolly+940);
    orbit(c,t,871,1030,9,.68*t,.72,.18,p);
    c.save();c.globalAlpha=ease(t,26.84,27.09);c.fillStyle=ink;c.fillRect(0,0,1080,1920);c.restore();
    screen(c,t,'clock',540,962,.98,.49*(1-k),-.13*(1-k),1-ease(t,26.86,27.08));
  }else if(t<30.44){
    const expansion=ease(t,27.10,27.88);
    orbit(c,t,590,735,6,2.2*(t-27),.56,.21,expansion);
    screen(c,t,'live',540,960,1.06+.19*(1-expansion)+.07*hit(t),.24*Math.sin(t*2),-.085);
  }else if(t<33.77){
    const travel=(t-30.44)*1.2;
    c.save();c.translate(540,960);c.rotate(.5*Math.sin(travel*1.6));c.translate(-540,-960);
    for(let i=4;i>=0;i--){
      const z=i-(travel%1);
      const k=1/(z+1.17);
      orbit(c,t,834,1111,6,i*.65+t*1.5+(Math.floor(travel)*.65),.64,.06,k);
    }
    c.restore();
  }else if(t<37.10){
    const i=t<34.61?0:t<35.44?1:2;
    const k=ease(t,[33.77,34.61,35.44][i],[34.61,35.44,37.10][i]);
    screen(c,t,types[i],540+mix(122,-120,k),962,1.48+.25*k,.52-.99*k,[-.22,.15,-.15][i]);
  }else if(t<40.44){
    const k=ease(t,37.10,40.44);
    c.save();c.translate(540,960);c.rotate(.33*Math.sin(TAU*k));c.translate(-540,-960);
    orbit(c,t,572,628,9,TAU*k+.12,.55,.32,1-.31*k);
    screen(c,t,'live',540,960,.57+.19*k,.46*Math.cos(TAU*k),-.16*Math.sin(t*1.96));
    c.restore();
  }else if(t<43.77){
    c.fillStyle='#0a0a0cbb';c.fillRect(0,0,1080,1920);
    const k=ease(t,40.44,43.77);
    screen(c,t,'message',540,950,.91+.34*k,mix(.45,-.09,k),mix(.085,-.028,k));
  }else if(t<47.11){
    const k=ease(t,43.77,44.56), close=ease(t,46.17,47.11);
    for(let i=0;i<12;i++){
      const dx=i%3-1,dy=Math.floor(i/3)-1.5;
      screen(c,t,types[(i+Math.floor(i/3))%3],540+dx*477*k,960+dy*393*k,.49*k*(1-close),dx*-.35+.18*Math.cos(t*3+i),.088*dx*dy);
    }
    screen(c,t,'sleeve',540,960,1.03+.09*hit(t)+3.6*close,.37*(1-k),-.1+.2*close);
  }else{
    const k=ease(t,47.11,47.83),turn=ease(t,47.56,48.77);
    c.fillStyle='#0d0d11'; c.fillRect(0,0,1080,1920);
    c.save(); c.translate(540,960-126*k); c.rotate((turn-1)*PI/2);
    const side=mix(2040,237,k);
    rect(c,-side/2,-side/2,side,side,side*.25,green);
    spark(c,0,0,side*.38,ink); circle(c,0,0,side*.043,green);c.restore();
    c.globalAlpha=ease(t,47.59,48.08);middle(c,'Daymark',540,1102+72*(1-c.globalAlpha),198,white,710,876);
  }
  c.restore();
}
