// Lantern Lake — game logic: cast power, depth reading, hook window,
// tension fight with surges, catch counting, log, shop, dusk-to-night clock.
// Controls: hold/release SPACE or mouse to cast and reel, W/S depth,
// 1/2/3 fishing spots, B shop, M sound. Spots, time and depth pick the fish.
import { SPOTS, SPECIES, GEAR, speciesFor, rollWeight, coinValue } from './data.js';
import { render, W, H } from './render.js';
import { initAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const DEMO = params.get('scene'); // deterministic screenshot scenes of the real game

const S = {
  t: 0, hour: 18.6, spot: 0, phase: 'idle', // idle|charge|cast|wait|bite|fight|caught
  power: 0, depth: 0.45, bobber: null, fish: null, lineTarget: null,
  tension: 0, surge: false, reeling: false, holding: false,
  catches: 0, coins: 25, dayWorth: 0, log: [], gear: { rod: 0, line: 0, lure: 0 },
  message: '', subMessage: '', messageUntil: 0, catchCard: null, shopOpen: false,
  shadows: [], ripples: [], spray: [], jumper: null,
  waitTimer: 0, biteTimer: 0, castAnim: null, soundOn: true, nextJump: 4,
};
let rand = Math.random;
const DOCK_TIP = { x: 446, y: 312 }; // matches render rod tip at rest

function say(msg, sub = '', secs = 3.2) {
  S.message = msg; S.subMessage = sub; S.messageUntil = S.t + secs;
}
function ripple(x, y, max = 60) { S.ripples.push({ x, y, k: 0, max }); }
function sprayBurst(x, y, n = 16) {
  for (let i = 0; i < n; i++) S.spray.push({
    x: x + (rand() - 0.5) * 90, y: y - rand() * 26,
    vx: (rand() - 0.5) * 190, vy: -120 - rand() * 210, r: 2.5 + rand() * 4.5, k: 0,
  });
}
// ambient species shadows cruising the lake (what you read before casting)
function seedShadows() {
  S.shadows = SPECIES.map((sp, i) => ({
    name: sp.name, long: !!sp.long, size: 40 + i * 6,
    x: 430 + i * 135, y: 486 + (i % 3) * 62, dir: i % 2 ? -1 : 1, p: i * 1.7,
    speed: 14 + i * 3,
  }));
}
seedShadows();

function startCharge() {
  if (S.shopOpen || S.catchCard) return;
  if (S.phase === 'idle') { S.phase = 'charge'; S.power = 0; }
  else if (S.phase === 'bite') hookFish();
}
function releaseCast() {
  if (S.phase !== 'charge') return;
  const rodBonus = S.gear.rod * 0.07;
  const reach = 0.24 + S.power * (0.52 + rodBonus);
  const tx = Math.min(0.94, SPOTS[S.spot].castX - 0.16 + reach) * W;
  const ty = 492 + S.depth * 118 + (rand() - 0.5) * 14;
  S.castAnim = { k: 0, from: { ...DOCK_TIP }, to: { x: tx, y: ty } };
  S.phase = 'cast'; sfx.cast();
}
function landBobber() {
  const { to } = S.castAnim;
  S.bobber = { ...to }; S.lineTarget = S.bobber; S.castAnim = null;
  S.phase = 'wait';
  S.waitTimer = Math.max(1.1, 3.4 - S.gear.lure * 0.7) * (0.55 + rand());
  S.pending = speciesFor(SPOTS[S.spot].id, S.depth, S.hour, S.gear.lure, rand);
  ripple(to.x, to.y + 6, 74); ripple(to.x, to.y + 6, 44);
  sfx.plop();
  say('', `${SPOTS[S.spot].hint} — watch the bobber, depth ${S.depth < 0.34 ? 'shallow' : S.depth < 0.67 ? 'mid' : 'deep'}`, 2.6);
}
function startBite() {
  S.phase = 'bite'; S.biteTimer = 1.15 + S.gear.lure * 0.12;
  ripple(S.bobber.x, S.bobber.y + 6, 90); sprayBurst(S.bobber.x, S.bobber.y, 10);
  sfx.bite();
}
function hookFish() {
  const sp = S.pending || SPECIES[0];
  const kg = rollWeight(sp, rand);
  S.fish = { sp, kg, x: S.bobber.x, y: S.bobber.y - 6, dist: 0.82, surgeIn: 1.4 + rand() * 1.6, surgeFor: 0 };
  S.phase = 'fight'; S.tension = 0.34; S.surge = false;
  S.lineTarget = { x: S.fish.x - 40, y: S.fish.y - 18 };
  sprayBurst(S.fish.x, S.fish.y, 26); ripple(S.fish.x, S.fish.y + 14, 120);
  sfx.hook(); sfx.splash(); sfx.reelStart();
  say('HOOKED!', `Something ${kg > 2 ? 'heavy' : 'lively'} — hold SPACE to reel, ease off when it surges`, 2.4);
}
function landFish() {
  const { sp, kg } = S.fish;
  const coins = coinValue(sp, kg);
  S.catches += 1; S.coins += coins; S.dayWorth += coins;
  S.log.push({ name: sp.name, kg, coins, color: sp.color });
  S.catchCard = { sp, kg, coins, rare: sp.rarity === 'Legendary', until: S.t + 3.6 };
  S.phase = 'caught'; S.fish = null; S.lineTarget = null; S.bobber = null;
  S.hour = Math.min(23.9, S.hour + 0.32);
  sfx.reelStop(); sfx.catchJingle(sp.rarity === 'Legendary' || sp.rarity === 'Rare'); sfx.coin();
  say('', '', 0);
}
function loseFish(reason) {
  S.phase = 'idle'; S.fish = null; S.lineTarget = null; S.bobber = null; S.surge = false;
  sfx.reelStop(); sfx.snap();
  say(reason, 'Cast again — read the shadows, mind the surge', 2.8);
}
function buy(i) {
  const gear = GEAR[i], lvl = S.gear[gear.id];
  if (lvl >= 3) { sfx.denied(); return; }
  const price = gear.prices[lvl + 1];
  if (S.coins < price) { sfx.denied(); say('Not enough coins', `Catch and sell more fish first`, 2); return; }
  S.coins -= price; S.gear[gear.id] += 1; sfx.buy();
  say(`${gear.levels[lvl + 1]} equipped!`, gear.desc, 2.4);
}

function update(dt) {
  S.t += dt;
  if (S.message && S.t > S.messageUntil) { S.message = ''; S.subMessage = ''; }
  if (S.catchCard && S.t > S.catchCard.until && !DEMO) { S.catchCard = null; S.phase = 'idle'; }
  // shadows cruise, bounce at shores
  for (const sh of S.shadows) {
    sh.x += sh.dir * sh.speed * dt;
    if (sh.x > 1180) sh.dir = -1; if (sh.x < 430) sh.dir = 1;
    sh.y += Math.sin(S.t * 0.9 + sh.p) * 6 * dt;
  }
  S.ripples = S.ripples.filter(r => (r.k += dt * 0.75) < 1);
  S.spray = S.spray.filter(p => {
    p.k += dt * 1.5; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 640 * dt;
    return p.k < 1;
  });
  // ambient jumping fish
  if (!S.jumper && S.t > S.nextJump) {
    S.jumper = { x: 560 + rand() * 560, y: 486 + rand() * 90, k: 0, sp: SPECIES[Math.floor(rand() * 4)] };
  }
  if (S.jumper) { S.jumper.k += dt * 0.85; if (S.jumper.k >= 1) { ripple(S.jumper.x + 90, S.jumper.y + 4, 56); S.jumper = null; S.nextJump = S.t + 3 + rand() * 5; } }

  if (S.phase === 'charge') S.power = Math.min(1, S.power + dt * 0.85);
  if (S.phase === 'cast' && S.castAnim) {
    const a = S.castAnim; a.k += dt * 1.5;
    const k = Math.min(1, a.k);
    S.bobber = {
      x: a.from.x + (a.to.x - a.from.x) * k,
      y: a.from.y + (a.to.y - a.from.y) * k - Math.sin(k * Math.PI) * 190,
    };
    S.lineTarget = S.bobber;
    if (a.k >= 1) landBobber();
  }
  if (S.phase === 'wait') {
    S.waitTimer -= dt;
    if (S.waitTimer < 0.55 && rand() < dt * 2.2) { ripple(S.bobber.x, S.bobber.y + 6, 40); sfx.nibble(); }
    if (S.waitTimer <= 0) startBite();
  }
  if (S.phase === 'bite') {
    S.biteTimer -= dt;
    if (rand() < dt * 6) ripple(S.bobber.x, S.bobber.y + 6, 64);
    if (S.biteTimer <= 0) loseFish('IT GOT AWAY…');
  }
  if (S.phase === 'fight' && S.fish) {
    const f = S.fish, sp = f.sp;
    f.surgeIn -= dt;
    if (f.surgeIn <= 0 && f.surgeFor <= 0) { f.surgeFor = 0.85 + rand() * 0.5; f.surgeIn = 1.6 + rand() * 1.8; sfx.splash(); }
    if (f.surgeFor > 0) f.surgeFor -= dt;
    S.surge = f.surgeFor > 0;
    S.reeling = S.holding;
    const rodCalm = 1 - S.gear.rod * 0.13, lineHold = 1 + S.gear.line * 0.16;
    if (S.holding) {
      S.tension += dt * (S.surge ? 0.85 : 0.34) * (0.55 + sp.fight) * rodCalm;
      f.dist -= dt * (S.surge ? 0.012 : 0.085) * (1.25 - sp.fight * 0.55);
    } else {
      S.tension -= dt * 0.5;
      f.dist += dt * (S.surge ? 0.05 : 0.008);
    }
    S.tension = Math.max(0.05, Math.min(1.08, S.tension));
    f.dist = Math.max(0, Math.min(1, f.dist));
    f.x = 470 + f.dist * 430 + Math.sin(S.t * 2.1) * 16;
    f.y = 548 - f.dist * 26 + Math.sin(S.t * 5.2) * 7;
    S.lineTarget = { x: f.x - 52, y: f.y - 22 };
    if (rand() < dt * (S.surge ? 26 : 9)) sprayBurst(f.x, f.y + 8, 3);
    if (rand() < dt * 3) ripple(f.x, f.y + 16, 80);
    sfx.reelSet(S.tension, S.holding);
    if (S.tension >= 1.05 / lineHold + 0.05) loseFish('LINE SNAPPED!');
    else if (f.dist <= 0.02) landFish();
  }
}

// ---------- input ----------
function press() { initAudio(); if (!S.holding) { S.holding = true; startCharge(); } }
function release() { S.holding = false; releaseCast(); }
addEventListener('keydown', e => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); press(); }
  else if (k >= '1' && k <= '3') { S.spot = +k - 1; say(SPOTS[S.spot].name, SPOTS[S.spot].hint, 2); initAudio(); }
  else if (k === 'w' || k === 'arrowup') S.depth = Math.max(0, S.depth - 0.14);
  else if (k === 's' || k === 'arrowdown') S.depth = Math.min(1, S.depth + 0.14);
  else if (k === 'b') { S.shopOpen = !S.shopOpen; initAudio(); }
  else if (k === 'q') buy(0); else if (k === 'e') buy(1); else if (k === 'r') buy(2);
  else if (k === 'm') { S.soundOn = !S.soundOn; }
});
addEventListener('keyup', e => { if (e.key === ' ') release(); });
canvas.addEventListener('mousedown', e => {
  initAudio();
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
  if (S.shopOpen) { S.shopOpen = false; return; }
  if (y > 86 && y < 130 && x < 610) { S.spot = Math.min(2, Math.floor(x / 196)); say(SPOTS[S.spot].name, SPOTS[S.spot].hint, 2); return; }
  press();
});
addEventListener('mouseup', release);
canvas.addEventListener('touchstart', e => { e.preventDefault(); press(); }, { passive: false });
canvas.addEventListener('touchend', e => { e.preventDefault(); release(); }, { passive: false });

// ---------- deterministic demo scenes (real render of the real game) ----------
function demoSetup() {
  let seed = 20261214;
  rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  S.t = 12.4; S.hour = 19.7; S.spot = 2; S.depth = 0.62;
  S.catches = 7; S.coins = 148; S.dayWorth = 212;
  S.gear = { rod: 1, line: 1, lure: 1 };
  S.log = [
    { name: 'Sun Perch', kg: 0.62, coins: 8, color: '#ffb03a' },
    { name: 'Mirror Carp', kg: 1.84, coins: 17, color: '#c98a4b' },
    { name: 'Reed Trout', kg: 0.95, coins: 21, color: '#5fb8a6' },
    { name: 'Dusk Pike', kg: 2.41, coins: 34, color: '#6f9e4f' },
    { name: 'Moon Catfish', kg: 3.9, coins: 52, color: '#5a6fae' },
  ];
  seedShadows();
  if (DEMO === 'fight') {
    S.phase = 'fight'; S.holding = true; S.reeling = true; S.tension = 0.58;
    S.fish = { sp: SPECIES[5], kg: 1.86, x: 838, y: 536, dist: 0.46, surgeIn: 9, surgeFor: 0 };
    S.lineTarget = { x: S.fish.x - 52, y: S.fish.y - 22 };
    sprayBurst(S.fish.x, S.fish.y, 30); ripple(S.fish.x, S.fish.y + 16, 130); ripple(S.fish.x, S.fish.y + 16, 84);
    S.jumper = { x: 560, y: 500, k: 0.45, sp: SPECIES[2] };
    say('HOOKED! LANTERN KOI!', 'Hold SPACE to reel — ease off when it surges', 99);
  } else if (DEMO === 'catch') {
    S.phase = 'caught'; S.catches = 8; S.coins = 238; S.dayWorth = 302;
    S.log.push({ name: 'Lantern Koi', kg: 1.86, coins: 90, color: '#ff7a4d' });
    S.catchCard = { sp: SPECIES[5], kg: 1.86, coins: 90, rare: true, until: 1e9 };
    S.jumper = { x: 980, y: 512, k: 0.5, sp: SPECIES[1] };
  } else if (DEMO === 'shop') {
    S.phase = 'idle'; S.shopOpen = true; S.hour = 20.8;
    S.bobber = null; S.jumper = { x: 880, y: 496, k: 0.4, sp: SPECIES[3] };
  } else if (DEMO === 'bite') {
    S.phase = 'bite'; S.spot = 1; S.hour = 18.9;
    S.bobber = { x: 812, y: 556 }; S.lineTarget = S.bobber;
    ripple(812, 562, 96); ripple(812, 562, 58); sprayBurst(812, 552, 14);
    S.jumper = { x: 1020, y: 500, k: 0.55, sp: SPECIES[0] };
    say('BITE AT REED SHALLOWS!', 'The shadow read was right — hook it now', 99);
  }
}
if (DEMO) demoSetup();
else say('LANTERN LAKE', 'Hold SPACE to charge your cast — spots, depth and dusk decide the fish', 4.5);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!DEMO) update(dt);
  else { S.t += dt * 0.25; S.ripples.forEach(r => r.k = Math.min(0.85, r.k + dt * 0.1)); }
  render(g, S);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
