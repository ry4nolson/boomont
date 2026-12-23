// raw.json -> s2000.bin : [u32 verts][u32 indices] pos i16x3 (mm) , part u16 , normal i8x3+pad, seam u8x2+wheel u8+pad, idx u16
import fs from 'fs';import {MeshoptSimplifier as S} from './pk/meshopt/meshopt_simplifier.js';await S.ready;
const raw=JSON.parse(fs.readFileSync('raw.json')),F=b=>{const x=Buffer.from(b,'base64');return new Float32Array(x.buffer.slice(x.byteOffset,x.byteOffset+x.length))};
const PAINT=0,GLASS=1,RUB=2,HEAD=3,TAIL=4,CHROME=7,BED=13,ORANGE=14,MESH=15;
const pack=(r,g,b)=>{const q=x=>Math.max(0,Math.min(31,Math.round(Math.sqrt(Math.max(0,x))*31)));return 100+q(r)*1024+q(g)*32+q(b)};
const hx=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255].map(x=>Math.pow(x,2.2));
const tail=new Map(),groups=new Map(),CX=-.225;
const names=s=>(s||'').split('_')[0],GL=['Plane053','Plane055','Plane056'],TRIM=['Plane044','Plane049','Plane047','Plane045','Plane050','Plane051','Plane052','Plane058','Plane066','Plane072'];
const DROPN=['BezierCurve','Plane081','Cylinder009','Cylinder007','Cylinder008','Rim001'];
let kz=[];
for(const m of raw){const P=F(m.p),C=F(m.c),nm=names(m.name);
 {let a=9,b=-9;for(let i=1;i<P.length;i+=3){a=Math.min(a,P[i]);b=Math.max(b,P[i])}m.ymid=(a+b)/2}
 if(m.part==='trunklid'&&m.n===160)continue;if(nm==='Rim001')continue;if(m.part==='taillights'&&m.n===128)continue;if(m.mat==='carbon')for(let i=1;i<P.length;i+=3){P[i]+=.007;P[i-1]-=.006}      // badges, and the clear cover that hid the lamps
            // real badge
 if(m.part==='rearbumper'&&(m.mat==='bumperSticker'))continue;
 for(let t=0;t<m.n;t++){const o=t*9,c=[0,1,2].map(k=>(P[o+k]+P[o+3+k]+P[o+6+k])/3),col=[C[t*3],C[t*3+1],C[t*3+2]];let part;
  if(m.part==='engine'&&c[1]>.70&&Math.abs(c[2])<.13&&m.mat==='castAlu'){kz.push([c[0],c[1],c[2]]);if(process.env.KEEP!=='1')continue}
  if(GL.includes(nm))part=GLASS;else if(TRIM.includes(nm))part=pack(...hx(0x222222));
  else if(nm==='Plane046'||nm==='Plane042'||m.mat==='body'||(m.part==='body')||m.part==='rearpanel')part=['softtop'].includes(m.part)?pack(...hx(0x2b2b2a)):BED;
  else if(m.part==='aprons'&&!m.mat)part=(m.n===560||m.n===352||m.n===689)?(m.ymid>.5&&m.ymid<.6?ORANGE:BED):pack(...hx(0x151515));
  else if(m.mat==='frame')part=ORANGE;else if(m.mat==='mesh')part=MESH;else if(m.mat==='rubber')part=RUB;else if(m.mat==='chrome')part=CHROME;else if(m.mat==='headLens')part=HEAD;else if(m.mat==='redLens')part=TAIL;
  else if(m.mat==='plate')part=9;else if(nm==='Cylinder012'){const z=Math.abs(c[2]);part=z>.61?TAIL:z>.505?pack(...hx(0xe08a1c)):pack(.8,.8,.8);tail.set(z.toFixed(2),(tail.get(z.toFixed(2))||0)+1)}
  else if(m.part==='taillights')part=pack(...hx(m.n===128?0x55504e:0x1c1c1c));
  else if(m.part==='cowl')part=BED;else if(m.mat==='carbon')part=pack(...hx(0x1f2022));else if(m.mat==='filter')part=pack(...hx(0x1a1a1a));else if(m.mat==='black')part=pack(...hx(0x1c1c1c));
  else if(m.part==='wheels'&&(m.mat==='rim'||!m.mat))part=pack(...hx(0x232323));else part=pack(...col.map(x=>Math.min(.7,x)));
  if(m.part==='engine'&&c[1]<.42)continue;if(m.part==='tips'&&c[0]>-1.4)continue;if(m.part==='headers'&&c[1]<.3)continue;
  let w=0;if(m.part==='wheels'&&!['rust','castAlu','white'].includes(m.mat))w=(c[0]>0?1:3)+(c[2]>0?1:0);
  const fam=m.part+'|'+(m.part==='wheels'?w:DROPN.includes(nm)?'low':nm)+'|'+part;let g=groups.get(fam);if(!g)groups.set(fam,g={part,w,pn:m.part,nm,t:[]});g.t.push([P.slice(o,o+3),P.slice(o+3,o+6),P.slice(o+6,o+9)]);}}
const mm=(i)=>[Math.min(...kz.map(k=>k[i])),Math.max(...kz.map(k=>k[i]))];console.log('plenum',mm(0),mm(1),mm(2),kz.length);console.log([...tail].sort().join(' '));
// aprons: the middle one is orange
// intake ribs, like the real one
{const g={part:pack(...hx(0x9a8d7e)),w:0,pn:'ribs',nm:'',t:[]};groups.set('ribs',g);const [x0,x1]=[+(process.env.X0||.98),+(process.env.X1||1.36)],n=8,r=.021,yb=.70,h=.115,W=.135;
for(let i=0;i<n;i++){const x=x0+(x1-x0)*i/(n-1),ring=k=>{const a=Math.PI*k/10,cy=yb+Math.sin(a)*h,cz=-Math.cos(a)*W,ny=Math.sin(a),nz=-Math.cos(a),R=[];for(let j=0;j<8;j++){const b=j/8*Math.PI*2;R.push([x+Math.cos(b)*r*1.12,cy+Math.sin(b)*r*ny,cz+Math.sin(b)*r*nz])}return R};
for(let k=0;k<10;k++){const A=ring(k),B=ring(k+1);for(let j=0;j<8;j++){const q=(j+1)%8;g.t.push([A[j],B[j],B[q]],[A[j],B[q],A[q]])}}}}
const V=[],I=[];let tot=0;const rep={};
const BUD={body:.16,softtop:.10,windshield:.09,mirrors:.12,taillights:.09,wheels:.42,engine:.38,headers:.09,tips:.12,frontsusp:.5,twinlights:.3,intake:.4,booster:.3,hoops:.12,aprons:.4,accessories:.2,radiator:.35,towhook:.3,trunklid:.4};
for(const g of groups.values()){if(g.pn==='aprons'){}
 const map=new Map(),pos=[],idx=[];for(const t of g.t){const id=t.map(v=>{const k=v[0].toFixed(4)+','+v[1].toFixed(4)+','+v[2].toFixed(4);let i=map.get(k);if(i===undefined){map.set(k,i=pos.length/3);pos.push(...v)}return i});if(id[0]!==id[1]&&id[1]!==id[2]&&id[0]!==id[2])idx.push(...id)}
 const P=new Float32Array(pos),X=new Uint32Array(idx);let b=BUD[g.pn]??1;if(DROPN.includes(g.nm))b*=.35;let out=X;if(b<1&&X.length>90){const tgt=Math.max(36,Math.floor(X.length/3*b)*3);[out]=S.simplify(X,P,3,tgt,.03,['Prune'])}
 rep[g.pn]=(rep[g.pn]||0)+out.length/3;tot+=out.length/3;
 // corner normals with a crease, then weld
 const n=out.length/3,fn=[],adj=new Map();for(let f=0;f<n;f++){const q=[0,1,2].map(k=>{const i=out[f*3+k]*3;return[P[i],P[i+1],P[i+2]]}),u=q[1].map((v,i)=>v-q[0][i]),v=q[2].map((w,i)=>w-q[0][i]);fn.push([u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]);for(let k=0;k<3;k++){const i=out[f*3+k];(adj.get(i)||adj.set(i,[]).get(i)).push(f)}}
 const un=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},U=fn.map(un),vm=new Map();
 for(let f=0;f<n;f++)for(let k=0;k<3;k++){const i=out[f*3+k],s=[0,0,0];for(const e of adj.get(i))if(U[f][0]*U[e][0]+U[f][1]*U[e][1]+U[f][2]*U[e][2]>.6)for(let q=0;q<3;q++)s[q]+=fn[e][q];const N=un(s),x=P[i*3],y=P[i*3+1],z=P[i*3+2];
  // to game axes: x right, y up, -z forward
  let su=.5,sv=.5;if(g.part===GLASS){if(g.nm==='Plane056'){su=10+Math.max(0,Math.min(1,(.62-x)/.58));sv=z/.85}else if(g.nm==='Plane053'){su=20+Math.max(0,Math.min(1,(x+1.05)/.5));sv=z/.85}}
  if(g.part===MESH){su=z+1;sv=y}
  const rec=[z,y,-(x-CX),N[2],N[1],-N[0],g.part,su,sv,g.w],key=rec.map(q=>Math.round(q*300)).join();let id=vm.get(key);if(id===undefined){vm.set(key,id=V.length);V.push(rec)}I.push(id)}}
console.log('tris',tot,'verts',V.length,rep);
let lo=[9,9,9],hi=[-9,-9,-9];for(const v of V)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],v[k]);hi[k]=Math.max(hi[k],v[k])}console.log('box',lo,hi);
const nV=V.length,buf=Buffer.alloc(8+nV*16+I.length*2);buf.writeUInt32LE(nV,0);buf.writeUInt32LE(I.length,4);V.forEach((v,i)=>{const o=8+i*16;for(let k=0;k<3;k++)buf.writeInt16LE(Math.round(v[k]*8000),o+k*2);buf.writeUInt16LE(v[6],o+6);for(let k=0;k<3;k++)buf.writeInt8(Math.round(v[3+k]*127),o+8+k);buf.writeUInt8(v[9],o+11);buf.writeUInt16LE(Math.round((v[7])*1000),o+12);buf.writeInt16LE(Math.round(v[8]*10000),o+14)});I.forEach((x,i)=>buf.writeUInt16LE(x,8+nV*16+i*2));if(nV>65535)throw 1;
fs.writeFileSync('s2000.bin',buf);console.log(buf.length);
for(const w of [1,2,3,4]){const q=V.filter(v=>v[9]===w);const f=k=>[Math.min(...q.map(v=>v[k])),Math.max(...q.map(v=>v[k]))].map(x=>x.toFixed(3));console.log('wheel',w,f(0),f(1),f(2))}
