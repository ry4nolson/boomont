// makes think-tidy.js out of think.js: same logic, no throwaway lists, no Math.hypot
const fs=require('fs');let s=fs.readFileSync('think.js','utf8');const r=(a,b)=>{if(!s.includes(a))throw 'missing '+a.slice(0,60);s=s.split(a).join(b)};
r('const THINK_JS =','const THINK_TIDY =');r('module.exports = THINK_JS','module.exports = THINK_TIDY');r('name: "javascript"','name: "tidy javascript"');
s=s.replace(/^\/\/ the traffic[^\n]*\n[^\n]*\n[^\n]*\n/,'// think.js again, same results, tidied up for speed: one flat table for who\'s where, no lists made and thrown away. here to see how much is rust and how much is just tidying.\n');
r('Math.hypot(hw, hl)','hyp(hw, hl)');s=s.replace(/Math\.hypot\((\w+(?: - [\w.]+)?), ([^,()]+)\)/g,'hyp($1, $2)').replace(/Math\.hypot\(([^()]+)\)/g,(m,a)=>a.split(',').length===2?`hyp(${a})`:m);
r('Math.hypot(x - e[0], y - e[1], z - e[2])','Math.sqrt((x - e[0]) * (x - e[0]) + (y - e[1]) * (y - e[1]) + (z - e[2]) * (z - e[2]))');
r('let seed = 409;','const hyp = (x, y) => Math.sqrt(x * x + y * y); let seed = 409;');
// the table: numbers in one array, things in another, the list of who's near gets reused
const i0=s.indexOf('  const ahash = new Map()'),i1=s.indexOf('  const cells = new Map()');
s=s.slice(0,i0)+`  const AC = 16, all = [], gx0 = Math.floor(W.at[0] / AC) - 64, gy0 = Math.floor(W.at[1] / AC) - 64, first = new Int32Array(128 * 128 + 1); let ids = new Int32Array(0), at = new Int32Array(0);
  const cell = (x, y) => clamp(Math.floor(x / AC) - gx0, 0, 127) * 128 + clamp(Math.floor(y / AC) - gy0, 0, 127);
  function rehash() { if (!all.length) { for (const a of cars) all.push(a); for (const p of people) all.push(p); ids = new Int32Array(all.length); at = new Int32Array(all.length); } first.fill(0); const n = all.length; for (let i = 0; i < n; i++) first[(at[i] = cell(all[i].x, all[i].y)) + 1]++; for (let i = 0; i < 16384; i++) first[i + 1] += first[i]; for (let i = 0; i < n; i++) ids[first[at[i]]++] = i; for (let i = 16384; i > 0; i--) first[i] = first[i - 1]; first[0] = 0; }
  const pool = [[], [], [], []]; let turn = 0;
  function near(x, y, rad) { const out = pool[turn = turn + 1 & 3]; let c = 0; const a0 = clamp(Math.floor((x - rad) / AC) - gx0, 0, 127), a1 = clamp(Math.floor((x + rad) / AC) - gx0, 0, 127), b0 = clamp(Math.floor((y - rad) / AC) - gy0, 0, 127), b1 = clamp(Math.floor((y + rad) / AC) - gy0, 0, 127); for (let i = a0; i <= a1; i++) for (let k = first[i * 128 + b0], e = first[i * 128 + b1 + 1]; k < e; k++) out[c++] = all[ids[k]]; out.length = c; return out; }
`+s.slice(i1);
r('W = { s0, n, x: [], y: [], hx: [], hy: [] }; let i = a.pi;','W = SW; W.s0 = s0; W.n = n; let i = a.pi;');r('  function swath(','  const SW = { s0: 0, n: 0, x: new Float64Array(70), y: new Float64Array(70), hx: new Float64Array(70), hy: new Float64Array(70) };\n  function swath(');
r('W.x.push(q.x - q.hy * sh); W.y.push(q.y + q.hx * sh); W.hx.push(q.hx); W.hy.push(q.hy);','W.x[k] = q.x - q.hy * sh; W.y[k] = q.y + q.hx * sh; W.hx[k] = q.hx; W.hy[k] = q.hy;');
r('const sh = a.sh * Math.exp(-Math.max(0, s - a.s) / 14);','const sh = a.sh ? a.sh * Math.exp(-Math.max(0, s - a.s) / 14) : 0;');
r('(W.x[i] - o.x) ** 2 + (W.y[i] - o.y) ** 2','(W.x[i] - o.x) * (W.x[i] - o.x) + (W.y[i] - o.y) * (W.y[i] - o.y)');
// only copy what driving changes
const f='x y z a v tk s sh shv wheel acc nose pitch roll stuck skipT pi lead'.split(' ');
r('for (const k in a) was[k] = a[k];',f.map(k=>`was.${k} = a.${k};`).join(' ')+' was.len = a.len; was.wid = a.wid;');r('Object.assign(a, was);',f.map(k=>`a.${k} = was.${k};`).join(' '));
r('const cs = all.filter(o => !o.isPed && Math.abs(o.z - p.z) < 1.6), es = solids(p.x, p.y, 1);','const cs = CS; cs.length = 0; for (const o of list) if (!o.isPed && Math.abs(o.z - p.z) < 1.6) cs.push(o); for (const e of solids(p.x, p.y, 1)) cs.push(e);');r('const all = near(p.x, p.y, 7); for (const o of all)','const list = near(p.x, p.y, 7); for (const o of list)');r('for (const o of [...cs, ...es])','for (const o of cs)');r('  function around(','  const CS = [];\n  function around(');
r('[[A.c, A.s], [-A.s, A.c], [B.c, B.s], [-B.s, B.c]]) {','AX) {');s=s.replace('for (const [x, y] of AX) {','for (let i = 0; i < 4; i++) { const x = i === 0 ? A.c : i === 1 ? -A.s : i === 2 ? B.c : -B.s, y = i === 0 ? A.s : i === 1 ? A.c : i === 2 ? B.s : B.c;');
fs.writeFileSync('think-tidy.js',s);
