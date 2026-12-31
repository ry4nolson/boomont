// the guitar player's songs, note by note: which string, which fret, when. it takes the chords and the speed out of web/picker.js, so change those there
// node tools/busker/songs.js          prints them as tabs
// node tools/busker/songs.js json     for make.py
// one left hand really can hold all of this. it says so if you write something it can't
"use strict";
const fs = require("fs"), path = require("path"), src = fs.readFileSync(path.join(__dirname, "../../web/picker.js"), "utf8"), SONGS = new Function(src.match(/const SONGS = [\s\S]*?\)\);/)[0] + " return SONGS;")();
// low string first
const SHAPE = { C: "x32010", G: "320003", Am: "x02210", F: "xx3211", Em: "022000", D: "xx0232", A: "x02220", Bm: "x24432", E: "022100", Dm: "xx0231", G7: "320001" }, OPEN = [40, 45, 50, 55, 59, 64];
// the tune, bar by bar: [which eighth, which note]. it's written an octave up from where he plays it
const TUNE = [
  { 0: [[0, 72], [4, 76]], 1: [[0, 74], [4, 72]], 2: [[0, 72], [4, 69]], 3: [[2, 71], [4, 72]], 4: [[0, 69], [4, 72]], 5: [[0, 77], [4, 76]], 6: [[0, 74]], 7: [[4, 71]], 8: [[0, 76], [4, 79]], 9: [[0, 79], [4, 76]], 10: [[0, 76], [4, 72]], 11: [[0, 72], [4, 69]], 12: [[0, 67], [4, 72]], 13: [[0, 74], [4, 71]], 14: [[0, 72]] },
  null,
  { 0: [[0, 74], [4, 78]], 1: [[0, 81]], 2: [[0, 79], [4, 74]], 3: [[0, 78]], 4: [[0, 78], [4, 74]], 5: [[0, 71]], 6: [[0, 73], [4, 76]], 8: [[0, 78], [4, 81]], 9: [[0, 78]], 10: [[0, 79], [4, 83]], 11: [[0, 79]], 12: [[0, 76], [4, 73]], 14: [[0, 74]] },
  { 0: [[0, 76]], 1: [[0, 74], [4, 72]], 2: [[0, 76], [4, 79]], 3: [[0, 74]], 4: [[0, 77], [4, 74]], 5: [[0, 72], [4, 76]], 6: [[0, 71]], 8: [[0, 76], [4, 81]], 9: [[0, 79], [4, 74]], 10: [[0, 72], [4, 77]], 11: [[0, 76]], 12: [[0, 74], [4, 77]], 13: [[0, 76], [4, 68]], 14: [[0, 69]] },
];
const fr=(n)=>[...SHAPE[n]].map(c=>c==='x'?null:+c);
// tune an octave down: where to hold it, by chord
function place(ch,m){const f=fr(ch);for(const e of [5,4,3])if(f[e]!=null&&OPEN[e]+f[e]===m)return[e,f[e]];const o=[5,4,3].map(e=>[e,m-OPEN[e]]).filter(x=>x[1]>=0).sort((a,b)=>a[1]-b[1]);return o[0];}
function bar(s,b){const ch=s.go[b],f=fr(ch),P=s.meter * 2,low=f.findIndex(x=>x!=null),alt=low===2?3:2,tune=(s.tune?.[b]||[]).map(([k,m])=>[k,...place(ch,m-12)]),ev=[];let cur=null;
 const ft=(e)=>cur&&cur[1]===e?cur[2]:(ch==='G'&&e===4&&tune.some(t=>t[1]===4&&t[2]===3)?3:f[e]);
 for(let k=0;k<P;k++){const t=tune.find(t=>t[0]===k);if(t)cur=t;const o={};const add=(e)=>{const v=ft(e);if(v!=null&&!(e in o))o[e]=v;};if(t)o[t[1]]=t[2];
  if(s.how==='strum'){if(k===0)for(let e=low;e<6;e++)add(e);if([2,4,6].includes(k))for(let e=low+1;e<6;e++)add(e);if(k===5||k===7)for(let e=3;e<6;e++)add(e);}
  else if(s.how==='waltz'){if(k===0)add(low);if(k===2||k===4){add(3);add(4);}if(k===5)add(3);}
  else{if(k===0||k===4)add(low);const want=k===1||k===5?3:k===2||k===6?alt:k===3||k===7?4:null;if(want!=null&&!(k===0||k===4)){if(!cur)add(want);else{const av=[];for(let e=low+1;e<cur[1];e++)if(f[e]!=null&&!(cur[2]===5&&e===4))av.push(e);if(av.includes(want))add(want);else if(av.length>1)add(av[av.length-1]);else if(!av.length&&want!==4)want===alt&&k%4===2&&add(cur[1]+1);}}
   if(k===0&&!s.tune[b])add(5);}
  ev.push({n:o,t:t?t[1]:null});}
 return{ch,ev};}
const end=ch=>({ch,ev:[{n:Object.fromEntries(fr(ch).map((v,e)=>[e,v]).filter(x=>x[1]!=null)),t:null}],end:1});
SONGS.forEach((s, i) => { s.tune = TUNE[i]; });
const out=SONGS.map(s=>({n:s.n,bpm:s.bpm,meter:s.meter,how:s.how,bars:[...s.go.map((_,b)=>bar(s,b)),end(s.go[15])]}));
let bad = 0; SONGS.forEach((s, i) => out[i].bars.forEach((B, b) => {
  for (const [k, m] of s.tune?.[b] || []) { const v = B.ev[k]; if (!B.end && OPEN[v.t] + v.n[v.t] !== m - 12) { bad++; console.error(`${s.n}, bar ${b + 1}: lost a note of the tune`); } }
  B.ev.forEach((v, k) => { const f = Object.values(v.n).filter(x => x > 0); if (f.length && Math.max(...f) - Math.min(...f) > 3 || new Set(f).size > 4) { bad++; console.error(`${s.n}, bar ${b + 1}: nobody's hand does that`); } });
}));
if (process.argv[2] === "json") console.log(JSON.stringify({ songs: out, OPEN }));
else for (const s of out) { console.log("\n" + s.n + ", " + s.bpm + " bpm"); for (let i = 0; i < 17; i += 4) { const r = s.bars.slice(i, i + 4); console.log("  " + r.map(b => b.ch.padEnd(b.ev.length * 2 + 1)).join("")); for (let e = 5; e >= 0; e--) console.log("EADGBe"[e] + "|" + r.map(b => b.ev.map(x => (x.n[e] ?? "-") + "-").join("")).join("|") + "|"); } }
process.exitCode = bad ? 1 : 0;
