// the aerial photo. it colors the ground, the big roofs and nothing else directly; tree spots, roof colors, road tone and
// driveways were measured from it (and from the lidar) ahead of time by tools/real.py.
// near you there's one 2048 texture that wraps like a globe: tiles get swapped in as you drive, nothing ever gets copied over.
"use strict";
const PHOTO = (() => {
  const T = 384, N = 4, PX = 512, PK = 4;        // meters per tile, tiles across the texture, pixels per tile, tiles per file side
  let rd = null, tex = null, real = null, busy = 0, want = null, rect = null; const slots = new Array(N * N).fill(""), queue = [], blobs = new Map(), blank = new Uint8Array(PX * PX * 4); let blankT = null, bits = null;
  const inflate = async b64 => { const raw = unpack64(b64); return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer()); };
  async function load() {                        // the small stuff, once, at boot
    try {
      const j = await (await LOAD.get("real.json")).json(); j.packs = new Set(j.packs); bits = await inflate(j.pave.d); j.treeB = await inflate(j.trees.d);
      if (j.trees.p) { const a = j.treeB, N = a.length / 3, b = j.treeB = new Uint8Array(a.length); let o = 0; for (const [, n] of j.trees.i) for (let k = 0, x = 0; k < n; k++, o++) { b[o * 3] = x += a[o]; b[o * 3 + 1] = a[N + o]; b[o * 3 + 2] = a[2 * N + o]; } }      // tools/canopy.py packs it this way, it's smaller
      if (j.canopy) { const { w, h } = j.canopy, a = await inflate(j.canopy.d), b = j.leaf = new Uint8Array((w + 2) * (h + 2)), W = w + 2; for (let y = 0, k = 0; y < h; y++) for (let x = 0, q = W + 1 + y * W; x < w; x++, k++, q++) b[q] = a[k >> 3] >> 7 - (k & 7) & 1 ^ (b[q - 1] + b[q - W] + b[q - W - 1] >= 2); }
      const off = new Map(); let o = 0; for (const [k, n] of j.trees.i) { off.set(k, [o, n]); o += n * 3; } j.treeI = off; real = j;
    } catch (e) { console.warn("no aerial photo", e); real = null; }
  }
  async function init(renderer) {
    if (!real) return; rd = renderer; tex = new THREE.DataTexture(new Uint8Array(N * N * PX * PX * 4), N * PX, N * PX, THREE.RGBAFormat); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.anisotropy = Math.min(4, FIT.slant); tex.needsUpdate = true; tex.onUpdate = () => { tex.onUpdate = null; tex.image.data = null; };      // it starts out blank and the tiles go straight to the graphics chip, so there's no reason to hang on to 16 mb of nothing
    blankT = new THREE.DataTexture(blank, PX, PX, THREE.RGBAFormat); U.uPh.value = tex; U.uPhS.value = N * T;
    const f = real.far; U.uFarB.value.set(f.x, f.y, f.w, f.h);
    try { const im = await createImageBitmap(await (await LOAD.get("far.webp")).blob(), { colorSpaceConversion: "none" }), t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = Math.min(4, FIT.slant); t.needsUpdate = true; U.uFar.value = t; U.uPhOn.value = 1; } catch (e) { console.warn("no far photo", e); }
  }
  async function pack(key, tiles) {
    busy++;
    try {
      let b = blobs.get(key); if (!b) { b = await (await LOAD.get("p/" + key + ".webp")).blob(); blobs.set(key, b); if (blobs.size > 10) blobs.delete(blobs.keys().next().value); }
      const im = await createImageBitmap(b, { premultiplyAlpha: "none", colorSpaceConversion: "none" }), pi = +key.split("_")[0], pj = +key.split("_")[1];
      for (const [i, j] of tiles) queue.push({ i, j, im: await createImageBitmap(im, (i - pi * PK) * PX, (j - pj * PK) * PX, PX, PX, { premultiplyAlpha: "none", colorSpaceConversion: "none" }) }); im.close();
    } catch (e) { console.warn("photo tile", key, e); for (const [i, j] of tiles) queue.push({ i, j, im: null }); }
    busy--;
  }
  const V = new THREE.Vector2();
  function update(x, y) {
    if (!tex) return; const i0 = Math.round((x - real.x) / T) - N / 2, j0 = Math.round((y - real.y) / T) - N / 2, r = [real.x + i0 * T, real.y + j0 * T, real.x + (i0 + N) * T, real.y + (j0 + N) * T];
    if (!want || want[0] !== i0 || want[1] !== j0) {
      want = [i0, j0]; if (rect) rect = [Math.max(r[0], rect[0]), Math.max(r[1], rect[1]), Math.min(r[2], rect[2]), Math.min(r[3], rect[3])]; if (!rect || rect[2] <= rect[0] || rect[3] <= rect[1]) rect = [0, 0, 0, 0];
      const by = new Map(); for (let i = i0; i < i0 + N; i++) for (let j = j0; j < j0 + N; j++) { const s = (j & N - 1) * N + (i & N - 1), k = i + "," + j; if (slots[s] === k) continue; slots[s] = k; const p = Math.floor(i / PK) + "_" + Math.floor(j / PK); if (real.packs.has(p)) { if (!by.has(p)) by.set(p, []); by.get(p).push([i, j]); } else queue.push({ i, j, im: null }); }
      for (const [k, l] of by) pack(k, l);
    }
    const q = queue.shift(); if (q) { const s = (q.j & N - 1) * N + (q.i & N - 1); if (slots[s] === q.i + "," + q.j) { let src = blankT; if (q.im) { src = new THREE.Texture(q.im); src.flipY = false; } rd.copyTextureToTexture(V.set((q.i & N - 1) * PX, (q.j & N - 1) * PX), src, tex, 0); } if (q.im) q.im.close(); }
    else if (!busy) rect = r;
    U.uPhR.value.set(rect[0], rect[1], rect[2], rect[3]);
  }
  // did the photo get this far? the towns past the edge of boomont don't have one
  const has = (x, y) => !!real && x >= real.pave.x && y >= real.pave.y && x < real.pave.x + real.pave.w * real.pave.c && y < real.pave.y + real.pave.h * real.pave.c;
  // is this spot paved? 3 m grid, one bit each
  function paved(x, y) { const p = real.pave, c = (x - p.x) / p.c | 0, r = (y - p.y) / p.c | 0; if (c < 0 || r < 0 || c >= p.w || r >= p.h) return 0; const i = r * p.w + c; return bits[i >> 3] >> (7 - (i & 7)) & 1; }
  // every tree in a block: [kind, x, y, height]. kinds are oak, pine
  function trees(i, j, CH) { const e = real.treeI.get(i + "," + j), l = []; if (!e) return l; for (let k = 0, o = e[0]; k < e[1]; k++, o += 3) { const h = real.treeB[o + 2]; l.push([h & 1 ? "pine" : "oak", (i + (real.treeB[o] + 0.5) / 256) * CH, (j + (real.treeB[o + 1] + 0.5) / 256) * CH, 2.5 + (h >> 1) * 0.3]); } return l; }
  // every square that's mostly leaves from the air, with its middle in this block: [x, y, how many of the 8 around it are too]. tools/canopy.py finds them
  function leafy(i, j, CH) {
    const l = []; if (!real || !real.leaf) return l; const { c, w, h } = real.canopy, W = w + 2, b = real.leaf, at = (v, o) => Math.ceil((v - o) / c - 0.5);
    for (let y = Math.max(0, at(j * CH, real.y)); y < Math.min(h, at(j * CH + CH, real.y)); y++) for (let x = Math.max(0, at(i * CH, real.x)); x < Math.min(w, at(i * CH + CH, real.x)); x++) { const q = W + 1 + y * W + x; if (b[q]) l.push([real.x + (x + 0.5) * c, real.y + (y + 0.5) * c, b[q - 1] + b[q + 1] + b[q - W] + b[q + W] + b[q - W - 1] + b[q - W + 1] + b[q + W - 1] + b[q + W + 1]]); }
    return l;
  }
  return { load, init, update, paved, trees, leafy, has, get on() { return !!real; }, get idle() { return !busy && !queue.length; } };
})();
