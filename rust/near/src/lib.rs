//! who's near who. the game asks this thousands of times a frame, and most of the time the answer is nobody.
//! web/near.js copies everybody's spot in here, then asks before running the real code in bump.js, npc.js and traffic.js.
//! a no has to be right, because then the game skips the real check. a yes can be wrong, that only costs time.
//! so if one of those three changes how far it looks, change it here too. `node tools/nearcheck.js` catches it if you forget.
#![no_std]
use core::ptr::{addr_of, addr_of_mut};

#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! { core::arch::wasm32::unreachable() }

pub const MOST: usize = 2048; // cars and people. near.js sits out a step with more than that
const LINE: usize = 72; // spots along a car's way ahead, swath() in traffic.js stops at 70
const SLOTS: usize = 4096;
const CELL: f64 = 16.0; // same squares as npc.js
const HAIR: f64 = 1e-6;

/// one car or person. c and s are which way it points, hw and hl are half its size, wide is how much room somebody takes up.
/// dog_x and dog_y are nan with no dog
#[repr(C)]
#[derive(Clone, Copy)]
pub struct Body { x: f64, y: f64, z: f64, c: f64, s: f64, hw: f64, hl: f64, wide: f64, dog_x: f64, dog_y: f64, flags: f64 }
const PERSON: u32 = 1;
const GONE: u32 = 2;
const POKES: u32 = 4; // wheels that stick out past the car

#[derive(Clone, Copy)]
struct Square { key: i32, from: u32, len: u32 }
const EMPTY: Square = Square { key: 0, from: 0, len: 0 };

struct Town { body: [Body; MOST], order: [u16; MOST], at: [u16; MOST], squares: [Square; SLOTS]}
static mut TOWN: Town = Town { body: [Body { x: 0.0, y: 0.0, z: 0.0, c: 0.0, s: 0.0, hw: 0.0, hl: 0.0, wide: 0.0, dog_x: 0.0, dog_y: 0.0, flags: 0.0 }; MOST], order: [0; MOST], at: [0; MOST], squares: [EMPTY; SLOTS]};
static mut LINES: [[f64; 2]; LINE] = [[0.0; 2]; LINE];
static mut FOUND: [u32; MOST] = [0; MOST];
// one thread, and nothing in here hangs on to it past its own call
fn town() -> &'static Town { unsafe { &*addr_of!(TOWN) } }
fn town_mut() -> &'static mut Town { unsafe { &mut *addr_of_mut!(TOWN) } }

#[unsafe(no_mangle)] pub extern "C" fn most() -> usize { MOST }
#[unsafe(no_mangle)] pub extern "C" fn bodies() -> *const Body { town().body.as_ptr() }
#[unsafe(no_mangle)] pub extern "C" fn line() -> *const [f64; 2] { addr_of!(LINES).cast() }
#[unsafe(no_mangle)] pub extern "C" fn found() -> *const u32 { addr_of!(FOUND).cast() }

fn floor(v: f64) -> i32 { let i = v as i32; if (i as f64) > v { i - 1 } else { i } }
fn key(i: i32, j: i32) -> i32 { i.wrapping_mul(7919).wrapping_add(j) }
/// where a square is, or where it would go
fn slot(squares: &[Square; SLOTS], k: i32) -> usize {
    let mut n = (k as u32).wrapping_mul(0x9E37_79B1) as usize >> 20;
    while squares[n].len > 0 && squares[n].key != k { n = (n + 1) % SLOTS; }
    n
}

/// sorts everybody into squares, 0 to n. they stay in the square they started the step in, like in npc.js
#[unsafe(no_mangle)]
pub extern "C" fn sort(n: usize) {
    let t = town_mut(); let n = n.min(MOST);
    t.squares.fill(EMPTY);
    for i in 0..n { let b = &t.body[i]; let k = key(floor(b.x / CELL), floor(b.y / CELL)); let q = slot(&t.squares, k); t.squares[q].key = k; t.squares[q].len += 1; t.at[i] = q as u16; }
    let mut from = 0; for q in t.squares.iter_mut() { if q.len > 0 { q.from = from; from += q.len; } }
    let mut put = [0u16; SLOTS];
    for i in 0..n { let q = t.at[i] as usize; t.order[t.squares[q].from as usize + put[q] as usize] = i as u16; put[q] += 1; }
}

/// everybody in the squares this touches but me, in the order npc.js has them. stops when f says true
fn any(me: usize, x: f64, y: f64, rad: f64, mut f: impl FnMut(usize, &Body) -> bool) -> bool {
    let t = town();
    for i in floor((x - rad) / CELL)..=floor((x + rad) / CELL) { for j in floor((y - rad) / CELL)..=floor((y + rad) / CELL) {
        let q = t.squares[slot(&t.squares, key(i, j))];
        for &n in &t.order[q.from as usize..(q.from + q.len) as usize] { let n = n as usize; if n != me && f(n, &t.body[n]) { return true; } }
    } }
    false
}
impl Body { fn is(&self, k: u32) -> bool { self.flags as u32 & k != 0 } }

/// company() in bump.js: is another car close enough that one step could put them in each other? this one's exact
#[unsafe(no_mangle)]
pub extern "C" fn company(me: usize, x: f64, y: f64, z: f64) -> bool {
    let a = &town().body[me]; let r = a.hl + a.hw + 2.0;
    any(me, x, y, 11.0, |_, o| { if o.is(PERSON | GONE) || (o.z - z).abs() >= 4.0 { return false; } let d = r + o.hl + o.hw; let (dx, dy) = (o.x - x, o.y - y); dx * dx + dy * dy < d * d })
}

/// the end of hold() in bump.js: did that step leave it touching another car?
#[unsafe(no_mangle)]
pub extern "C" fn clash(me: usize, x: f64, y: f64, z: f64, c: f64, s: f64) -> bool {
    const TRIM: f64 = 0.04; let a = &town().body[me]; let (aw, al) = (a.hw - TRIM, a.hl - TRIM);
    any(me, x, y, 11.0, |_, o| {
        if o.is(PERSON | GONE) || (o.z - z).abs() > 2.0 { return false; }
        let (dx, dy, ow, ol) = (o.x - x, o.y - y, o.hw - TRIM, o.hl - TRIM); let (cos, sin) = ((c * o.c + s * o.s).abs(), (c * o.s - s * o.c).abs());
        let clear = |ux: f64, uy: f64, reach: f64| (dx * ux + dy * uy).abs() >= reach + HAIR;
        !(clear(c, s, aw + cos * ow + sin * ol) || clear(-s, c, al + sin * ow + cos * ol) || clear(o.c, o.s, ow + cos * aw + sin * al) || clear(-o.s, o.c, ol + sin * aw + cos * al))
    })
}

/// around() in bump.js: is this person up against anybody, or any car? r is how big around they are
#[unsafe(no_mangle)]
pub extern "C" fn crowded(me: usize, x: f64, y: f64, z: f64, r: f64) -> bool {
    any(me, x, y, 7.0, |_, o| {
        let (dx, dy, dz) = (x - o.x, y - o.y, (o.z - z).abs());
        if o.is(PERSON) { return dz < 1.0 && dx * dx + dy * dy < 0.4501 * 0.4501; }
        if dz >= 1.6 { return false; }
        if o.is(POKES) { let d = o.hw + o.hl + 2.0 + r; return dx * dx + dy * dy < d * d; }
        let (u, v) = (((dx * o.c + dy * o.s).abs() - o.hw).max(0.0), ((dy * o.c - dx * o.s).abs() - o.hl).max(0.0));
        u * u + v * v < (r + HAIR) * (r + HAIR)
    })
}

/// apart() and lookOut() in npc.js: which people, or people with dogs, come within `far` of touching this person? rad is how far the javascript looks.
/// they go in `found`, and it says how many
#[unsafe(no_mangle)]
pub extern "C" fn folks(me: usize, x: f64, y: f64, z: f64, rad: f64, far: f64) -> usize {
    let wide = town().body[me].wide; let found = unsafe { &mut *addr_of_mut!(FOUND) }; let mut count = 0;
    any(me, x, y, rad, |i, o| {
        if !o.is(PERSON) || (o.z - z).abs() >= 1.0 { return false; }
        let (dx, dy, d) = (x - o.x, y - o.y, far + 0.26 * (wide + o.wide) + HAIR); let (gx, gy, g) = (x - o.dog_x, y - o.dog_y, far + 0.45);
        if dx * dx + dy * dy < d * d || gx * gx + gy * gy < g * g { found[count] = i as u32; count += 1; }
        false
    });
    count
}

/// leader() in traffic.js: who's anywhere close to the way I'm headed? that's the first n spots in `line`. they go in `found`, and it says how many.
/// (hx, hy) is which way I'm pointed
#[unsafe(no_mangle)]
pub extern "C" fn ahead(me: usize, x: f64, y: f64, z: f64, hx: f64, hy: f64, len: f64, rad: f64, n: usize) -> usize {
    const WIDE: f64 = 60.0; const SIDE: f64 = 7.75; // a hair over the square root of WIDE
    let (line, found) = unsafe { (&(&*addr_of!(LINES))[..n.min(LINE)], &mut *addr_of_mut!(FOUND)) }; let mut count = 0;
    let (mut x0, mut x1, mut y0, mut y1) = (f64::MAX, f64::MIN, f64::MAX, f64::MIN); for p in line { x0 = x0.min(p[0]); x1 = x1.max(p[0]); y0 = y0.min(p[1]); y1 = y1.max(p[1]); }
    any(me, x, y, rad, |i, o| {
        if o.x < x0 - SIDE || o.x > x1 + SIDE || o.y < y0 - SIDE || o.y > y1 + SIDE || (o.z - z).abs() > 3.0 { return false; }
        let (dx, dy) = (o.x - x, o.y - y); if dx * hx + dy * hy < -len * 0.4 - HAIR && dx * dx + dy * dy > 200.0 + HAIR { return false; }
        let (mut best, mut k) = (1e9, 0); for (i, p) in line.iter().enumerate() { let (u, v) = (p[0] - o.x, p[1] - o.y); let q = u * u + v * v; if q < best { best = q; k = i; } }
        if best <= WIDE && k > 0 { found[count] = i as u32; count += 1; }
        false
    });
    count
}
