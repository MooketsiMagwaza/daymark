// The proof leaves the screen. Each leaf has a recto and verso, bent around
// the same spine, with an unchanging length along the paper as it turns.
import * as THREE from './three.module.js';

const PI = Math.PI, tau = PI * 2, ink = '#131216', lime = '#d5ff43', ivory = '#fff9e9';

const ramp = (t,a,b) => {
  const k = Math.min(1,Math.max(0,(t-a)/(b-a)));
  return k*k*(3-2*k);
};
function printFace(page) {
  const canvas = document.createElement('canvas');
  canvas.width = 1248; canvas.height = 1632;
  const pen = canvas.getContext('2d');
  pen.scale(2,2);
  const rect = (color,x,y,w,h) => { pen.fillStyle=color; pen.fillRect(x,y,w,h); };
  const text = (s,x,y,size,weight=700,tracking=-.05,color=ink) => {
    pen.fillStyle=color; pen.font=weight+' '+size+'px Story'; pen.letterSpacing=size*tracking+'px';
    pen.fillText(s,x,y);
  };
  const rings = () => {
    pen.save(); pen.translate(312,469); pen.scale(.78,.67); pen.rotate(-34*PI/180);
    pen.strokeStyle=ink; pen.lineWidth=6;
    for(let i=0;i<37;i++){
      const wave=Math.sin(i*.14);
      pen.beginPath(); pen.ellipse((i-18)*8,0,47+32*wave,192-65*wave,(i*3-54)*PI/180,0,tau); pen.stroke();
    }
    pen.restore();
  };
  if(!page) {
    rect(lime,0,0,624,816);
    pen.save(); pen.translate(16,190);
    pen.font='800 240px Story'; pen.letterSpacing='-13px';
    pen.scale(570/pen.measureText('Form').width,1);
    text('Form',0,0,240,800,-13/240); pen.restore();
    for(const y of [214,720]) rect(ink,34,y,556,3);
    rings();
    text('STUDIO NORTH',34,253,21,750,.02); text('01 / 26',517,253,21,750,.02);
    text('SHAPE AND MOTION',34,773,21,750,.02); text('VOL. 01',505,773,21,750,.02);
  } else {
    const right=page%2===0, n=(Math.floor((page-1)/2))%5;
    const base=[ivory,ink,'#ff806e',lime,'#a88aff'][n], paint=n===1?lime:ink;
    rect(base,0,0,624,816);
    const title=['Bend','Echo','Orbit','Speed','Fold'][n];
    text(right?'STUDY   /   0'+(n+1):'FORM   /   STUDIO NORTH',32,51,19,700,.02,paint);
    rect(paint,32,71,560,2); rect(paint,32,741,560,2);
    text(right?'01    —    26':'SHAPE AND MOTION',32,782,20,650,.02,paint);
    text(String(page).padStart(2,'0'),560,782,22,700,0,paint);
    pen.save();
    pen.beginPath(); pen.rect(0,86,624,640); pen.clip();
    if(right) pen.translate(-624,0);
    pen.strokeStyle=pen.fillStyle=paint;
    if(n===0) {
      text(title,20,312,296,760,-.078);
      pen.lineWidth=6;
      for(let i=0;i<41;i++){
        pen.beginPath(); pen.moveTo(-20,366+i*9);
        pen.bezierCurveTo(710,340+i*6,740+i*9,835-i*19,1280,109+i*14);
        pen.stroke();
      }
    } else if(n===1) {
      for(let i=0;i<9;i++) {
        pen.save(); pen.translate(28+115*i,388+180*Math.sin(i*.66-.82)); pen.rotate(-.18+i*.045);
        pen.beginPath(); pen.ellipse(0,0,116,186,.38,0,tau);
        pen.fillStyle=i%2?ink:lime; pen.fill(); pen.lineWidth=5; pen.stroke(); pen.restore();
      }
      text(title,862,683,154,720,-.07,lime);
    } else if(n===2) {
      pen.lineWidth=5;
      for(let i=0;i<52;i++) {
        pen.beginPath(); pen.ellipse(624,416,585-i*6,116+i*2,i*.049,0,tau); pen.stroke();
      }
      rect(ivory,433,339,381,141); text(title,467,454,137,730,-.068);
    } else if(n===3) {
      for(let i=0;i<6;i++) {
        pen.save(); pen.transform(1,0,-.28,1,110-i*45,0);
        text(title,0,173+i*118,156,850,-.07); pen.restore();
      }
      for(let i=0;i<32;i++) rect(ink,545+i*22,90,3+i*.55,650);
    } else {
      for(let i=0;i<12;i++){
        pen.save(); pen.translate(116+i*72,290+125*Math.cos(i*.69)); pen.rotate(i*.115-.52);
        rect(ink,-97,-183,194,366); rect(ivory,-96,-182,183,352); pen.restore();
      }
      text(title,765,704,222,760,-.065);
    }
    pen.restore();
  }
  // Grain belongs to the stock. It moves with each page.
  const data=pen.getImageData(0,0,1248,1632);
  let seed=16381;
  for(let j=0;j<data.data.length;j+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const fleck=(seed>>>27)*.48-7.5;
    for(let c=0;c<3;c++) data.data[j+c]+=fleck;
  }
  pen.putImageData(data,0,0);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=4;
  return map;
}

// Cross-section of a page. Integrating its tangent keeps the sheet from stretching.
function curl(geo,turn,depth,loose) {
  const pos=geo.attributes.position, rgb=geo.attributes.color;
  for(let row=0;row<=4;row++) {
    const v=row/4, bend=Math.sin(turn*PI);
    let x=0, z=depth;
    for(let col=0;col<=48;col++) {
      const u=col/48, i=row*49+col;
      const a=PI*turn + (.115*Math.exp(-6*u)-.029)*(1-turn*2) +
        bend*(.53-.99*u+.37*(v-.5)) + loose*Math.sin(u*4+v*.5);
      if(col) { x+=13*Math.cos(a); z+=13*Math.sin(a); }
      pos.setXYZ(i,x,408-v*816,z);
      const shade = (1-.48*Math.exp(-18*u))*(1-.24*bend);
      rgb.setXYZ(i,shade,shade,shade);
    }
  }
  pos.needsUpdate=rgb.needsUpdate=true; geo.computeVertexNormals();
}
const chase = t => {
  const start=ramp(t,20.08,21.25), k=ramp(t,20.06,26.93), end=1-ramp(t,25.17,27.10);
  const a=k*PI*3.3-.3, f=start*end;
  return [f*237*Math.sin(a),f*454*Math.sin(1.6*a)-42*(1-start),f*(-280+190*Math.cos(a))];
};
export function makePress() {
  const renderer = new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(1080,1920); const stage=renderer.domElement;
  const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(48,1080/1920,10,12000);
  const sun=new THREE.DirectionalLight(0xfffdf4,1.8);
  sun.position.set(-3,5,8);
  scene.add(sun,new THREE.HemisphereLight(0xffffff,0xd3beff,1.88));
  const book=new THREE.Group(); scene.add(book);
  const maps=Array.from({length:12},(_,i)=>printFace(i));
  const leaves=Array.from({length:16},(_,i)=>{
    const group=new THREE.Group(), geo=new THREE.PlaneGeometry(624,816,48,4);
    geo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3));
    for(const back of [false,true]) {
      const map=maps[(i*2+Number(back))%12].clone();
      if(back){ map.repeat.x=-1; map.offset.x=1; }
      map.needsUpdate=true;
      const material=new THREE.MeshStandardMaterial({map,side:back?THREE.BackSide:THREE.FrontSide,vertexColors:true,roughness:.85});
      const mesh=new THREE.Mesh(geo,material); mesh.frustumCulled=false; group.add(mesh);
    }
    book.add(group);
    return {geo,group};
  });
  const layer=document.createElement('div');
  layer.style.cssText='width:1080px;height:1920px;pointer-events:none';
  document.querySelector('#edition').after(layer);
  const swarm=document.createElement('canvas'); swarm.width=1080; swarm.height=1920;
  const pen=swarm.getContext('2d');
  for(const c of [swarm,stage]) { c.style.position='absolute'; layer.append(c); }
  const arrow=new Path2D('M0 0 L-23 65 L0 51 L23 65 Z');
  const colors=['#ffdd52','#ff91b0','#66e6ff','#81ffad','#fff','#ff795f'];
  const openAt=[27.56,28.81,30.06,30.98,32.21];
  return t=>{
    const visible=t>=19.82 && t<34.44;
    layer.style.display=visible?'':'none';
    const amount=ramp(t,19.82,20.06)*(1-ramp(t,34.17,34.44));
    document.querySelector('.copy:last-child').style.visibility=amount===1?'hidden':'visible';
    if(!visible) return;
    layer.style.opacity=amount;
    const flying=ramp(t,20.1,21.83)*(1-ramp(t,25.55,27.10)), landed=ramp(t,27.04,27.10);
    const shut=ramp(t,32.87,33.93), open=ramp(t,27.56,28.27)*(1-shut), exit=ramp(t,33.44,34.28);
    const hero=landed*(1-exit), sweep=ramp(t,21.72,26.77);
    const [x,y,z]=chase(t);
    const focus=2000-flying*980+hero*490;
    camera.position.z=focus; camera.fov=Math.atan(960/focus)*360/PI; camera.updateProjectionMatrix();
    const zoom=1-.24*flying + hero*(.21-.515*open) + .92*ramp(t,28.42,29.46)*(1-ramp(t,29.6,30.44))
        + .47*ramp(t,31.03,31.93)*(1-ramp(t,32.13,32.87));
    const tap=t-27.10, bounce=tap>0?Math.sin(tap*17)*Math.exp(-tap*6):0;
    book.scale.setScalar(zoom+.14*bounce);
    book.rotation.set(flying*.38*Math.sin(t*3)+hero*(-.25+.33*Math.sin(t*1.6)),flying*.43*Math.sin(t*3.5)+hero*.25*Math.sin(t*1.75),.1396+flying*.33*Math.cos(t*2)+sweep*tau+hero*.128*Math.sin(t*1.45));
    const center=new THREE.Vector3(312*(1-open),0,0).multiplyScalar(book.scale.x).applyEuler(book.rotation);
    // Follow the printed title when the camera comes in close.
    const detail=350*ramp(t,28.4,29.01)*(1-ramp(t,29.01,29.53))
      -340*ramp(t,29.53,29.85)*(1-ramp(t,29.85,30.44))
      +235*ramp(t,31.15,31.86)*(1-ramp(t,32.08,32.7));
    book.position.set(x-center.x+detail,y-center.y-42*exit,z-center.z);
    leaves.forEach(({group,geo},i)=>{
      const turn=i<5?ramp(t,openAt[i],openAt[i]+.63)*(1-ramp(t,32.85+(4-i)*.115,33.48+(4-i)*.115)):0;
      const unfold=i?ramp(t,20.8+i*.17,21.67+i*.17)*(1-ramp(t,24.23+i*.116,25.42+i*.11)):0;
      const theta=i*2.4+sweep*2.75, radius=unfold*(775+i*53);
      group.position.set(radius*Math.cos(theta),radius*Math.sin(theta)*1.34,-unfold*(430+i*36));
      group.rotation.set(unfold*Math.sin(theta)*.93,unfold*Math.cos(theta)*.84,unfold*(Math.sin(i)*1.5+sweep*2));
      curl(geo,turn,(-1.18*i)*(1-2*turn),unfold*.19);
    });
    pen.clearRect(0,0,1080,1920);
    const wash=ramp(t,20.6,22.36)*(1-exit);
    const bg=pen.createRadialGradient(380,680,60,570,860,1450);
    bg.addColorStop(0,landed?'#f5e8ff':'#4f2988'); bg.addColorStop(1,landed?'#ae7dff':'#170e28');
    pen.globalAlpha=wash; pen.fillStyle=bg; pen.fillRect(0,0,1080,1920); pen.globalAlpha=1;
    const shade=pen.createRadialGradient(0,0,0,0,0,610);
    shade.addColorStop(0,'#16042999'); shade.addColorStop(1,'#22053400');
    pen.save(); pen.translate(540+x,970-y+zoom*400); pen.scale(zoom*(1+open),.19*zoom); pen.fillStyle=shade;
    pen.fillRect(-615,-615,1230,1230); pen.restore();
    for(let i=95;i>=0;i--){
      const a=i*2.39996, delay=.27+i*.019, [px,py,pz]=chase(t-delay);
      const come=ramp(t,20.25+delay,21.53+delay), finish=ramp(t,25.56+i*.006,27.10);
      if(!come||finish===1) continue;
      const rad=1650*(1-come)+Math.sqrt(i)*19;
      const sx=(px*focus/(focus-pz)+Math.cos(a+t)*rad)*(1-finish);
      const sy=(py*focus/(focus-pz)+Math.sin(a+t)*rad)*(1-finish);
      pen.save(); pen.translate(540+sx,960-sy); pen.rotate(Math.atan2(x-sx,y-sy));
      const s=(.59+(i%9)*.073)*(1-finish);
      pen.scale(s,s); pen.fillStyle=colors[i%colors.length];
      pen.lineWidth=4; pen.strokeStyle=ink; pen.lineJoin='round'; pen.stroke(arrow); pen.fill(arrow); pen.restore();
    }
    renderer.render(scene,camera);
  };
}
