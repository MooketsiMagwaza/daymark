// A project becomes a race bib. Screen coordinates are 1080 by 1920, time in seconds.
export const title = 'Night Run';
export const premise = 'A race poster escapes its project folder. Three teammates chase it through the city, each doing one job on the move. At the finish line there is one place left to click.';
export const shots = [
  [0, 4.06, 'The brief', 'Open tight on the number pinned to a project. Pull back to reveal a stack of race bibs. The project name stays fixed as a lone pointer sneaks up to claim it.', 'Daymark • Project 08 / Night Run'],
  [4.06, 5.74, 'False start', 'At the touch the top bib shivers, recoils, then shoots off right. Leave the pointer over an empty registration mark through the rest.', 'Where did it go?'],
  [5.74, 9.05, 'The field', 'Cut to three lanes. Jun, Mia and Alex take their marks one after the other. Bank the camera as the bib flashes across them.', 'On your marks.'],
  [9.05, 12.38, 'Pursuit', 'Track sideways beside the runaway bib. Little pointers stream into its slipstream. Drop behind and let the paper fill the lens.', 'Catch it.'],
  [12.38, 17.42, 'The route', 'Match the paper to a street plan. Jun runs a highlighter along the city loop, clicking the last bend into the start pin. Set the course distance as it closes.', 'Jun / Map the route / 5 KM'],
  [17.42, 22.42, 'The type', 'Cut to the poster work surface. Mia pulls the type across the page by its handles. Lay a comet over the route and register the print marks.', 'Mia / Set the type / NIGHT RUN'],
  [22.42, 27.10, 'Set', 'Slide into the project list. Alex checks the route and artwork, leaving a last open circle. Push in until the circle becomes a tunnel mouth.', 'Alex / Ready? / Route / Poster / Publish'],
  [27.10, 30.44, 'The gun', 'On the bass entrance, race out over a road at night. Dozens of arrows pass the lens in perspective. The paper stays just out of reach.', '08'],
  [30.44, 34.19, 'The bend', 'Crane directly overhead. The lanes turn into an orbital track. The swarm snakes around it, stragglers taking a tighter line.', 'NIGHT RUN / 5 KM'],
  [34.19, 37.94, 'The straight', 'Drop parallel to the track. Change lane and background on the pulse, then let the pointers swallow the gap to the paper.', 'GO'],
  [37.94, 40.44, 'Photo finish', 'Roll the track upright. A chequered line rushes down towards the bib. The pack closes in behind it.', 'Finish'],
  [40.44, 43.77, 'One last thing', 'Kill the movement. The crowd waits outside a single button. One pointer peels away, hesitates, then presses as the sound returns.', 'Publish poster'],
  [43.77, 47.11, 'On the street', 'The button opens into a wall of finished race posters. The centre print holds while the outside columns slip in opposite directions. The crowd scatters.', 'Night Run / 5 KM / Saturday 19:00'],
  [47.11, 50, 'Home', 'The paper folds down to a tile. Draw out the four-point mark and settle the name in the quiet after the last hit.', 'Daymark / Run it together.'],
];

const sky = '#3645ed', ink = '#11111a', paper = '#fff9e9', acid = '#e2ff40', fire = '#ff5332', pink = '#ff98d5';
const colors = [acid, pink, fire, paper, '#6ee6fc'], crew = ['Jun', 'Mia', 'Alex'];
const tau = 2*Math.PI;
const {sin,cos,PI} = Math;
const clip = x => Math.max(0,Math.min(1,x));
const ramp = (t,a,b) => clip((t-a)/(b-a));
const ease = (t,a,b) => { const x=ramp(t,a,b); return x*x*(3-2*x); };
const pop = (t,a) => {const x=Math.max(0,t-a);return 1-Math.exp(-9*x)*cos(13*x);};
const hash = i => {const x=sin(i*153.137+11)*517.131;return x-Math.floor(x);};
const phase = x => x-Math.floor(x);
const makeStar = () => new Path2D('M0 -15C0 -6 6 0 15 0C6 0 0 6 0 15C0 6 -6 0 -15 0C-6 0 0 -6 0 -15Z');
const makePointer = () => new Path2D('M0 0L-1 .48L-.81 .07L-1 -.48Z');
const loop = [[-255,-156],[-68,-328],[174,-328],[174,-181],[263,-181],[263,144],[22,370],[-83,370],[-83,172],[-255,172],[-255,-156]];
const pulse = t => Math.exp(-6*phase((t-27.10)*2.4));
export function draw(c,t) {
  const star=makeStar(), pointer=makePointer();
  c.save();
  c.translate(540,960);
  c.lineCap='round'; c.lineJoin='round';
  function at(x,y,angle,z,doIt){
    if(z<=.0001)return;
    c.save();c.translate(x,y);c.rotate(angle);c.scale(z,z);doIt();c.restore();
  }
  function rect(x,y,w,h,col,r=0){
    c.fillStyle=col;
    if(!r)c.fillRect(x,y,w,h);
    else {c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
  }
  function circ(x,y,r,col){
    c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function line(x,y,u,v,col,w){
    c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  function type(s,x,y,size,col,width=980,weight=790,align='center'){
    c.font=weight+' '+size+'px Story, sans-serif';
    c.letterSpacing=(-.045*size)+'px'; c.fillStyle=col; c.textAlign=align;c.textBaseline='middle';
    c.fillText(s,x,y,width);
  }
  function sport(s,x,y,size,col,width){
    at(x,y,0,1,()=>{c.transform(1,0,-.14,1,0,0);type(s,0,0,size,col,width,900);});
  }
  function mark(x,y,z,col,hole){
    at(x,y,0,z,()=>{c.fillStyle=col;c.fill(star);circ(0,0,2.4,hole);});
  }
  function arrow(x,y,a,size,col,name){
    at(x,y,a,size,()=>{
      c.fillStyle=col;c.lineWidth=.064;c.strokeStyle=ink;c.stroke(pointer);c.fill(pointer);
    });
    if(name){
      rect(x-38,y+43,130,65,col,35);
      type(name,x+27,y+77,36,ink,96,710);
    }
  }
  function badge(s,x,y,bg,fg,w=300){
    rect(x-w/2,y-34,w,68,bg,40);type(s,x,y,34,fg,w-36,710);
  }
  function frame(col,number,txt){
    mark(-450,-680,1.7,col,ink);
    type('Daymark',-406,-680,40,col,225,710,'left');
    type('08    /    '+number,452,-680,33,col,300,620,'right');
    line(-464,-625,464,-625,col,2);
    type(txt,-457,565,35,col,820,630,'left');
    for(let i=0;i<6;i++) rect(353+i*18,550,8,28,col);
  }
  function ground(col){rect(-550,-970,1100,1940,col);}
  function checker(y,size,bg,fg){
    for(let i=-19;i<20;i++) for(let j=0;j<3;j++)rect(i*size,y+j*size,size+.4,size+.4,(i+j)%2?fg:bg);
  }
  function bib(x,y,r,z,col=acid){
    at(x,y,r,z,()=>{
      rect(-322,-218,654,464,'#08051850',25);
      rect(-330,-232,660,464,col,25);
      for(const u of [-1,1]) for(const v of [-1,1]){
        circ(295*u,197*v,12,'#0003');circ(295*u,197*v,7,ink);
      }
      type('NIGHT RUN      /      CITY 5K',0,-172,40,ink,510,790);
      line(-274,-132,274,-132,ink,4);
      sport('08',-8,11,351,ink,476);
      for(let i=0;i<100;i++)rect(-248+i*5,160,1+hash(i)*3,29,ink);
    });
  }
  function comet(x,y,z,angle){
    at(x,y,angle,z,()=>{
      for(let i=0;i<12;i++){
        const dy=(i-5.5)*21;
        line(-370+Math.abs(dy)*1.8,dy,80,dy,fire,15);
      }
      circ(113,0,176,fire);
      for(let i=0;i<6;i++){
        const k=1-i/7;
        at(113+i*10,0,.12,k,()=>{c.strokeStyle=acid;c.lineWidth=6/k;c.beginPath();c.ellipse(0,0,143,151,0,0,tau);c.stroke();});
      }
      mark(148,-25,4.4,paper,fire);
    });
  }
  function poster(grow=1,print=1){
    rect(-355,-493,710,986,sky);
    type('DAYMARK    /    RUN CLUB',0,-430,30,paper,580,740);
    line(-306,-388,306,-388,paper,3);
    const w=170+425*grow;
    sport('NIGHT',-4,-268,207,paper,w);
    sport('RUN',-10,-75,251,acid,w);
    comet(44,179,.89*print,-.34);
    line(-306,382,306,382,paper,3);
    type('5 KM',-302,436,54,paper,190,820,'left');
    type('Saturday  19:00',301,436,42,paper,350,740,'right');
  }
  function grid(spacing,col){
    for(let i=-13;i<14;i++){line(i*spacing,-1560,i*spacing,1560,col,2);line(-1300,i*spacing,1300,i*spacing,col,2);}
  }
  function chase(fast){
    const u=t-(fast?34.19:9.05), beat=Math.floor((u+.001)*2.4), speed=fast?2.65:1.65;
    const bg=fast?[fire,sky,ink,fire][Math.floor(beat/2)%4]:sky;
    ground(bg);
    const v=fast?ease(u,0,3.6):0, end=fast?0:ease(u,2.78,3.33);
    const x=145-145*end-95*v, y0=s=>190*sin(speed*s+.6)+90*cos(2.7*s);
    at(0,0,-.23+.18*sin(speed*u),1+end*1.65,()=>{
      for(let i=-5;i<6;i++){
        const y=i*220;
        line(-1200,y,1200,y,'#ffffff66',3);
        const offset=phase(-u*speed*.67+i*.28)*1470;
        sport(fast?'GO':'08',offset-735,y+116,240,'#ffffff28',660);
      }
      for(let i=0;i<70;i++){
        const k=hash(i),d=(i/69)*960+115-200*v+50*sin(4*u+i);
        const y=y0(u-d*.00069)+(k-.5)*(386+210*sin(i+u)), size=28+hash(i+12)*72;
        line(x-d-120,y,x-d-24,y,'#fff5',4);
        arrow(x-d,y,.26*cos(i*.5+u*speed),size,colors[i%5]);
      }
      bib(x,y0(u)*(1-end),.21*sin(4*u),.62+.05*pulse(t));
    });
    if(!fast) at(0,-505-685*ease(u,2.22,2.83),0,1,()=>type('Catch it.',0,0,155,paper));
  }
  if(t<5.74){
    ground(ink);
    at(0,0,-.16+.15*ease(t,0,4),1,()=>grid(100,'#ffffff10'));
    const rise=ease(t,.04,1.7), run=ease(t,4.18,4.69);
    frame(paper,'01','New project');
    type(t<4.52?'Night Run':'Where did it go?',0,-480,136,acid,904);
    const z=1.12+(1-rise)*.39;
    at(0,-6,.03,z,()=>{
      for(let i=0;i<4;i++){
        const x=i%2?323:-323,y=i>1?229:-229;
        line(x-22,y,x+22,y,paper,3);line(x,y-22,x,y+22,paper,3);
      }
      for(let i=2;i>=0;i--){
        const delay=i*.05;
        bib(-74*ease(t,4.04,4.22)+1290*ease(t,4.19+delay,4.72+delay),i*16-145*run,
          (i-1)*.12*rise+.017*sin(5*t)-.2*run,.98,[acid,fire,pink][i]);
      }
    });
    const x=775-588*ease(t,2.42,4.06)+88*ease(t,4.67,5.17);
    arrow(x,840-697*ease(t,2.42,4.06)+sin(t*7)*8+40*run,-2.32+1.84*ease(t,4.48,4.97),106,paper,'Jun');
  } else if(t<9.05){
    ground(acid);
    const u=t-5.74;
    frame(ink,'02','Run crew');
    type('On your marks.',0,-481,132,ink,927);
    at(0,20,-.09-.24*ease(u,2.2,3.31),1,()=>{
      for(let i=0;i<3;i++){
        const y=-218+i*283, k=pop(u,[0,.96,1.69][i]);
        line(-1550,y-119,1550,y-119,ink,4);
        sport('0'+(i+1),-369,y+5,149,ink,189);
        rect(256,y-119,14,283,ink);
        const x=-1160+1332*k+935*ease(u,2.65+i*.1,3.3);
        arrow(x,y,-.1,135,[paper,pink,fire][i],crew[i]);
      }
      line(-1500,512,1500,512,ink,4);
      bib(-934+2060*ease(u,2.16,2.92),-270,-.32,.75,fire);
    });
  } else if(t<12.38)chase(false);
  else if(t<17.42){
    ground(paper);
    const u=t-12.38, k=ease(u,.5,3.78)*10,q=Math.min(9,Math.floor(k)),f=k-q;
    const x=loop[q][0]*(1-f)+loop[q+1][0]*f,y=loop[q][1]*(1-f)+loop[q+1][1]*f;
    frame(ink,'03','01     /     Course');
    type('Map the route.',0,-516,115,ink,904);
    at(0,32,.08-.16*ease(u,0,4.8),1,()=>{
      c.beginPath();c.roundRect(-410,-421,820,854,36);c.clip();rect(-410,-421,820,854,'#dfdfd8');
      at(0,0,-.34,.87,()=>{grid(94,paper);for(let i=-6;i<=6;i++)line(-650,i*170,650,i*170,paper,17);});
      line(-500,453,500,-276,'#91c6fc',94);
      for(let i=0;i<10;i++) line(...loop[i],...loop[i+1],paper,22);
      for(let i=0;i<q;i++)line(...loop[i],...loop[i+1],sky,23);
      line(...loop[q],x,y,sky,23);circ(x,y,22,ink);circ(x,y,10,paper);
      badge((k/2).toFixed(1)+' KM',0,0,ink,paper,222);
    });
    at(0,32,.08-.16*ease(u,0,4.8),1,()=>arrow(x,y,-2.1,80,acid,'Jun'));
    circ(0,0,1200*ease(u,4.61,5.04),sky);
  } else if(t<22.42){
    ground(sky);const u=t-17.42;
    const amount=ease(u,.61,2.63);
    rect(-480,-814+158*(1-ease(u,0,.56)),960,1628,ink,42);
    at(0,0,.04*(1-amount),.93,()=>{
      poster(amount,pop(u,2.68));
      const x=89+212*amount;
      if(u<3.92){
        c.strokeStyle=paper;c.lineWidth=3;c.strokeRect(-x,-362,x*2,394);
        for(const a of [-x,x])for(const b of [-362,32])rect(a-11,b-11,22,22,paper);
      }
      arrow(x,32+780*ease(u,3.46,4.26),-2.2,109,pink,'Mia');
    });
    type('Set the type.',0,-552,88,paper);
    badge('02    /    Artwork',0,560,pink,ink,345);
  } else if(t<27.1){
    ground(ink); const u=t-22.42, zoom=ease(u,4,4.68);
    frame(paper,'04','03     /     Launch');
    at(310*(1-zoom),294*(1-zoom),0,1+zoom*18,()=>{
      c.translate(-310,-294);
      type('Ready?',0,-460,187,paper);
      ['Route','Poster','Publish'].forEach((s,i)=>{
        const y=-188+i*241, on=i<2?pop(u,[1.39,1.76][i]):0;
        rect(-424,y-103,848,206,[acid,pink,fire][i],45);
        type(s,-363,y,91,ink,521,730,'left');
        circ(310,y,63,ink);
        at(310,y,0,on,()=>{line(-27,0,-6,21,paper,13);line(-6,21,29,-22,paper,13);});
      });
      arrow(830-501*ease(u,.53,1.36)+650*ease(u,3,3.84),-185+242*ease(u,1.42,1.76)+228*ease(u,2.32,2.8),-2.35,110,fire,'Alex');
    });
  } else if(t<30.44){
    ground(ink);const u=t-27.1, k=ease(u,0,1.21);
    at(0,-225*k,.39*sin(u*2.1),1,()=>{
      for(let i=0;i<43;i++){
        const a=i/43*tau;
        line(0,0,1680*cos(a),1680*sin(a),'#37354d',2);
        const d=phase(hash(i)+u*.76)**3*1560;
        line(d*cos(a),d*sin(a),d*1.55*cos(a),d*1.55*sin(a),i%3?sky:paper,2+d*.007);
      }
      for(let i=0;i<87;i++){
        const d=phase(hash(i)+u*.73)**3*1650,a=i*1.725+u*.35;
        arrow(d*cos(a),d*sin(a),a+PI,6+d*.29,colors[i%5]);
      }
      bib(0,0,u-.6,.26+.25*k+.12*pulse(t));
    });
  } else if(t<34.19){
    const u=t-30.44;
    ground(fire);
    at(0,-60,0,1.4-.49*ease(u,0,2)+.05*pulse(t),()=>{
      for(let i=0;i<12;i++){
        c.strokeStyle='#fffa';c.lineWidth=3;c.beginPath();c.arc(0,0,265+i*110,0,tau);c.stroke();
      }
      sport('NIGHT',0,-90,116,paper,385);sport('RUN',0,12,131,paper,294);
      type('5 KM',0,125,52,ink);
      const start=tau*(u*.52-.3);
      for(let i=0;i<136;i++){
        const a=start-i*.041-.17*hash(i),r=312+225*hash(i+11);
        arrow(r*cos(a),r*sin(a),a+PI/2,36+45*hash(i),[acid,ink,paper,pink,sky][i%5]);
      }
      bib(410*cos(start),410*sin(start),start+PI/2,.37);
    });
  } else if(t<37.94) chase(true);
  else if(t<40.44){
    const u=t-37.94;
    ground(sky);
    at(0,0,1.18*(1-ease(u,0,1.28)),1,()=>{
      for(let i=-6;i<=6;i++)line(i*188,-1700,i*188,1700,'#fff9',4);
      const y=-1710+1550*ramp(u,0,2.5);
      sport('FINISH',0,y-150,220,paper,773);checker(y,56,ink,paper);
      for(let i=0;i<95;i++) {
        const x=hash(i+137)*950-475, h=180+hash(i)*920-220*ease(u,1.2,2.5);
        arrow(x,h,-1.57,54+87*hash(i+49),colors[i%5]);
      }
      bib(60*sin(6*u),-115-112*ease(u,1.67,2.5),-.19*cos(3*u),.61);
    });
  } else if(t<43.77){
    ground(ink); const u=t-40.44,k=ease(u,.53,2.93);
    for(let i=1;i<=47;i++){
      const a=i/48*tau, d=1+hash(i)*.39+.032*sin(5*u+i);
      arrow(463*cos(a)*d,400*sin(a)*d,a+PI,50+54*hash(i),colors[i%5]);
    }
    const press=ease(u,2.93,3.33);
    at(0,0,0,1-.12*press,()=>{
      rect(-396,-96,792,192,acid,112);type('Publish poster',0,0,95,ink,659);
    });
    arrow(470-285*k,322-280*k,-2.3,121-14*press,fire,'Alex');
  } else if(t<47.11){
    ground(ink); const u=t-43.77;
    at(0,0,-.08+.07*ease(u,.3,3.21),.95+.45*(1-ease(u,0,.69))-.1*ease(u,1.06,3.2),()=>{
      for(let i=-1;i<=1;i++)for(let j=-2;j<=2;j++){
        const y=1018*j+(i?i*phase(u*.58)*1018:0);
        at(i*741,y,0,1,()=>poster());
      }
    });
    if(u<1)for(let i=0;i<54;i++){
      const a=i/54*tau, d=206+u*(1250+hash(i)*900);
      arrow(d*cos(a),d*sin(a),a,72,colors[i%5]);
    }
  } else {
    ground(ink); const u=t-47.11, k=ease(u,0,.51);
    at(0,-122*k,PI*2*(k-1),1,()=>{
      rect(-320+211*k,-430+321*k,640-422*k,860-642*k,acid,62*k);
      mark(0,0,5.8*pop(u,.34),ink,acid);
    });
    at(0,135,0,pop(u,.55),()=>type('Daymark',0,0,202,paper,870,720));
    at(0,295,0,ease(u,1.14,1.64),()=>type('Run it together.',0,0,57,acid,808,590));
  }
  c.restore();
}
