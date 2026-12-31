// Film C. All coordinates in portrait pixels. The same four-point light is the
// first star, a registration mark on the print and the cut-out in the logo.
export const title = 'First Light';
export const premise = 'Three friends have until sunrise to finish the poster for a lakeside concert. As they assemble it in Daymark, their artwork becomes the landscape around them.';
export const shots = [
  [0, 2.99, 'Night watch', 'Drift over blue ridges and a dark lake. A single star pulses brighter than its neighbours. The clock is the only clue to the deadline.', '05:47'],
  [2.99, 5.74, 'A falling star', 'Follow the star down. Its trail burns across the sky, touches the lake and spreads in rings through a moment of near silence.', ''],
  [5.74, 8.38, 'The brief', 'A dark glass project board rises out of the reflection. Hold the concert title above the horizon as the first assignment comes in.', 'Daymark · First Light · Concert poster'],
  [8.38, 12.38, 'Three hands', 'Two more assignments slide into the same project. Three colours pick out the people. A thin line of orange travels up the metal edge.', 'Palette · Lettering · Artwork'],
  [12.38, 16.37, 'Pigment', 'Push through the board to a single enlarged task. Mira samples dawn. Little swatches grow from cool violet to warm apricot. The first tick lands.', 'Mira · Palette'],
  [16.37, 19.71, 'The letterpress', 'Cut across the edge of a second card. Sol tests the weight of two letters. Watch the counters close up as the type gets heavier.', 'Sol · Lettering · Ff'],
  [19.71, 22.42, 'Contour lines', 'A mint card takes over. Kit traces the curved hills in fine lines and gives the project its third green tick.', 'Kit · Artwork'],
  [22.42, 27.10, 'Exposure', 'Clear the work surface. Move directly towards an unprinted sheet, silhouetted against a growing halo. Three small marks lock into registration before the drop.', 'First Light · Print proof'],
  [27.10, 30.44, 'Flood the paper', 'On the first big impact, expose a hot orange gradient. A cream sun cuts through it. Rings and ridges surge out past the edges of the stock.', ''],
  [30.44, 33.77, 'Set the title', 'The camera banks the other way. Two oversized lines of type snap into their masks and the festival title becomes legible.', 'First Light'],
  [33.77, 37.11, 'Finish the plate', 'A flock of small glints collapses onto a single stamp. The date and the venue come through like a final pass of ink.', 'Lake stage · 06:00 · 21 Jun'],
  [37.11, 40.44, 'Edition', 'Two more prints fan out. Hold on the finished design, then use the front print to wipe into the real horizon.', 'First Light'],
  [40.44, 43.77, 'Before doors', 'The music thins. Match the disc on the print to the sun over the water. A flock glides out of the hills. Let the first light spread.', '06:00'],
  [43.77, 46.49, 'House lights', 'Erupt from the shoreline into a fan of luminous beams. The sun climbs through the fan and takes on the shape of the Daymark tile.', ''],
  [46.49, 50, 'Daybreak', 'Settle the four-point mark into its yellow tile. Let the name and closing line arrive over the living lake, with the final glint on the release.', 'Daymark · Made before sunrise.'],
];
const PI = Math.PI, TAU = PI*2, {sin,cos,pow} = Math;
const clamp = v => Math.max(0,Math.min(1,v));
const ease = (t,a,b) => {const u=clamp((t-a)/(b-a)); return u*u*(3-2*u);};
const mix = (a,b,u) => a+(b-a)*u;
const spring = (t,a) => {const d=Math.max(0,t-a); return 1-Math.exp(-8*d)*cos(10*d);};
const hash = n => { const k=sin(n*482.31+12.98)*43827.91;return k-Math.floor(k); };
const ink='#13152b', white='#fff9e9', lemon='#ffec81';
const colours=['#d2b1ff','#ff9876','#8af4ca'];
const names=['Mira','Sol','Kit'], jobs=['Palette','Lettering','Artwork'];
function rect(c,x,y,w,h,r,colour) {
  c.fillStyle=colour;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
function line(c,x,y,X,Y,width,colour) {
  c.strokeStyle=colour;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
}
function disc(c,x,y,r,colour) {
  c.fillStyle=colour;c.beginPath();c.arc(x,y,Math.max(0,r),0,TAU);c.fill();
}
function type(c,text,x,y,size,weight=600,col=white,align='left',spacing=-.04) {
  c.font=weight+' '+size+'px Story';c.letterSpacing=spacing*size+'px';
  c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.fillText(text,x,y);
}
function grad(c,y,h,...cols){
  const g=c.createLinearGradient(0,y,0,y+h);cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));return g;
}
function glow(c,x,y,r,colour){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,colour);g.addColorStop(1,colour.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function sparkle(c,x,y,r,colour,turn=0){
  c.save();c.translate(x,y);c.rotate(turn);c.beginPath();c.moveTo(0,-r);
  for(let i=0;i<4;i++){c.bezierCurveTo(0,-r*.4,r*.4,0,r,0);c.rotate(PI/2);}
  c.fillStyle=colour;c.fill();c.restore();
}
function badge(c,x,y,r,a=0) {
  c.save();c.translate(x,y);c.rotate(a);
  rect(c,-r,-r,2*r,2*r,r*.6,lemon);sparkle(c,0,0,r*.75,'#211e11');disc(c,0,0,r*.12,lemon);c.restore();
}
function ridge(c,base,amp,phase,offset,fill) {
  c.beginPath();c.moveTo(0,1920);
  for(let n=0;n<=270;n++) {
    const x=n*4,u=(x+offset)*.005;
    c.lineTo(x,base+amp*(.58*sin(u+phase)+.31*cos(1.83*u+phase)+.14*sin(4.1*u)+.05*cos(10*u+phase)+.025*sin(27*u)+.014*hash(n)));
  }
  c.lineTo(1080,1920);c.closePath();c.fillStyle=fill;c.fill();
}
function terrain(c,t,day) {
  const h=1270, rise=day?1:ease(t,0,27), x=540+55*sin(t*.12), y=day?1100-305*ease(t,40.44,46.49):1390-rise*310;
  c.fillStyle=grad(c,0,h,'#030921','#101949','#584989','#eb8072');c.fillRect(0,0,1080,1920);
  c.save();c.globalAlpha=rise;
  c.fillStyle=grad(c,0,h,'#1e3777','#8f75b6','#ff8d80','#ffd285');c.fillRect(0,0,1080,h);c.restore();
  for(let i=0;i<162;i++){
    const sx=(hash(i)*1100+t*(.9+hash(i+57)))%1100,sy=hash(i+1)*920;
    c.globalAlpha=(1-rise*.88)*(.45+.37*sin(t*1.35+i));
    disc(c,sx,sy,1+hash(i+2)*2.1,white);
  }
  c.globalAlpha=1;
  glow(c,x,y,910,'#ff914899');glow(c,x,y,500,'#ffcb70dd');
  for(let i=0;i<24;i++){
    const cx=(hash(i+198)*2200+t*(i%4+2))%2200-560,cy=665+420*hash(i+84);
    c.save();c.translate(cx,cy);c.scale(1,.012+.043*hash(i));glow(c,0,0,160+hash(i)*390,'#fff4c133');c.restore();
  }
  const sunRadius=day?142:120;
  const lock=day?ease(t,44.24,46.49):0;
  if(!lock)disc(c,x,y,sunRadius,white);
  for(let n=0;n<4;n++){
    const colours=day?['#e88872','#b56374','#744273','#362953']:['#ad6582','#784778','#3e3067','#151832'];
    ridge(c,1054+n*64,87-n*4,n*3.9,100*n+t*(3+n*3),colours[n]);
  }
  c.fillStyle=day?grad(c,h,650,'#f59c86','#794876','#332954','#13132b'):grad(c,h,650,'#78508b','#202655','#131735','#080e24');c.fillRect(0,h,1080,680);
  c.save();c.translate(x,h);c.scale(.37,1);glow(c,0,0,700,'#ffb34466');c.restore();
  // Ripples get broader as the lens comes closer to the water.
  for(let i=0;i<470;i++){
    const z=pow(hash(i*9),1.7), sy=h+z*660, sx=(hash(i)*1150+sin(t*1.2+i)*(10+20*z))-35;
    c.globalAlpha=(.18+.22*hash(i+9))*(.75+.25*sin(i+t*2));
    const shine=Math.abs(sx-x)<(30+120*z)*hash(i+912);
    rect(c,sx,sy,(10+hash(i)*64)*(.3+z),1+z*3,2,shine?'#fff7b4':i%2?'#ffcab2':'#13133e');
  }
  c.globalAlpha=1;
  ridge(c,1746,166,4.2,t*35,'#0e112c');ridge(c,1850,150,1.8,t*57,'#080b1f');
  if(day){
    for(let i=0;i<12;i++){
      const bx=100+(t-40.44)*93+i*40,by=900-100*sin(i*.32)-i*11-31*(t-40.44),b=5+7*hash(i);
      const wing=b*sin(4.7*t+i*2);
      line(c,bx,by,bx-b,by-wing,3,ink);line(c,bx,by,bx+b,by-wing,3,ink);
    }
    const fan=ease(t,43.77,44.2)*(1-ease(t,45.6,46.7));
    if(fan){
      c.save();c.translate(540,h);c.globalCompositeOperation='lighter';
      for(let i=0;i<19;i++){
        c.save();c.rotate((i-9)*(.085+.062*fan)+.09*sin(t*6+i));
        c.globalAlpha=fan*(.2+.12*sin(i*2+t*11));
        c.beginPath();c.moveTo(0,0);c.lineTo(-42,-1600);c.lineTo(42,-1600);c.fillStyle=grad(c,-1600,1600,'#ff997700','#ffcc83');c.fill();c.restore();
      }
      c.restore();
    }
    if(lock){
      const sx=mix(x,540,lock),sy=mix(y,752,lock),r=mix(sunRadius,112,lock);
      c.save();c.translate(sx,sy);c.rotate(-PI*(1-lock));
      rect(c,-r,-r,r*2,r*2,r*(1-.4*lock),lemon);
      sparkle(c,0,0,.75*r*lock,'#211e11');disc(c,0,0,.12*r*lock,lemon);c.restore();
    }
  }
}
function alarm(c,t,day) {
  const enter=day?ease(t,40.44,40.94):ease(t,0,.85),exit=day?ease(t,43.2,43.77):ease(t,2.99,3.7);
  c.save();c.globalAlpha=enter*(1-exit);
  type(c,day?'06:00':'05:47',540,485+(1-enter)*45-exit*25,218,350,white,'center',-.07);c.restore();
}
function night(c,t){
  terrain(c,t,false);
  const k=ease(t,2.99,4.52),x=mix(792,540,k),y=755+k*520;
  if(t<4.52) {
    const pulse=1+.14*sin(10*t);
    glow(c,x,y,165*pulse,'#ffee99bb');
    line(c,x,y,x+87*sin(k*PI),y-180*sin(k*PI),3,'#ffedb0aa');
    sparkle(c,x,y,(33+9*k)*pulse,lemon,t*.3);
  }
  for(let i=0;i<4;i++){
    const a=ease(t,4.42+i*.2,6.45+i*.2);if(!a)continue;
    c.save();c.globalAlpha=1-a;c.translate(540,1282);c.scale(1,.21);
    c.strokeStyle=lemon;c.lineWidth=5;c.beginPath();c.arc(0,0,990*Math.sqrt(a),0,TAU);c.stroke();c.restore();
  }
  alarm(c,t,false);
}
function check(c,x,y,k){
  disc(c,x,y,32,ink);disc(c,x,y,26,white);
  if(!k)return;
  disc(c,x,y,32*k,'#00a879');c.save();c.globalAlpha=clamp(k);
  line(c,x-13,y,x-3,y+11,6,white);line(c,x-3,y+11,x+14,y-11,6,white);c.restore();
}
function board(c,t) {
  const a=spring(t,5.74),zoom=ease(t,11.4,12.38);
  c.save();c.translate(540,1000+1220*(1-a)-95*zoom);c.rotate(-.045+.054*ease(t,6,11));
  const scale=.91+.08*ease(t,6,11)+.25*zoom;c.scale(scale,scale);
  c.shadowColor='#090920aa';c.shadowBlur=65;c.shadowOffsetY=38;
  rect(c,-436,-508,872,1016,68,'#090a1a');c.shadowColor='transparent';
  rect(c,-431,-503,862,1006,62,grad(c,-503,1006,'#abb2d4','#363345','#ffb876'));
  rect(c,-424,-497,848,994,55,grad(c,-500,1000,'#232539','#0e1023','#242234'));
  badge(c,-333,-406,35);type(c,'Daymark',-277,-403,43,700);
  type(c,'05:48',352,-403,35,500,white,'right');
  line(c,-365,-335,365,-335,2,'#ffffff34');
  type(c,'First Light',-357,-226,109,650);
  type(c,'Concert poster',-352,-124,42,500,'#dddced');
  for(let i=0;i<3;i++){
    const k=spring(t,[6.7,8.38,9.62][i]);if(!k)continue;
    c.save();c.translate((1-k)*400,20+151*i);c.globalAlpha=clamp(k);
    rect(c,-373,-66,746,132,31,colours[i]);
    disc(c,-301,0,37,ink);type(c,names[i][0],-301,2,37,700,white,'center');
    type(c,jobs[i],-232,2,55,640,ink);type(c,names[i],305,3,38,530,ink,'right');
    c.restore();
  }
  c.restore();
}
function study(c,t,i) {
  const start=[12.38,16.37,19.71][i],end=[16.37,19.71,22.42][i],u=(t-start)/(end-start);
  const w=ease(u,0,.22),tap=spring(t,end-.72);
  c.save();c.translate(540,966);c.rotate((i%2?1:-1)*(.12-.25*u));
  const s=1.12-.19*w+.06*u;c.scale(s,s);
  c.shadowColor='#09082088';c.shadowBlur=82;c.shadowOffsetY=48;
  rect(c,-424,-510,848,1020,58,colours[i]);c.shadowColor='transparent';
  type(c,names[i],-350,-405,51,600,ink);check(c,320,-405,tap);
  line(c,-351,-326,351,-326,3,ink);
  type(c,jobs[i],-356,-217,114,680,ink);
  c.save();c.beginPath();c.roundRect(-362,-85,724,526,40);c.clip();
  rect(c,-362,-85,724,526,0,ink);
  if(i===0){
    ['#2d265c','#7354ca','#e5658c','#ff8a48','#ffda79','#fff2cc'].forEach((col,j)=>{
      const k=spring(t,start+.14+j*.32);
      rect(c,-348+j*116,431-500*k,107,535,27,col);
    });
  }else if(i===1){
    for(let j=0;j<10;j++)line(c,-360,-50+j*57,360,-50+j*57,2,'#ffffff22');
    type(c,'Ff',0,206,491,Math.round(300+600*ease(u,.05,.78)),white,'center',-.08);
  }else{
    for(let j=0;j<22;j++){
      c.beginPath();
      for(let x=-390;x<390;x+=6){
        const y=105+j*18+102*sin(x*.008+j*.06-t*1.3)+26*cos(x*.017+t*2);
        if(x>mix(-390,390,ease(u,.01+j*.011,.51+j*.011)))break;
        c.lineTo(x,y);
      }
      c.strokeStyle=j%3?colours[2]:lemon;c.lineWidth=5;c.stroke();
    }
  }
  c.restore();c.restore();
}
function registration(c,t){
  const k=ease(t,22.42,27.1);
  glow(c,540,952,500+k*600,'#ffcd8fbb');
  c.save();c.translate(540,966);c.rotate(-.17*(1-k));const s=.52+.48*k;c.scale(s,s);
  rect(c,-398,-514,796,1028,8,'#ffeca5');rect(c,-395,-511,790,1022,8,ink);
  type(c,'First Light',0,-367,89,620,white,'center');
  type(c,'Print proof',0,391,41,450,white,'center');
  for(let j=0;j<3;j++){
    const d=1-ease(t,22.45+j*1.05,24.2+j*.97),a=j*TAU/3+t*.18;
    c.save();c.translate(cos(a)*176*d,sin(a)*176*d);c.rotate(a*d);
    c.globalCompositeOperation='screen';sparkle(c,0,0,116+100*k,colours[j]);c.restore();
  }
  for(let j=0;j<72;j++){
    c.save();c.rotate(j*TAU/72);line(c,0,258,0,258+(j%6?18:44),5,j/72<k?lemon:'#49415e');c.restore();
  }
  c.restore();
}
const impact=(t,at,period)=>Math.exp(-4*((t-at)/period%1));
function titleLine(c,text,y,t,start){
  c.save();c.beginPath();c.rect(-370,y-126,740,253);c.clip();
  const reveal=ease(t,start,start+.45);
  c.translate(-347,y+(1-reveal)*258);
  c.font='850 257px Story';c.letterSpacing='-18px';
  c.scale(680/c.measureText(text).width,1);
  type(c,text,0,0,257,850,ink,'left',-.07);
  c.restore();
}
function poster(c,t,x,y,scale,angle,side){
  const rise=ease(t,27.1,30.44),stamp=ease(t,33.77,34.4);
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
  c.shadowColor='#0d0924a8';c.shadowBlur=side?32:62;c.shadowOffsetY=28;
  rect(c,-396,-512,792,1024,5,'#b9644e');c.shadowColor='transparent';
  rect(c,-398,-518,796,1024,5,white);
  c.save();c.beginPath();c.rect(-385,-505,770,998);c.clip();
  const tint=ease(t,27.1,27.94);
  c.fillStyle=grad(c,-510,1010,'#fff5d7','#ffc654','#ff6135','#ed3665','#5e3ebc');
  c.fillRect(-385,-505,770,998);
  c.fillStyle='#ffdb74';c.fillRect(-385,-505,770,998*(1-tint));
  const cy=460-rise*319;
  disc(c,0,cy,294,white);
  for(let j=0;j<18;j++){
    const a=j*PI/9+t*.016;
    line(c,316*cos(a),cy+316*sin(a),360*cos(a),cy+360*sin(a),4,'#fff1ccaa');
  }
  // Fine offset contour lines repeat the artwork assignment.
  for(let j=0;j<28;j++){
    c.beginPath();c.moveTo(-397,560);
    for(let i=-397;i<=400;i+=9){
      const z=sin(i*.008+j*.06-t*1.3)+.2*cos(i*.017+t*2);
      c.lineTo(i,cy+34+j*13+z*(84+13*sin(t+j*.1)));
    }
    c.lineTo(400,560);c.closePath();
    c.fillStyle=j<10?'#ff6242':j<19?'#643cc7':ink;c.fill();
    c.strokeStyle=j<10?'#ffd28d':j<19?'#fc8a9d':'#8975bc';c.lineWidth=2;c.stroke();
  }
  titleLine(c,'First',-380,t,30.44);
  titleLine(c,'Light',-176,t,31.28);
  c.save();c.globalAlpha=stamp;
  type(c,'LAKE STAGE',-339,443,32,750,white,'left',.025);
  type(c,'06:00',71,443,32,750,white,'center',.025);
  type(c,'21 JUN',345,443,32,750,white,'right',.025);c.restore();
  if(stamp){
    c.save();c.translate(218,56);c.rotate((1-stamp)*TAU-.24);
    const size=(2-stamp)*stamp;c.scale(size,size);
    c.beginPath();
    for(let i=0;i<60;i++){const a=i*PI/30,r=i%2?92:104;c.lineTo(r*cos(a),r*sin(a));}
    c.closePath();c.fillStyle='#c3fa6f';c.fill();
    sparkle(c,0,0,69,ink);disc(c,0,0,11,'#c3fa6f');c.restore();
  }
  c.restore();
  // Small shifts in oblique reflected light across the paper.
  const sheen=c.createLinearGradient(-400,-100,400,160);
  const k=.47+.28*cos(t*1.2);
  sheen.addColorStop(0,'#fff9d700');sheen.addColorStop(k,'#fff9d728');sheen.addColorStop(1,'#fff9d700');
  rect(c,-398,-518,796,1024,5,sheen);c.restore();
}
function press(c,t){
  const pulse=impact(t,27.1,5/12),wide=ease(t,27.1,28.77);
  const fan=ease(t,37.11,38.18),zoom=ease(t,39.63,40.44);
  const x=540+sin(t*1.2)*21,y=960+cos(t*1.4)*29;
  c.fillStyle=grad(c,0,1920,'#29153c','#ff5d34','#ffd469','#f9555a','#26183f');
  c.fillRect(0,0,1080,1920);
  c.save();c.translate(x,y);
  for(let j=0;j<23;j++){
    c.save();c.rotate(j*.036+t*.6);
    const r=270+((j*45+(t-27.1)*280)%1000);
    c.scale(1+.18*sin(t*1.11),1+.11*cos(t*1.37));
    c.beginPath();c.ellipse(0,0,r,r*.90,0,0,TAU);c.strokeStyle=j%4?'#ffd38899':'#27172e66';c.lineWidth=j%4?3:9+8*pulse;c.stroke();c.restore();
  }
  for(let i=0;i<48;i++){
    const angle=i*TAU/48+.48*t+hash(i)*.21,rr=450+hash(i+77)*690;
    const gather=ease(t,32.96,34.19);
    const sx=mix(rr*cos(angle),208,gather),sy=mix(rr*sin(angle),51,gather);
    if(gather<1)sparkle(c,sx,sy,(8+36*hash(i+32))*(1-gather),i%3?white:lemon,angle);
  }
  c.restore();
  // Enter on an extreme close-up, then bank left and right before the reveal.
  const bank=.15*sin((t-27.1)*.94)*(1-fan)-fan*.056;
  const size=1.44-.5*wide+.07*sin(t*2)+pulse*.025-.18*fan;
  if(fan){
    poster(c,t,x+119*fan,y+50,.72,.32*fan,true);
    poster(c,t,x-119*fan,y+34,.72,-.33*fan,true);
  }
  poster(c,t,x,y-zoom*650,size+zoom*3.6,bank*(1-zoom),false);
  if(t<27.42) {
    c.save();c.globalAlpha=.75*(1-ease(t,27.1,27.42));c.fillStyle=white;c.fillRect(0,0,1080,1920);c.restore();
  }
}
function closing(c,t){
  terrain(c,t,true);alarm(c,t,true);
  const show=ease(t,46.32,46.95);
  if(show){
    c.save();c.globalAlpha=show;
    type(c,'Daymark',540,1014+65*(1-show),222,700,ink,'center',-.062);
    const lineIn=ease(t,46.85,47.37);
    c.globalAlpha=lineIn;type(c,'Made before sunrise.',540,1175+28*(1-lineIn),58,580,white,'center');
    c.restore();
  }
  const glint=sin(PI*ease(t,48.69,49.42));
  if(glint>0)sparkle(c,637,657,glint*57,white,t*1.5);
}
export function draw(c,t) {
  c.save();c.lineCap='round';c.lineJoin='round';c.textBaseline='middle';
  if(t<12.38){
    night(c,t);if(t>=5.74)board(c,t);
  }else if(t<27.1){
    terrain(c,t,false);
    if(t<22.42)study(c,t,t<16.37?0:t<19.71?1:2);
    else registration(c,t);
  }else if(t<40.44)press(c,t);
  else closing(c,t);
  // Feather the corners to keep the eye inside the portrait frame.
  const vignette=c.createRadialGradient(540,960,468,540,960,1160);
  vignette.addColorStop(0,'#08052300');vignette.addColorStop(1,'#08052364');
  c.fillStyle=vignette;c.fillRect(0,0,1080,1920);c.restore();
}
