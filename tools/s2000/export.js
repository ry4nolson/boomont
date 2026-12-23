// pulls every visible triangle out of the page: part, material, color sampled from its texture, position
(async()=>{const fs=require('fs'),p=await require('./load').open();
const meta=await p.evaluate(()=>{const s=__s2k,T=s.THREE;s.setMode(true);const vis=(id,v)=>{const q=s.parts.find(q=>q.id===id);if(q)q.obj.visible=v};vis('rearexo',false);vis('skid',false);for(const k of ['dash','switches','seats','shifter','wiring','wheel','trans'])vis(k,false);
s.M.blueHose.color.setHex(0x2149d6);s.car.updateMatrixWorld(true);window.__out=[];const V=new T.Vector3(),cache=new Map();
const pix=t=>{if(!t||!t.image)return null;if(!cache.has(t)){const c=document.createElement('canvas'),i=t.image;c.width=Math.min(1024,i.width);c.height=Math.min(1024,i.height);const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0,c.width,c.height);cache.set(t,{w:c.width,h:c.height,d:g.getImageData(0,0,c.width,c.height).data,flip:t.flipY})}return cache.get(t)};
const cut=p=>(p.x>.40&&Math.abs(p.z)>.55&&(p.y<.86||(p.x>.5&&p.y<.97)))||(p.x>.47&&p.y>.78&&p.y<.92)||(p.x<-1.9&&p.y<.6);const meta=[];
for(const q of s.parts){if(!q.obj.visible)continue;q.obj.traverse(o=>{if(!o.isMesh)return;let v=o;while(v){if(!v.visible)return;v=v.parent}const g=o.geometry,pa=g.attributes.position,uv=g.attributes.uv,ix=g.index,n=ix?ix.count:pa.count,m=o.material,mk=(Object.entries(s.M).find(e=>e[1]===m)||[''])[0];
const doCut=!!(m.onBeforeCompile&&String(m.onBeforeCompile).includes('CUT_GLSL'));const px=pix(m.map),col=m.color?[m.color.r,m.color.g,m.color.b]:[1,1,1],vc=g.attributes.color;const reps=o.isInstancedMesh?o.count:1,pos=[],cl=[];
for(let r=0;r<reps;r++){const M=o.matrixWorld.clone();if(o.isInstancedMesh){const im=new T.Matrix4();o.getMatrixAt(r,im);M.multiply(im)}
for(let i=0;i<n;i+=3){const P=[],U=[0,0];for(let k=0;k<3;k++){const j=ix?ix.getX(i+k):i+k;V.fromBufferAttribute(pa,j).applyMatrix4(M);P.push(V.clone());if(uv){U[0]+=uv.getX(j)/3;U[1]+=uv.getY(j)/3}}
const c=P[0].clone().add(P[1]).add(P[2]).divideScalar(3);if(doCut&&cut(c))continue;for(const a of P)pos.push(a.x,a.y,a.z);let C=col;
if(px&&uv){if(m.map.repeat){U[0]=U[0]*m.map.repeat.x;U[1]=U[1]*m.map.repeat.y}let u=((U[0]%1)+1)%1,w=((U[1]%1)+1)%1;if(px.flip)w=1-w;const e=(Math.min(px.h-1,w*px.h|0)*px.w+Math.min(px.w-1,u*px.w|0))*4,L=x=>Math.pow(x/255,2.2);C=[col[0]*L(px.d[e]),col[1]*L(px.d[e+1]),col[2]*L(px.d[e+2])]}
cl.push(...C)}}
if(!pos.length)return;const f=new Float32Array([...[]]);meta.push({part:q.id,mat:mk,mname:m.name,name:o.name,met:m.metalness||0,rough:m.roughness,op:m.transparent?m.opacity:1,col,n:pos.length/9});__out.push([Float32Array.from(pos),Float32Array.from(cl)])})}return meta});
for(let i=0;i<meta.length;i++){const r=await p.evaluate(i=>__out[i].map(a=>{const b=new Uint8Array(a.buffer);let s='';for(let k=0;k<b.length;k+=32768)s+=String.fromCharCode(...b.subarray(k,k+32768));return btoa(s)}),i);meta[i].p=r[0];meta[i].c=r[1]}
fs.writeFileSync('raw.json',JSON.stringify(meta));for(const m of meta)console.log(m.part,m.mat||m.mname||'?',m.name,m.n,m.col.map(x=>x.toFixed(2)).join('/'),m.op);await p.done()})()
