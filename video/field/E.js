// E. Two real workrooms, a shared drawing, and two last-minute guests.
// The footage is cropped from the original frames, never stretched to fit.
export const title = 'Room for two';
export const premise = 'A dinner for six becomes a dinner for eight. Two studios share a floor plan in Daymark. One small turn makes room for everybody.';
export const shots = [
  [0, 2.99, 'Studio one', 'Open inches from the planner at her laptop. Let the camera pull out into a wide strip of film as the red location marker lands.', 'Studio 01 · Dinner for six.'],
  [2.99, 5.74, 'Counting heads', 'Split the same take three ways. Six red dots arrive in pairs across the centre fold. Hold on the empty gap after the sixth.', '6 places'],
  [5.74, 8.38, 'Studio two', 'Cut to bright daylight in a different room. The people here are gathered around one screen. A bold caption announces two extra names.', 'Studio 02 · Two more guests.'],
  [8.38, 10.73, 'The ask', 'Punch in on the group. A Daymark note unrolls over the wood of the table. The two late names join the list.', 'Can we fit eight? · Eli + Flo'],
  [10.73, 12.38, 'Shared project', 'Match the note to the corner of a project sheet. Six chair positions pop onto a measured grid in the first complete view of the room.', 'Daymark · Supper club · 6 seats'],
  [12.38, 16.37, 'Same drawing', 'Cut back to the first room, now across the top half of the frame. Below, a pointer drags two chair outlines to the ends of the table.', 'Try the ends.'],
  [16.37, 19.71, 'The snag', 'Expand the plan until it fills the frame. Both chairs collide with the red edge of the room. The ruler holds on the short side.', 'Too tight.'],
  [19.71, 22.42, 'Reconsider', 'Follow a green pointer over the table. The two new seats pull back. An arc grows around the centre of the drawing.', 'What if we turn it?'],
  [22.42, 27.10, 'Pencil test', 'Hold on the first team through the build. Pan from the laptop to the person drawing on the right. A grease-pencil arc traces a quarter turn across the image.', '90°'],
  [27.10, 30.44, 'Rotate', 'Hard cut to a red drafting board. The table turns a quarter circle with its six seats attached. Measurements tick past the edge.', '0° → 90°'],
  [30.44, 33.77, 'Eight places', 'The new chairs enter from the top and bottom. Eight small plates land one after another in time. The outline turns green.', '8 seats'],
  [33.77, 37.11, 'The review', 'Put the bright studio in the middle of a strip of plan details. The trim marks move apart, revealing the people behind the decision.', 'Looks good.'],
  [37.11, 40.44, 'Place cards', 'Look straight down on the finished table. A green tick covers each initial while flowers run down the centre of the table. The two new seats keep their yellow colour.', 'Supper club · 8 seats'],
  [40.44, 43.77, 'Hold', 'Return to the daylight team without the drafting board. Let the last reply come in slowly over the quiet passage.', 'Room for two.'],
  [43.77, 46.49, 'Close the project', 'Snap the floor plan into a rounded project tile. Eight dots contract into the Daymark symbol.', 'Dinner for eight.'],
  [46.49, 50, 'Signature', 'Leave the yellow mark and the name on dark green book cloth. At the last release the registration corners fold away.', 'Daymark · One place to work together.'],
];

const dark='#112d24', red='#df402b', gold='#ffea71', cream='#f5f1df', green='#9cd4a7', white='#fffdf3';
const {PI,sin,cos}=Math, TAU=PI*2;
const clamp=x=>Math.max(0,Math.min(1,x));
const mix=(a,b,k)=>a+(b-a)*k;
const ease=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u);};
const pop=(t,start)=>{const d=Math.max(0,t-start);return 1-Math.exp(-10*d)*cos(d*13);};
const reels=[
  [0,5.74,5475311,0,1],
  [5.74,10.73,7686671,0,.9],
  [12.38,16.37,5475311,5.74,1],
  [22.42,27.1,5475311,9.73,1],
  [33.77,37.11,7686671,4.5,.9],
  [40.44,43.77,7686671,7.51,.9],
];
export function media(t){
  for(const [a,b,id,offset,rate] of reels)if(t>=a&&t<b)return [id,offset+(t-a)*rate];
  return null;
}
function box(c,x,y,w,h,col,r=0){
  c.fillStyle=col;
  if(r){c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
  else c.fillRect(x,y,w,h);
}
function dot(c,x,y,r,col){
  c.fillStyle=col;c.beginPath();c.arc(x,y,Math.max(0,r),0,TAU);c.fill();
}
function stroke(c,x,y,X,Y,col,w=2){
  c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
}
function text(c,s,x,y,size,col=dark,weight=600,align='left',gap=-.045){
  c.font=weight+' '+size+'px Story';c.letterSpacing=gap*size+'px';
  c.textBaseline='middle';c.textAlign=align;c.fillStyle=col;c.fillText(s,x,y);
}
function photo(c,img,x,y,w,h,u,v,z=1){
  if(!img||w<1||h<1)return;
  const W=img.videoWidth||img.naturalWidth||img.width,H=img.videoHeight||img.naturalHeight||img.height;
  const k=Math.max(w/W,h/H)*z;
  const sx=clamp((u*W-w/k/2)/(W-w/k||1))*(W-w/k),sy=clamp((v*H-h/k/2)/(H-h/k||1))*(H-h/k);
  c.drawImage(img,sx,sy,w/k,h/k,x,y,w,h);
}
function veil(c,y,height,col){
  const g=c.createLinearGradient(0,y,0,y+height);
  g.addColorStop(0,col+'00');g.addColorStop(1,col+'ef');box(c,0,y,1080,height,g);
}
function star(c,x,y,r,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);box(c,-r,-r,r*2,r*2,gold,r*.6);
  c.scale(r*.05,r*.05);c.beginPath();c.moveTo(0,-15);
  for(let i=0;i<4;i++){c.bezierCurveTo(0,-6,6,0,15,0);c.rotate(PI/2);}
  c.fillStyle=dark;c.fill();dot(c,0,0,2.4,gold);c.restore();
}
function tag(c,x,y,s,bg=dark,col=cream){
  c.font='700 31px Story';c.letterSpacing='1px';
  const w=c.measureText(s).width+100;
  box(c,x,y,w,70,bg,35);dot(c,x+37,y+35,10,bg===dark?gold:red);
  text(c,s,x+64,y+37,31,col,700,'left',1/31);
}
function trims(c,x,y,w,h,col,l=36) {
  for(let i of [-1,1])for(let j of [-1,1]){
    const a=x+w*(1+i)/2,b=y+h*(1+j)/2;
    stroke(c,a,b,a-i*l,b,col,4);stroke(c,a,b,a,b-j*l,col,4);
  }
}
function first(c,t,img){
  box(c,0,0,1080,1920,cream);
  const pull=ease(t,1.7,2.99);
  const h=1920-ease(t,2.64,2.99)*1250;
  photo(c,img,0,0,1080,h,.338-.019*pull,.42,1.06-.06*pull);
  if(t<2.99){
    veil(c,800,1120,dark);
    const a=ease(t,0,.57);
    text(c,'Dinner',62,1168+(1-a)*250,209,white,620);
    text(c,'for six.',62,1350+(1-a)*300,209,white,620);
    tag(c,67,284,'STUDIO 01',cream,dark);
  }else{
    const u=ease(t,2.99,3.47);
    photo(c,img,0,680,1080,550*u,.46,.87,2.65);
    photo(c,img,0,1240,1080,680*ease(t,3.24,3.77),.86,.59,1.12);
    box(c,0,829,1080,250,cream);
    for(let i=0;i<6;i++)dot(c,102+i*122,952,48*pop(t,2.99+Math.floor(i/2)*.46),red);
    text(c,'6 places',1009,954,55,dark,610,'right');
    tag(c,67,284,'STUDIO 01',cream,dark);
  }
}
function brief(c,t,img){
  const k=ease(t,5.74,8.38);
  photo(c,img,0,0,1080,1920,.31+.31*k,.44,1+.1*k);
  veil(c,760,1160,dark);
  tag(c,67,284,'STUDIO 02',cream,dark);
  if(t<8.38){
    const p=pop(t,5.74);
    text(c,'Two more',64,1224+380*(1-p),175,white);
    text(c,'guests.',64,1385+450*(1-p),175,white);
  }else{
    const p=pop(t,8.38);
    c.save();c.translate(540,1288+(1-p)*900);c.rotate(-.052);
    box(c,-454,-218,908,436,gold,40);
    star(c,-369,-130,50);text(c,'Daymark',-314,-128,46,dark,720);
    text(c,'Can we fit eight?',-385,-5,102,dark,640);
    const s=ease(t,9.05,9.63);
    c.save();c.globalAlpha=s;text(c,'Eli + Flo',-381,118,62,dark,550);c.restore();
    for(let i=0;i<2;i++)dot(c,260+i*74,113,38*pop(t,9.05+.34*i),i?dark:red);
    c.restore();
  }
}
function grid(c,x,y,w,h,cell,col){
  for(let n=x;n<=x+w;n+=cell)stroke(c,n,y,n,y+h,col,1.4);
  for(let m=y;m<=y+h;m+=cell)stroke(c,x,m,x+w,m,col,1.4);
}
function arrow(c,x,y,col,name,side=1){
  c.save();c.translate(x,y);c.scale(side,1);
  c.beginPath();c.moveTo(0,0);c.lineTo(63,33);c.lineTo(31,43);c.lineTo(19,69);c.closePath();
  c.lineWidth=6;c.strokeStyle=white;c.stroke();c.fillStyle=dark;c.fill();
  c.scale(side,1);box(c,side*119-78,58,156,66,col,33);text(c,name,side*119,94,38,dark,700,'center');
  c.restore();
}
// Table is drawn along the local x axis. Chairs, tableware and the floor plan
// share physical coordinates, so nothing skates while the drawing is turned.
const chairs=[[-230,-207,0],[0,-207,0],[230,-207,0],[230,207,PI],[0,207,PI],[-230,207,PI],[-443,0,-PI/2],[443,0,PI/2]];
function layout(c,t,x,y,s,angle,extra,collision,finish) {
  c.save();c.translate(x,y);c.scale(s,s);c.rotate(angle);
  const intro=ease(t,10.73,11.03);
  c.save();c.scale(intro,intro);
  box(c,-341,-118,690,254,'#1b171635',30);
  box(c,-346,-127,692,254,dark,30);box(c,-340,-121,680,242,'#d59c68',25);
  for(let j=0;j<18;j++){
    c.beginPath();
    for(let n=-319;n<321;n+=8)c.lineTo(n,-108+12.6*j+3*sin(.027*n+.7*j)+2*cos(n*.056+j*4));
    c.strokeStyle=j%3?'#a66b42a8':'#f3c990';c.lineWidth=1.5;c.stroke();
  }
  c.restore();
  for(let i=0;i<8;i++){
    const [x0,y0,a]=chairs[i],late=i>=6;
    const appear=late?extra:pop(t,10.93+i*.13);
    if(appear<=0)continue;
    c.save();c.translate(x0,y0);c.rotate(a);c.scale(appear,appear);
    const wood=late?(collision?red:gold):green;
    box(c,-67,-62,134,122,dark,28);box(c,-61,-56,122,110,wood,23);
    box(c,-67,-74,134,34,dark,15);box(c,-61,-68,122,22,wood,12);
    c.save();c.rotate(-a-angle);
    text(c,'MIASNTEF'[i],0,4,43,late&&collision?white:dark,660,'center');
    c.restore();c.restore();
    const plate=pop(t,30.44+i*5/12);
    if(plate&&finish){
      c.save();c.translate(x0*.64,y0*.35);c.rotate(a);c.scale(plate,plate);
      dot(c,3,4,41,'#4c362578');dot(c,0,0,41,white);dot(c,0,0,32,'#dcd5bd');dot(c,0,0,29,cream);
      stroke(c,-56,-20,-56,24,dark,4);stroke(c,56,-22,56,23,dark,4);dot(c,56,-22,6,dark);
      c.restore();
    }
  }
  if(finish){
    for(let j=0;j<9;j++){
      const k=pop(t,37.12+j*.19);if(!k)continue;
      const xx=-190+j*48,yy=6*sin(j*2);
      dot(c,xx,yy,k*14,dark);for(let n=0;n<5;n++)dot(c,xx+k*9*cos(n*TAU/5),yy+k*9*sin(n*TAU/5),k*8,j%2?gold:red);
      dot(c,xx,yy,k*4,white);
    }
  }
  c.restore();
}
function sheet(c,t) {
  box(c,0,0,1080,1920,cream);grid(c,0,0,1080,1920,45,'#0a392019');
  const tighten=ease(t,16.37,17.42),release=ease(t,19.71,20.75);
  const x=540,y=984;
  star(c,114,318,49);text(c,'Daymark',185,321,50,dark,750);text(c,'Supper club',1008,321,47,dark,580,'right');
  lineRule(c);
  const issue=t>=16.37&&t<19.71;
  const col=issue?red:dark;
  text(c,t<16.37?'6 seats':issue?'Too tight.':'What if we turn it?',66,521,t<19.71?138:107,col,640);
  rectPlan(c,x,y,816,596,col);
  layout(c,t,x,y,.95,0,t<16.37?0:1-release,true,false);
  if(issue){
    for(let side of [-1,1]){
      const px=x+408*side;
      for(let j of [-1,1]){
        const top=y+(j<0?-282:78);
        box(c,px-4,top,8,204,red);box(c,px-25,top,50,204,'#ef32172a');
      }
    }
    arrow(c,870-44*tighten,1085+tighten*28,gold,'Ari',-1);
    box(c,270,1381,540,106,red,53);text(c,'Over the line',540,1436,54,cream,650,'center');
  }else if(t>=19.71){
    const u=ease(t,19.71,22.42),a=-PI*.5+u*PI*.5;
    c.strokeStyle=red;c.lineWidth=9;c.beginPath();c.arc(x,y,358,-PI/2,a);c.stroke();
    arrow(c,x+358*cos(a),y+358*sin(a),green,'Sol',-1);
  }else tag(c,70,1380,'FLOOR PLAN');
}
function lineRule(c){stroke(c,68,402,1012,402,dark,3);}
function rectPlan(c,x,y,w,h,col) {
  c.strokeStyle=col;c.lineWidth=4;c.strokeRect(x-w/2,y-h/2,w,h);
  trims(c,x-w/2-9,y-h/2-9,w+18,h+18,col,54);
}
function divided(c,t,img) {
  box(c,0,0,1080,1920,cream);
  photo(c,img,0,0,1080,810,.337,.44,1.05+.16*ease(t,12.38,16.37));
  tag(c,65,284,'STUDIO 01',cream,dark);
  grid(c,0,814,1080,1106,45,'#0a392019');text(c,'Try the ends.',65,933,126,dark,620);
  rectPlan(c,540,1305,717,472,dark);
  const k=ease(t,13.46,15.11);
  layout(c,t,540,1305,.83,0,k,false,false);
  arrow(c,540+k*365,1288+126*sin(k*PI),gold,'Ari',-1);
}
function pencil(c,t,img) {
  const k=ease(t,22.42,26.39);
  photo(c,img,0,0,1080,1920,.35+.53*k,.47+.36*k,1.02+.63*k);
  veil(c,594,1326,dark);tag(c,65,284,'STUDIO 01',cream,dark);
  const u=ease(t,23.1,26.9),angle=-PI/2+u*PI/2;
  c.beginPath();c.arc(257,1323,533,-PI/2,angle);c.lineWidth=12;c.strokeStyle=gold;c.stroke();
  for(let i=0;i<=36;i++){
    const a=-PI/2+PI*i/72,r=i%6?553:582;
    stroke(c,257+533*cos(a),1323+533*sin(a),257+r*cos(a),1323+r*sin(a),i/36<=u?gold:white,4);
  }
  dot(c,257+533*cos(angle),1323+533*sin(angle),22,gold);
  text(c,Math.round(90*u)+'°',187,1208,206,white,580);
}
function drafting(c,t){
  const inMotion=t<30.44, complete=t>=37.11, k=ease(t,27.1,30.44);
  const stepped=Array.from({length:4},(_,j)=>ease(t,27.1+j*5/6,27.87+j*5/6)).reduce((a,b)=>a+b,0)*.25;
  const theta=PI*.5*stepped;
  const light=inMotion?cream:dark;
  box(c,0,0,1080,1920,inMotion?red:complete?cream:green);
  c.save();c.translate(540,960);c.rotate((1-k)*PI/2);grid(c,-1190,-1190,2380,2380,55,inMotion?'#fff7d733':'#14281022');c.restore();
  const scale=1.07+.07*sin(PI*k);
  const extra=pop(t,30.44);
  rectPlan(c,540,986,786,1184,light);
  for(let j=0;j<31;j++){
    const h=418+j*37.8,l=j%5?17:41;
    stroke(c,129,h,129-l,h,light,3);stroke(c,951,h,951+l,h,light,3);
  }
  if(inMotion){
    text(c,Math.round(stepped*90)+'°',540,299,115,white,680,'center');
    c.save();c.translate(540,986);c.rotate(theta);
    for(let side of [-1,1]){
      c.beginPath();c.arc(0,0,389,(side===1?0:PI)-.61,side===1?0:PI);c.strokeStyle=gold;c.lineWidth=8;c.stroke();
      dot(c,side*389,0,16,gold);
    }
    c.restore();
  }else{
    text(c,'Supper club',150,303,79,dark,640);
    box(c,667,249,267,106,dark,55);
    text(c,'8 seats',800,305,53,gold,610,'center');
  }
  layout(c,t,540,986,scale,theta,extra,false,true);
  if(complete){
    for(let i=0;i<8;i++){
      const [x,y]=chairs[i],k=pop(t,37.11+i*5/12);
      if(!k)continue;
      c.save();c.translate(540-y*scale,986+x*scale);c.scale(k,k);
      dot(c,0,0,48,dark);stroke(c,-19,-1,-5,14,gold,8);stroke(c,-5,14,20,-16,gold,8);
      c.restore();
    }
  }
}
function review(c,t,img){
  box(c,0,0,1080,1920,green);grid(c,0,0,1080,1920,40,'#0d370c22');
  const k=ease(t,33.77,34.76),v=ease(t,34.9,37.11);
  layout(c,t,540,972,1.55,PI/2,1,false,true);
  const top=927-k*470;
  photo(c,img,0,top,1080,2*(960-top),.35+.26*v,.49,1.02+.2*v);
  trims(c,24,top+24,1032,2*(960-top)-48,cream,43);
  tag(c,70,290,'STUDIO 02');
  c.save();c.translate(540,1288+530*(1-pop(t,35.23)));c.rotate(-.07);
  box(c,-359,-89,718,178,gold,89);text(c,'Looks good.',0,3,104,dark,690,'center');c.restore();
}
function held(c,t,img) {
  const k=ease(t,40.44,43.77);
  photo(c,img,0,0,1080,1920,.38+.23*k,.49,1.36-.33*k);
  veil(c,688,1232,dark);
  const appear=ease(t,40.44,41.3);
  text(c,'Room',62,1186+210*(1-appear),226,white,600);
  text(c,'for two.',62,1379+200*(1-appear),226,white,600);
}
function outro(c,t) {
  const k=ease(t,45.24,46.49),roll=ease(t,43.77,46.49);
  box(c,0,0,1080,1920,dark);
  c.save();c.globalAlpha=.3*(1-k);grid(c,0,0,1080,1920,60,'#d7e19155');c.restore();
  trims(c,62,262,956,1306,cream,53*(1-ease(t,48.77,49.7)));
  const cy=1027-300*k;
  if(k<1) {
    c.save();c.globalAlpha=1-k;
    text(c,'Dinner for eight.',540,406,106,cream,660,'center');
    c.translate(540,cy);c.rotate(.14*(1-k));c.scale(1-k,1-k);
    box(c,-342,-480,684,960,cream,62);
    layout(c,t,0,0,.86,PI/2,1,false,true);
    c.restore();
    for(let i=0;i<8;i++){
      const a=TAU*i/8+roll*PI;
      dot(c,540+cos(a)*(1-k)*457,cy+sin(a)*(1-k)*514,26*(1-k),i%2?green:gold);
    }
  }
  const p=pop(t,45.77);
  if(p>0)star(c,540,cy,116*p,PI*(1-k));
  const name=ease(t,46.15,46.84),byline=ease(t,46.71,47.64);
  c.save();c.globalAlpha=name;text(c,'Daymark',540,1002+74*(1-name),213,cream,690,'center',-.06);
  c.globalAlpha=byline;text(c,'One place to work together.',540,1188+39*(1-byline),56,cream,500,'center');c.restore();
}
export function draw(c,t,frame){
  c.save();c.lineJoin='round';c.lineCap='round';c.imageSmoothingEnabled=true;
  if(t<5.74)first(c,t,frame);
  else if(t<10.73)brief(c,t,frame);
  else if(t<12.38)sheet(c,t);
  else if(t<16.37)divided(c,t,frame);
  else if(t<22.42)sheet(c,t);
  else if(t<27.1)pencil(c,t,frame);
  else if(t<33.77)drafting(c,t);
  else if(t<37.11)review(c,t,frame);
  else if(t<40.44)drafting(c,t);
  else if(t<43.77)held(c,t,frame);
  else outro(c,t);
  c.restore();
}
