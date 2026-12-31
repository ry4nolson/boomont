// monica on the holidays, and a few more things she says. the recordings are web/voices/spare, loaded after the title's up so nobody waits on them.
// ryan had these made by hand and they can't be redone: that voice went away after december 31, 2026. so don't change the words. tools/voices.js doesn't know about them and leaves them alone.
// the rest of the batch is saved outside the repo for later jobs.
"use strict";
const HOLIDAYS = window.HOLIDAYS = (() => {
  // what she says, and which recording it is. captions are the same words
  const DAYS = {
    newyear: [50, "happy new year, y'all. whatever you shoot up is coming back down."], mlk: [53, "it's martin luther king day, y'all. be good to each other."], groundhog: [54, "happy groundhog day, hon. it's going to be hot either way."],
    lunar: [55, "happy lunar new year, y'all."], valentine: [56, "happy valentine's day. call somebody you love. not me, hon. i'm working."], presidents: [57, "happy presidents' day, y'all. the bank's closed."],
    mardi: [58, "happy mardi gras, y'all. quit throwing beads at the units."], ash: [59, "it's ash wednesday, y'all. be kind today."], texas: [60, "happy texas independence day, y'all."],
    patrick: [61, "happy saint patrick's day. if you're drinking, you're not driving."], ramadan: [62, "ramadan mubarak, y'all."], eid: [63, "eid mubarak, y'all."], holi: [64, "happy holi, y'all."],
    fools: [65, "it's april fools' day. please don't call me with one."], passover: [66, "happy passover, y'all."], goodfriday: [67, "it's good friday, y'all. take it easy out there."], easter: [68, "happy easter, y'all."],
    jacinto: [69, "happy san jacinto day, y'all."], earth: [70, "happy earth day, y'all. pick something up."], cinco: [71, "happy cinco de mayo, y'all. get a ride home."], vesak: [72, "happy vesak, y'all."],
    mother: [73, "happy mother's day. call your mama."], memorial: [74, "it's memorial day. we remember the ones who didn't come home."], juneteenth: [75, "happy juneteenth, y'all. it started right here in texas."],
    father: [76, "happy father's day. call your daddy."], fourth: [77, "happy fourth of july, y'all. watch your fingers."], labor: [78, "happy labor day, y'all. some of us are working it."],
    rosh: [79, "happy rosh hashanah, y'all."], yom: [80, "it's yom kippur. an easy fast to everybody keeping it."], nomail: [81, "it's a holiday, hon. no mail today."], diwali: [82, "happy diwali, y'all."],
    halloween: [83, "happy halloween, y'all. slow down. there's kids everywhere."], dead: [84, "it's day of the dead, y'all. thinking about the ones we miss."], veterans: [85, "it's veterans day. if you served, thank you."],
    thanks: [86, "happy thanksgiving, y'all. please don't fry a frozen turkey."], friday: [87, "it's black friday. stay away from the mall if you can."], hanukkah: [88, "happy hanukkah, y'all."],
    season: [51, "happy holidays, y'all."], eve: [89, "it's christmas eve, y'all. get home to your people."], xmas: [49, "merry christmas, y'all."], kwanzaa: [90, "happy kwanzaa, y'all."], nye: [52, "it's new year's eve, y'all. if you've been drinking, let somebody else drive."],
  };
  const TALK = {
    almost: [20, "you're almost there, hon."], slow: [24, "slow down, hon. they'd rather have you late."], again: [27, "that didn't go how we wanted. you want to try it again?"], fine: [28, "it's all right, hon. nobody got hurt. i checked."],
    look: [32, "if you're still out, there's something going on. i can't explain it. go look."], eye: [35, "all units, keep an eye out."], good: [37, "all units, y'all are doing good. keep it up."],
    morning: [46, "good morning, y'all. be careful out there."], late: [47, "it's late. if you don't have to be out there, go home."], hot: [48, "it's hot out there. drink some water. that's not a suggestion."],
  };
  const M = LINES.M, one = q => [[M, q[1]]], clips = {}; for (const [n, t] of [...Object.values(DAYS), ...Object.values(TALK)]) clips[`${M}: ${t}`] = `spare/${n}.mp3`;

  // ---------------------------------------------------------------- what day is it. your own clock, not the game's
  const FIXED = { "1/1": "newyear", "2/2": "groundhog", "2/14": "valentine", "3/2": "texas", "3/17": "patrick", "4/1": "fools", "4/21": "jacinto", "4/22": "earth", "5/5": "cinco", "6/19": "juneteenth", "7/4": "fourth", "10/31": "halloween", "11/2": "dead", "11/11": "veterans",
    "12/18": "season", "12/19": "season", "12/20": "season", "12/21": "season", "12/22": "season", "12/23": "season", "12/24": "eve", "12/25": "xmas", "12/26": "kwanzaa", "12/31": "nye" };
  // month, which one, weekday. -1 is the last one
  const NTH = [[1, 3, 1, "mlk"], [2, 3, 1, "presidents"], [5, 2, 0, "mother"], [5, -1, 1, "memorial"], [6, 3, 0, "father"], [9, 1, 1, "labor"], [10, 2, 1, "nomail"], [11, 4, 4, "thanks"]];
  // days from easter
  const EASTER = { [-47]: "mardi", [-46]: "ash", [-2]: "goodfriday", 0: "easter" };
  // these go by the moon and browsers either don't know them or get them wrong. good through 2035, then somebody has to add more
  const MOON = { lunar: "2027/2/6 2028/1/26 2029/2/13 2030/2/3 2031/1/23 2032/2/11 2033/1/31 2034/2/19 2035/2/8", holi: "2027/3/22 2028/3/11 2029/3/1 2030/3/20 2031/3/9 2032/3/27 2033/3/16 2034/3/5 2035/3/24",
    vesak: "2027/5/20 2028/5/8 2029/5/27 2030/5/17 2031/5/7 2032/5/25 2033/5/14 2034/5/3 2035/5/22", diwali: "2027/10/29 2028/10/17 2029/11/5 2030/10/26 2031/11/14 2032/11/2 2033/10/22 2034/11/10 2035/10/30" };
  const HEBREW = { "15 nisan": "passover", "1 tishri": "rosh", "10 tishri": "yom", "25 kislev": "hanukkah" }, ISLAMIC = { "9/1": "ramadan", "9/2": "ramadan", "10/1": "eid", "10/2": "eid", "12/10": "eid", "12/11": "eid" };
  function easter(y) { const a = y % 19, b = y / 100 | 0, c = y % 100, h = (19 * a + b - (b >> 2) - ((b - ((b + 8) / 25 | 0) + 1) / 3 | 0) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * (c >> 2) - h - c % 4) % 7, n = h + l - 7 * ((a + 11 * h + 22 * l) / 451 | 0) + 114; return Date.UTC(y, (n / 31 | 0) - 1, n % 31 + 1); }
  function parts(cal, d, month) { try { const f = new Intl.DateTimeFormat("en-u-ca-" + cal, { day: "numeric", month, timeZone: "UTC" }); if (!f.resolvedOptions().calendar.startsWith(cal.split("-")[0])) return {}; return Object.fromEntries(f.formatToParts(d).map(p => [p.type, p.value])); } catch (e) { return {}; } }
  function on(now = new Date()) {
    const y = now.getFullYear(), m = now.getMonth() + 1, d = now.getDate(), w = now.getDay(), t = Date.UTC(y, m - 1, d), noon = new Date(t + 432e5), out = [], add = k => { if (k && !out.includes(k)) out.push(k); };
    add(FIXED[`${m}/${d}`]); for (const [mo, n, wd, k] of NTH) if (m === mo && w === wd && (n < 0 ? d + 7 > new Date(y, m, 0).getDate() : Math.ceil(d / 7) === n)) add(k);
    if (m === 11 && w === 5 && d > 22 && d < 30) add("friday"); add(EASTER[Math.round((t - easter(y)) / 864e5)]); for (const k in MOON) if (MOON[k].split(" ").includes(`${y}/${m}/${d}`)) add(k);
    const h = parts("hebrew", noon, "long"), i = parts("islamic-umalqura", noon, "numeric"); add(HEBREW[`${h.day} ${h.month}`.toLowerCase()]); add(ISLAMIC[`${i.month}/${i.day}`]); return out;
  }

  // ---------------------------------------------------------------- when she says it
  // each holiday once on its day, a little while after you start driving, whatever's on the radio. after that it can come up again on the scanner, ten minutes apart at least
  const KEY = "gtb-holiday", stamp = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }; let had = null, drove = 0, rest = 0, hold = 0, look = 0, today = [], day = "";
  const heard = () => { if (had && had[0] === day) return had; try { had = (localStorage.getItem(KEY) || "").split(" "); } catch (e) { had = []; } if (had[0] !== day) had = [day]; return had; };
  const mark = k => { heard().push(k); try { localStorage.setItem(KEY, had.join(" ")); } catch (e) { } };
  const clear = () => GAME.S.state === "play" && !DEMO.on && !STRESS.on && !MISSIONS.cur && !MAIN.busy() && !GAME.S.stars && !GAME.S.dead && !GAME.S.busted && car !== player && !NUDGE.line;
  const said = new Set(), once = (k, now) => { if (said.has(k) || hold > 0) return; said.add(k); hold = 7; MONICA.say(one(TALK[k]), now); };
  // the scanner asks this first every time there's room for a call. nothing back means the regular calls
  function pick() {
    if (Math.random() > 0.16) return null; const h = env.hour, l = rest > 0 ? [] : today.filter(k => heard().includes(k)).map(k => DAYS[k]), add = k => { if (!said.has(k)) l.push(TALK[k]); }; add("eye"); add("good"); if (h > 5.5 && h < 9.5) add("morning"); if (h > 22.5 || h < 3) add("late");
    if (h > 12 && h < 17 && env.rain < 0.1 && new Date().getMonth() > 3 && new Date().getMonth() < 9) add("hot"); if (!l.length) return null; const q = l[Math.random() * l.length | 0]; for (const k in TALK) if (TALK[k] === q) return said.add(k), one(q); rest = 600; return one(q);
  }
  // porch gator, and she'll cut off the scanner for it: she can see you flying, she tells you when you're close, and she's nice about it if you blow it
  let job = null, oops = 0;
  function gator() {
    const m = MISSIONS.cur, S = GAME.S; if (m && m.d.id === "gator") {
      if (m !== job) { job = m; job.fast = 0; } const g = m.items.find(i => i.k === "gator"), to = MISSIONS.target; if (!g || !g.on || car !== m.vital) return;
      if (Math.hypot(car.vx, car.vy) > 31) { if (++m.fast > 3) once("slow", true); } else { m.fast = 0; if (to && m.t > 0 && Math.hypot(to.x - car.x, to.y - car.y) < 130) once("almost", true); } return;
    }
    if (job && !m) { const lost = !S.dead && !S.busted && MISSIONS.again() && MISSIONS.last.id === "gator"; job = null; if (lost) oops = 5; }
    if (oops > 0 && --oops === 0 && !m && !S.dead && !S.busted && !S.stars) once(said.has("again") ? "fine" : "again", true);
  }
  function tick() {
    if (day !== stamp()) { day = stamp(); today = on(); } rest--; hold--; gator(); if (!clear()) return; drove++; if (MONICA.busy) return; const a = ALIENS.ship; if (a && !a.hello && a.mode !== "out" && drove > 5) return once("look");
    if (drove < 25) return; const k = today.find(k => !heard().includes(k)); if (k) { mark(k); drove = -60; rest = 600; MONICA.say(one(DAYS[k])); }
  }
  hooks.step.push(dt => { if ((look += dt) >= 1) { look = 0; tick(); } }); MONICA.learn(clips, pick);
  return { on, DAYS, TALK, clips, get today() { return today; }, set today(l) { today = l; day = stamp(); } };
})();
