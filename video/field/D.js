// A tabletop instant camera model assembled on a four-branch design board.
// Every part can also be drawn at proof size on a branch, or by itself under the macro lens.
export const title = 'In an instant';
export const premise = 'An industrial design study in four hands. A team draws a pocket camera in Daymark. When the drawings become a working object, the first print develops in front of us.';
export const shots = [
  [0, 2.42, 'A question', 'Open on an empty dot grid. A caret writes the brief in the centre of a blue selection. As the last letter lands, a connector grows out of each side.', 'An instant camera'],
  [2.42, 5.74, 'Four hands', 'Ease out to the whole design map. Rounded cards land at the ends of four editable curves. Each designer claims a branch. Hold the composition through the rest.', 'Body / Finish / Lens / Wordmark'],
  [5.74, 9.05, 'Find the radius', 'Travel up the first wire. The body begins as a sharp rectangle. A cursor pulls out two Bézier tangents. The shell rounds under its hand and the front elevation gains a measured edge.', '01   Body'],
  [9.05, 12.38, 'Swatch test', 'Follow a blue cursor to the sample strip. It lifts a tangerine colour chip. Dimpled rubber rolls over the lower half of the shell and catches a strip of light.', '02   Finish'],
  [12.38, 17.42, 'Concentric', 'Pan diagonally to an optical drawing. Duplicate the grooves, rotate the focusing collar and drop a curved glass element through a crop mask. A highlight rolls across it.', '03   Lens'],
  [17.42, 20.75, 'A name', 'Track down to the last board. A typesetter builds the name, then drags a small registration glyph above it. A matching serial number slips into place.', '04   Wordmark / LOOP 01'],
  [20.75, 22.42, 'Return', 'Dolly back until all four completed boards and their coloured wires fit in the shot. Fold the brief into a white work surface.', 'Daymark / Design board'],
  [22.42, 27.1, 'Exploded view', 'The branch drawings slide toward the centre on the smaller musical accents. Separate the lens from the body along the optical axis, then compress the gap on the last quiet beat.', 'Loop 01 / Assembly'],
  [27.1, 30.44, 'From paper to light', 'Cut to the assembled object in a pool of apricot light. A counter-rotation reveals the thickness of the metal case. Its strap swings behind it.', 'LOOP 01'],
  [30.44, 33.15, 'Glass', 'Push straight into the objective. Focus rings counter-rotate. Colour streaks slide over the curved coating while the aperture opens.', '38 mm'],
  [33.15, 36.27, 'Rubber and steel', 'Cross the edge of the lens in a low dolly. Rake light across raised rubber dots and the fluted top dial. The red indicator wakes.', 'LOOP 01'],
  [36.27, 40.44, 'The first shutter', 'Return to the whole body and settle it square to camera. The shutter travels down a few millimetres. A burst of light reveals the leading edge of a real paper print.', ''],
  [40.44, 43.77, 'Wait', 'In the musical break, stay still. Hold on the milky emulsion as the print finishes travelling out of the dark slot. Colour begins at the edge.', ''],
  [43.77, 47.11, 'Develop', 'A jewel-blue sea, cliffs and a tangerine sun resolve in the print. The camera recedes. Lift the photograph toward us and let it straighten in the hand.', 'LOOP  /  001'],
  [47.11, 50, 'Signed', 'The orange sun grows through the paper border and fills the frame. Set the Daymark symbol in the centre of the new field. Leave a clean final hold.', 'Daymark'],
];
const { sin, cos, PI, abs, max, min } = Math;
const tau=2*PI, ink='#202329', blue='#2258fb', yellow='#ffe28d', white='#fff', red='#ff541d';
const strokes=[blue,'#d63975','#067c60','#7430d8'];
const backgrounds=['#bcdcff','#ffbdcf','#ace9d1','#dcc8ff'];
const names=['Sam','Ola','Kai','Ari'];
const labels=['Body','Finish','Lens','Wordmark'];
const centres=[[-224,-317],[-224,317],[224,-317],[224,317]];
const clip=x=>max(0,min(x,1));
const lerp=(a,b,k)=>a+(b-a)*k;
const e=(v,a,b)=>{const k=clip((v-a)/(b-a));return k*k*(3-2*k);};
const beat=t=>Math.exp(-7*((t-27.10)*2.4%1));
const grow=(t,a)=>{const v=max(0,t-a);return 1-Math.exp(-9*v)*cos(12*v);};
const rim=['#393337','#ece7db','#a7a098','#fdfdf9','#888484','#c8c5b9','#5a4b43'];
const glass=['#18262d','#211438','#050916','#080d19','#243653','#49767a','#0c0b12'];

// A matte, raised-dot grip. Batch all the dimples in one reusable path.
let texture;
function stipple() {
  if(texture)return texture;
  texture=new Path2D();
  for(let j=0;j<32;j++)for(let i=0;i<77;i++){
    const x=i*10+j%2*5,y=j*9;texture.moveTo(x+2.9,y);texture.arc(x,y,2.9,0,tau);
  }
  return texture;
}
export function draw(c,t) {
  c.save(); c.translate(540,960); c.lineCap='round'; c.lineJoin='round';
  const path=(d,col,w=0)=>{
    const p=typeof d==='string'?new Path2D(d):d;
    if(w){c.lineWidth=w;c.strokeStyle=col;c.stroke(p);}else{c.fillStyle=col;c.fill(p);}
  };
  const at=(x,y,a,s,fn)=>{
    if(s<=.001)return; c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);fn();c.restore();
  };
  const fade=(k,fn)=>{if(k<=0)return;c.save();c.globalAlpha*=min(1,k);fn();c.restore();};
  const box=(x,y,w,h,col,r=0)=>{
    c.fillStyle=col;if(!r)c.fillRect(x,y,w,h);else{c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
  };
  const mask=(x,y,w,h,r,fn)=>{
    c.save();c.beginPath();c.roundRect(x,y,w,h,r);c.clip();fn();c.restore();
  };
  const ball=(x,y,r,col)=>{if(r<=0)return;c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill();};
  const oval=(x,y,w,h,col,turn=0)=>{c.beginPath();c.ellipse(x,y,w,h,turn,0,tau);c.fillStyle=col;c.fill();};
  const rule=(x,y,u,v,col,w=1)=>{c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=w;c.stroke();};
  const txt=(s,x,y,n,col=ink,weight=600,wide=900,align='center')=>{
    c.font=weight+' '+n+'px Story, sans-serif';c.letterSpacing=(-.04*n)+'px';
    c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.fillText(s,x,y,wide);
  };
  const stops=(g,cols)=>{cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));return g;};
  const grad=(x,y,a,b,cols)=>stops(c.createLinearGradient(x,y,a,b),cols);
  const glow=(x,y,r,cols)=>stops(c.createRadialGradient(x,y,0,x,y,r),cols);
  const star=(x,y,n,col,hole)=>at(x,y,0,n/30,()=>{
    path('M0 -15C0 -6 6 0 15 0C6 0 0 6 0 15C0 6 -6 0 -15 0C-6 0 0 -6 0 -15Z',col);
    ball(0,0,2.4,hole);
  });
  const mouse=(x,y,i,s=1)=>at(x,y,-.14,s,()=>{
    const p='M0 0L16 45L25 26L45 18Z';
    path(p,white,5);path(p,strokes[i]);
    box(27,32,78,40,strokes[i],24);txt(names[i],66,52,22,white,630);
  });
  const select=(x,y,w,h,col=blue)=>{
    c.strokeStyle=col;c.lineWidth=1.6;c.strokeRect(x,y,w,h);
    for(const i of [x,x+w]) for(const j of [y,y+h]){
      box(i-5,j-5,10,10,col);box(i-3,j-3,6,6,white);
    }
  };
  const wordmark=(col=ink)=>{
    txt('LOOP',-14,0,59,col,890,160);
    txt('01',82,-11,25,col,730);
    star(-110,-1,28,col,white);
  };

  // Silver tool steel, overlapping flutes, black compression seal and cap.
  function wheel(x,y,w,h,press){
    const k=press*8;
    box(x-w/2,y+k,w,h,grad(x-w/2,0,x+w/2,0,rim),6);
    for(let i=1;i<w/3;i++)rule(x-w/2+3*i,y+4+k,x-w/2+3*i,y+h-2+k,'#17111c77',1.5);
    oval(x,y+2+k,w/2,5,grad(x-w/2,0,x+w/2,0,rim));
    box(x-w/2+2,y+h-4+k,w-4,6,'#231e20',2);
  }
  function shell(round,finish,stamp,yaw,press) {
    const R=lerp(5,73,round);
    for(const i of [-1,1]){
      box(i*340-15,-188,30,50,'#3b3530',9);
      box(i*361-19,-185,38,44,grad(0,-184,0,-141,rim),7);
    }
    wheel(-215,-273,119,40,0);
    wheel(225,-262,93,30,press);
    box(194,-275+11*press,62,19,grad(195,0,254,0,['#902311','#ff874c','#f43f0b','#881e14']),6);
    for(let i=17;i>0;i--){
      const col=i>15?'#4a4544':i===9?'#352f30':i>9?'#87786c':'#554943';
      box(-360-yaw*i*3,-230+i*.68,720,460,col,R);
    }
    box(-360,-230,720,460,grad(-325,-222,300,224,rim),R);
    box(-356,-226,712,452,grad(-265,-226,283,223,['#fffdf7','#dfdcd4','#f6f2ea','#b8b4ad']),R);
    mask(-354,-224,708,446,max(1,R-5),()=>{
      box(-360,-94,720,286,'#a49d93');
      box(-360,-92,720,281,grad(-340,-91,310,187,['#c1bfba','#c7c1b2','#89837c']));
      if(finish>0) mask(-360,-92,720*finish,281,1,()=>{
        box(-360,-92,720,281,grad(-330,48,360,48,['#a3370b','#ff641a','#ff8b39','#ff6011','#e74d0d','#992307']));
        at(-365,-94,0,1,()=>{path(stipple(),'#ffdea366');c.translate(0,1.9);path(stipple(),'#7b260772');});
        box(-360,-92,720,281,grad(0,-92,0,189,['#7c270357','#fdb07d00','#fdb07d00','#74291036']));
        rule(-358,-91,360,-91,'#fff6',2);
      });
      if(stamp) at(-198,-158,0,.83,()=>wordmark());
      box(-279,198,560,23,'#443a36',9);
      box(-270,201,542,15,'#100e0f',5);
      rule(-262,222,262,222,'#fff7',2);
      box(60,-198,117,75,'#655c57',17);
      box(63,-196,111,70,'#161617',15);
      box(72,-188,93,53,grad(74,-193,134,-125,['#7e939d','#2e2d3c','#0c1418','#284a58']),9);
      oval(95,-179,17,4,'#fff9',-.13);
      box(195,-192,112,63,'#948e85',7);
      box(199,-189,104,57,grad(0,-189,0,-132,['#eee7dc','#aea594','#fff7ef']),6);
      for(let x=205;x<302;x+=6)rule(x,-184,x,-135,'#fffd',2);
      ball(-270,-4,33,'#672107');ball(-270,-6,29,grad(-298,-6,-249,-6,rim));ball(-270,-6,20,ink);
      ball(-270,-6,9,t>35.6?'#a4ff83':'#721811');
      for(let i=0;i<3;i++)box(-294,90+i*13,51,7,'#651908',4);
      for(let i=0;i<4;i++)for(let j=0;j<4;j++)ball(253+i*12,85+j*12,4,'#6f1e08');
      box(-360,-226,720,452,grad(-318,-94,190,210,['#fff3','#fff0','#2d100514']));
    });
  }
  function lens(k,spin,iris,yaw){
    const shift=26*yaw, y=-9;
    ball(0,0,177,'#4c1308');
    ball(1,1,172,grad(-120,-140,130,170,rim));
    for(let i=0;i<6;i++)ball(shift*i/6,y*i/6,164-i*.55,i%2?'#2d2929':'#19191b');
    at(shift,y,spin,1,()=>{
      ball(0,0,159,grad(-145,0,149,0,['#14141a','#555252','#191816','#33302f']));
      const grooves=new Path2D();
      for(let i=0;i<Math.floor(160*k);i++){
        const a=tau*i/160;grooves.moveTo(150*cos(a),150*sin(a));grooves.lineTo(158*cos(a),158*sin(a));
      }
      path(grooves,'#f7f2e184',1.85);
      ball(0,0,147,ink);
      for(let i=0;i<4;i++)ball(0,0,145-i*4,['#0b0b10','#292728','#0b0a0c','#232225'][i]);
      for(let i=0;i<8;i++)at(123*sin(i*PI/4),-123*cos(i*PI/4),i*PI/4,1,()=>{
        txt(['38 mm','•','LOOP','•','1 : 2.8','•','01','•'][i],0,0,16,paperTone,620,66);
      });
      ball(0,-143,3.8,red);
    });
    at(shift,y,0,e(k,.32,.91),()=>{
      ball(0,0,111,grad(-70,-91,100,60,rim));
      ball(0,0,107,glow(0,0,107,glass));
      for(let i=0;i<9;i++)at(0,0,tau*i/9+iris,1,()=>{
        const d=25+27*iris;
        path('M'+d+' 0L'+(d*.766)+' '+d*.643+'L-10 83L36 76Z',i%2?'#302e3e':'#242832');
      });
      ball(0,0,26+27*iris,'#030813');
      ball(0,0,102,glow(2,-7,103,['#3e0a6200','#4a36724a','#0f233c62','#170e2888']));
      oval(-31+25*iris,-56,61,21,grad(-50,-76,0,-22,['#b0fffaaf','#b3c8ff0d']),-.4);
      oval(47-17*iris,50,42,14,'#628bef66',-.61);
      ball(-24+29*iris,-46,6,'#fff9');ball(-19+29*iris,-30,3,'#e58ef1aa');
      oval(65,-26,5,17,'#ffb98790',-.18);
    });
  }
  const paperTone='#f8f5eb';
  function bodyBoard(u) {
    const r=e(u,.41,2.48),x=141-r*39,y=-79;
    box(-141,-79,282,158,grad(-141,-76,124,66,['#fdfefa','#c6c0b5','#ebe8df']),3+r*38);
    box(-140,-30,280,86,'#ababc1');
    const d=39*r;
    const contour='M-104 -79H'+x+'Q141 -79 141 '+(y+d)+'V35';
    path(contour,blue,1.8);
    for(const [a,b] of [[x,y],[141,y+d]]){
      rule(a,b,141,y,blue,1);
      box(a-4,b-4,8,8,blue);box(a-2,b-2,4,4,white);
    }
    ball(141,y,3,blue);
    if(t>=5.74&&t<9.05)mouse(x,y,0,.53);
    txt('R '+Math.round(r*38),0,99,18,blue,620);
  }
  function finishBoard(u){
    const k=e(u,.96,2.11);
    box(-139,-83,278,116,grad(-130,-18,130,-18,rim),20);
    if(k>0) mask(-139,-83,k*278,116,19,()=>{
      box(-139,-83,278,116,grad(-135,-28,138,-28,['#ec4e14','#ff9c54','#fa4c00']),21);
      at(-146,-93,0,.48,()=>{path(stipple(),'#ffbb75');c.translate(0,2);path(stipple(),'#87280788');});
    });
    [red,'#2764e9','#c1beac',ink].forEach((v,i)=>{
      const x=-99+i*66;
      ball(x,77,23,v);if(i===0&&u>.96){ball(x,77,18,white);ball(x,77,15,v);}
    });
    if(t>=9.05&&t<12.38)mouse(93-184*e(u,.14,.98),88-73*e(u,1.43,2.26),1,.77);
  }
  function lensBoard(u){
    const k=e(u,.35,3.3);
    select(-104,-99,208,208,strokes[2]);
    at(0,8,0,.57,()=>lens(k,k*1.6,k,0));
    if(t>=12.38&&t<17.42)mouse(112*cos(k*3.95-PI/2),112*sin(k*3.95-PI/2),2,.78);
  }
  function symbolBoard(u){
    const k=e(u,.32,1.78);
    select(-139,-39,278,78,strokes[3]);
    at(0,0,0,1.1,()=>{
      c.save();c.beginPath();c.rect(-142,-44,281*k,88);c.clip();wordmark();c.restore();
    });
    if(t>=17.42&&t<20.75)mouse(232*k-100,35,3,.60);
    if(u>2)txt('Optics    /    No. 001',0,88,17,ink,580);
  }
  function board(){
    box(-550,-970,1100,1940,'#eef0f4');
    const out=e(t,20.75,22.42),assembly=e(t,22.42,23.9);
    let x=0,y=0,z=1.88-.88*e(t,2.42,4.06);
    for(const [i,start] of [5.74,9.05,12.38,17.42].entries()){
      const k=e(t,start,start+.79);
      x=lerp(x,centres[i][0],k); y=lerp(y,centres[i][1],k);z=lerp(z,2.38,k);
    }
    x*=1-out;y*=1-out;z=lerp(z,1,out);
    const spacing=36*z;
    c.beginPath();
    for(let i=(-x*z)%spacing-15*spacing;i<550;i+=spacing)for(let j=(-y*z)%spacing-28*spacing;j<970;j+=spacing)c.rect(i,j,2.5,2.5);
    c.fillStyle='#25263128';c.fill();
    c.save(); c.beginPath(); c.rect(-540,-632,1080,1120); c.clip();
    at(-x*z,-y*z,0,z,()=>{
      fade(1-assembly,()=>{
        centres.forEach(([a,b],i)=>{
          const k=e(t,2.05+i*.27,3.03+i*.27);
          const end=b-Math.sign(b)*113;
          const p='M0 0C0 '+end*.62+' '+a+' '+end*.39+' '+a+' '+end;
          c.setLineDash([400*k,420]);path(p,strokes[i],3);c.setLineDash([]);
          at(a*(1-assembly),b*(1-assembly),0,grow(t,2.72+i*.37)*(1-.5*assembly),()=>{
            box(-191,-151,382,320,'#25254412',26);box(-191,-158,382,320,white,26);
            box(-186,-153,372,40,backgrounds[i],20);
            txt('0'+(i+1)+'    '+labels[i],-163,-132,23,ink,680,211,'left');
            txt(names[i],159,-132,18,ink,620,95,'right');
            at(0,9,0,1,()=>[bodyBoard,finishBoard,lensBoard,symbolBoard][i](t-[5.74,9.05,12.38,17.42][i]));
            if(t<5.74)mouse(40+15*sin(t+i),22+18*cos(t+i),i,.95);
          });
        });
        if(t>=5.74&&z>2.3)return;
        box(-210,-59,420,118,ink,27);
        const count=Math.floor(17*clip((t-.13)/1.84)),s='An instant camera'.slice(0,count);
        txt(s+(t<2.18?'|':''),0,2,42,white,650,375);
        if(t<2.42)select(-219,-68,438,136);
      });
    });
    c.restore();
    const active=[5.74,9.05,12.38,17.42].findLastIndex(s=>t>=s);

    box(-447,-757,894,97,white,52);
    star(-389,-708,48,ink,white); txt('Daymark',-348,-705,40,ink,690,205,'left');
    txt(t<22.42?'Design board':'Assembly',134,-706,34,ink,580,231);
    box(298,-741,127,65,ink,34);txt(Math.round(z*100)+'%',361,-706,30,white);
    if(t<22.42){
      box(-234,502,468,106,white,62);
      for(let i=0;i<4;i++){
        const x=-157+105*i;
        ball(x,555,40,active===i?strokes[i]:backgrounds[i]);
        txt(names[i][0],x,556,37,active===i?white:ink,690);
      }
    }else{
      const merge=e(t,26.21,27.1);
      fade(e(t,22.42,23.27),()=>{
        box(-452,-523,904,1006,white,24);
        txt('Loop 01',-383,-452,51,ink,740,425,'left');
        txt('Front elevation',376,-450,30,ink,550,285,'right');
        const h=107*(1-merge);
        at(0,-h,-.047*(1-merge),.97,()=>shell(1,e(t,23.81,24.35),t>24.18,0,0));
        at(38,281*(1-merge)+17,0,.88+.12*merge,()=>lens(e(t,24.61,25.89),2*merge,merge,0));
        if(t<26.72)select(-385,-h-260,770,536);
        mouse(357-73*merge,275-120*(1-merge),1,1-merge);
      });
    }
  }
  function print(k){
    box(-247,-193,505,572,'#4a261b33',6);
    box(-252,-200,504,564,paperTone,5);
    const cols=['#244cd6','#699aea','#ff9d68','#ffc590'];
    box(-222,-169,444,444,'#dbd4be');
    mask(-222,-169,444,444,0,()=>{
      fade(k,()=>{
        box(-222,-169,444,444,grad(0,-169,0,275,cols));
        ball(70,-5,75,'#ff6b25');
        box(-226,68,452,221,grad(0,68,0,275,['#566fcc','#193982','#142459']));
        for(let i=0;i<38;i++){
          const y=73+i*5.5, x=70+18*sin(i*8);
          rule(x-54*cos(i*4),y,x+39*sin(i*9),y,i%3?'#ff9f66':'#f8af5c',2);
        }
        path('M-222 26L-135 44L-126 78L-52 99L-33 127L-121 151L-222 156Z','#2a3685');
        path('M224 28L198 52L181 88L129 127L93 195L155 185L201 202L225 198Z','#422141');
        path('M-222 38L-167 77L-164 127L-83 181L-86 199L-8 215L-66 232L-216 264Z','#171a48');
        path('M-222 260L-33 244L111 214L222 168V290H-222Z','#e96b3c');
        for(let i=0;i<6;i++)at(-152+32*i,-75+19*sin(i*6.9),-.28+i*.08,.7+i*.09,()=>{
          path('M-9 -2Q-4 -2 0 2Q4 -2 9 -2','#10162a',1.5);
        });
        // Tiny lighthouse and its beam.
        path('M-110 85L-106 32H-94L-90 89Z',paperTone);
        box(-107,24,14,14,ink);
        box(-104,26,8,6,yellow);
        path('M-112 24L-99 14L-89 24Z',ink);
        path('M-94 28L89 7V44Z','#fff9b84d');
      });
      box(-222,-169,444,444,grad(0,-170,0,289,['#fff4','#fff0','#00f1']));
    });
    txt('LOOP   /   001',-215,318,21,ink,700,228,'left');star(197,316,34,ink,paperTone);
  }
  function studio(){
    const u=t-27.10;
    const push=e(t,29.77,30.94),pan=e(t,32.85,34.33),back=e(t,35.5,36.83);
    const inspect=push*(1-back), click=e(t,36.55,37.08)-e(t,37.11,37.48);
    const tilt=(.78*cos(1.25*u)-.17)*(1-back);
    const zoom=1.18+inspect*(1.54+.58*pan)+.016*beat(t)*(1-back);
    const up=e(t,37.15,40.41), release=e(t,43.77,45.96), flat=e(t,45.13,46.8);
    const floor=520+abs(tilt)*54+release*680;
    box(-560,-970,1120,1940,grad(-390,-910,206,823,['#9188a4','#ded5df','#ffc5a0','#eb8566']));
    box(-560,-970,1120,1940,glow(268+200*cos(u),-180,1080,['#ffe8c2ba','#ffd1ac00']));
    // Four soft bands of reflected window light.
    at(-710+71*sin(u*.33),-40,-.42,1,()=>{
      for(let i=-1;i<=4;i++)box(-1570,i*356,3500,266,grad(0,i*356,0,i*356+266,['#fffded00','#fffded60','#fffded00']));
    });
    at(0,floor,-.07,1.1,()=>{
      c.scale(1,.21);ball(0,0,499,glow(0,0,499,['#400e2070','#3c0a0f36','#120a2900']));
    });
    const angle=-.105*cos(.8*u)*(1-back);
    const focusX=lerp(-35,207,pan),focusY=lerp(-15,175,pan);
    const y=focusY*inspect*zoom - (1-back)*26*sin(3*u)-305*up-1180*release;
    at(focusX*inspect*zoom,y,angle,zoom,()=>{
      c.transform(1-abs(tilt)*.136,-tilt*.065,tilt*.035,.98,0,0);
      const stretch=125*sin(1.6*u)*(1-back);
      const strap='M-350 -160 C-530 -392 '+(-260+stretch)+' -522 77 -424 S445 -332 353 -158';
      path(strap,'#111429',35);path(strap,'#1c43ac',28);
      c.setLineDash([2,4]);path(strap,'#779dec',17);c.setLineDash([]);
      shell(1,1,true,tilt,click);
      at(36,24,0,1,()=>{
        ball(-10*tilt,20,209,glow(0,0,211,['#160822bb','#20082588','#22092700']));
        lens(1,.4+.71*sin(u*2.41),(.45+.41*sin(3.16*u))*(1-click),tilt);
      });
    });
    const flash=e(t,37.04,37.11)-e(t,37.11,37.57);
    fade(flash,()=>box(-550,-970,1100,1940,white));
    if(t>37.11) {
      // The dark lip masks the unexposed portion of the print as the rollers feed it out.
      const feed=.65*e(t,37.11,40.44)+.35*e(t,40.44,43.51);
      const lip=y+zoom*206;
      const scale=1.09+release*.46;
      const centre=lerp(lip+scale*(-364+565*feed),-55,release);
      mask(-540,lip,1080,2450,0,()=>at(15*sin(u)*release,centre,-.17*release+.21*flat,scale,()=>print(e(t,42.51,44.22))));
    }
  }
  if(t<27.1)board();
  else if(t<47.57)studio();
  if(t>=47.11){
    const r=e(t,47.11,47.57);
    ball(124*(1-r),-64*(1-r),117+1090*r,'#ff6b25');
    at(0,-106,0,grow(t,47.48),()=>{box(-102,-102,204,204,'#ffed84',58);star(0,0,145,ink,'#ffed84');});
    at(0,123,0,grow(t,47.84),()=>txt('Daymark',0,0,188,ink,720,852));
  }
  c.restore();
}
