// Lantern Lake — all canvas painting: dusk sky, lake, dock, fisherman, fish, HUD.
// The scene is deliberately dense: sky, moon, mountains, pine shores, lantern
// reflections, species shadows under the surface, reeds and fireflies fill the
// frame, while status panels hug the top/bottom edges, out of the water.
import { SPOTS, GEAR } from './data.js';

export const W = 1280, H = 720;
const HORIZON = 428;

// deterministic pseudo-random for scenery so every frame agrees
function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const STARS = (() => { const r = rng(777); return Array.from({ length: 170 }, () => ({ x: r() * W, y: r() * 330, s: 0.8 + r() * 1.9, p: r() * 6.28 })); })();
const PINES_L = (() => { const r = rng(41); return Array.from({ length: 26 }, (_, i) => ({ x: i * 15 + r() * 10 - 20, h: 60 + r() * 95 })); })();
const PINES_R = (() => { const r = rng(97); return Array.from({ length: 30 }, (_, i) => ({ x: 830 + i * 16 + r() * 10, h: 55 + r() * 105 })); })();
const FLIES = (() => { const r = rng(1234); return Array.from({ length: 34 }, () => ({ x: r() * W, y: 300 + r() * 330, p: r() * 6.28, sp: 0.4 + r() * 0.9 })); })();

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) { return [0, 1, 2].map(i => Math.round(lerp(c1[i], c2[i], t))); }
function css(c, a = 1) { return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }
// night factor: 0 at 17:00 (golden dusk) -> 1 at 23:00 (deep night)
function nightF(hour) { return Math.min(1, Math.max(0, (hour - 17.4) / 5.2)); }

export function drawFish(g, x, y, size, sp, flip = 1, angle = 0, alpha = 1, plain = false) {
  g.save(); g.translate(x, y); g.rotate(angle); g.scale(flip, 1); g.globalAlpha = alpha;
  const L = size * (sp.long ? 1.5 : 1), B = size * 0.42;
  // tail
  g.fillStyle = sp.fin;
  g.beginPath(); g.moveTo(-L * 0.42, 0); g.lineTo(-L * 0.72, -B * 0.95); g.lineTo(-L * 0.62, 0); g.lineTo(-L * 0.72, B * 0.95); g.closePath(); g.fill();
  // body
  const grad = g.createLinearGradient(0, -B, 0, B);
  grad.addColorStop(0, sp.color); grad.addColorStop(0.55, sp.color); grad.addColorStop(1, sp.belly);
  g.fillStyle = grad;
  g.beginPath(); g.moveTo(-L * 0.5, 0);
  g.quadraticCurveTo(-L * 0.1, -B * 1.15, L * 0.34, -B * 0.55);
  g.quadraticCurveTo(L * 0.55, -B * 0.1, L * 0.55, 0);
  g.quadraticCurveTo(L * 0.55, B * 0.35, L * 0.3, B * 0.62);
  g.quadraticCurveTo(-L * 0.1, B * 1.1, -L * 0.5, 0); g.fill();
  // dorsal + side fin
  g.fillStyle = sp.fin;
  g.beginPath(); g.moveTo(-L * 0.18, -B * 0.8); g.quadraticCurveTo(L * 0.05, -B * 1.5, L * 0.24, -B * 0.62); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(L * 0.05, B * 0.25); g.quadraticCurveTo(-L * 0.12, B * 1.05, L * 0.22, B * 0.75); g.closePath(); g.fill();
  if (sp.spots2) { g.fillStyle = 'rgba(255,255,255,0.75)'; const r = rng(sp.name.length * 31);
    for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(-L * 0.35 + r() * L * 0.75, (r() - 0.5) * B * 1.1, 2.5 + r() * 4, 0, 6.29); g.fill(); } }
  if (plain) { g.restore(); return; }
  // gill + eye + mouth
  g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 2.5;
  g.beginPath(); g.arc(L * 0.3, 0, B * 0.62, -1.1, 1.1); g.stroke();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(L * 0.4, -B * 0.22, size * 0.075, 0, 6.29); g.fill();
  g.fillStyle = '#14202e'; g.beginPath(); g.arc(L * 0.42, -B * 0.22, size * 0.04, 0, 6.29); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 2.5;
  g.beginPath(); g.arc(L * 0.52, B * 0.12, size * 0.07, 0.4, 2.4); g.stroke();
  if (sp.whiskers) { g.strokeStyle = sp.belly; g.lineWidth = 2.5;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(L * 0.5, B * 0.2 * s);
      g.quadraticCurveTo(L * 0.78, B * 0.55 * s, L * 0.92, B * 0.15 * s); g.stroke(); } }
  g.restore();
}

function pine(g, x, baseY, h, color) {
  g.fillStyle = color;
  g.fillRect(x - 2.5, baseY - h * 0.18, 5, h * 0.18);
  for (let i = 0; i < 3; i++) {
    const wdt = h * (0.42 - i * 0.1), y0 = baseY - h * (0.12 + i * 0.27);
    g.beginPath(); g.moveTo(x - wdt / 2, y0); g.lineTo(x + wdt / 2, y0); g.lineTo(x, y0 - h * 0.42); g.closePath(); g.fill();
  }
}

function lantern(g, x, y, r, t, warm = '255,176,84') {
  const flick = 0.9 + 0.1 * Math.sin(t * 7 + x);
  const glow = g.createRadialGradient(x, y, 0, x, y, r * 4.2 * flick);
  glow.addColorStop(0, `rgba(${warm},0.55)`); glow.addColorStop(1, `rgba(${warm},0)`);
  g.fillStyle = glow; g.beginPath(); g.arc(x, y, r * 4.2 * flick, 0, 6.29); g.fill();
  g.fillStyle = '#3a2417'; g.fillRect(x - r * 0.55, y - r * 1.25, r * 1.1, r * 0.28);
  g.fillRect(x - r * 0.55, y + r * 0.98, r * 1.1, r * 0.28);
  const body = g.createRadialGradient(x, y, 0, x, y, r);
  body.addColorStop(0, '#fff6d8'); body.addColorStop(0.55, '#ffc46b'); body.addColorStop(1, '#f08a2e');
  g.fillStyle = body; g.beginPath(); g.ellipse(x, y, r * 0.78, r, 0, 0, 6.29); g.fill();
  g.strokeStyle = 'rgba(150,70,20,0.5)'; g.lineWidth = 1.4;
  for (const k of [-0.45, 0, 0.45]) { g.beginPath(); g.ellipse(x, y, Math.abs(k) * r + 2, r, 0, 0, 6.29); g.stroke(); }
}

function panel(g, x, y, w, h, fill = 'rgba(10,22,38,0.78)') {
  g.fillStyle = fill; g.strokeStyle = 'rgba(255,196,107,0.55)'; g.lineWidth = 1.6;
  g.beginPath(); g.roundRect(x, y, w, h, 12); g.fill(); g.stroke();
}
function text(g, str, x, y, size, color = '#fff7e8', align = 'left', weight = 700) {
  g.fillStyle = color; g.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  g.textAlign = align; g.textBaseline = 'middle'; g.fillText(str, x, y);
}

export function render(g, S) {
  const t = S.t, nf = nightF(S.hour);
  // ---------- sky ----------
  const sky = g.createLinearGradient(0, 0, 0, HORIZON);
  sky.addColorStop(0, css(mix([64, 84, 160], [8, 14, 44], nf)));
  sky.addColorStop(0.45, css(mix([150, 110, 170], [24, 30, 74], nf)));
  sky.addColorStop(0.78, css(mix([250, 150, 90], [70, 60, 110], nf)));
  sky.addColorStop(1, css(mix([255, 196, 110], [120, 92, 110], nf)));
  g.fillStyle = sky; g.fillRect(0, 0, W, HORIZON + 2);
  // stars fade in with night
  for (const st of STARS) {
    g.fillStyle = `rgba(255,250,230,${(0.15 + 0.85 * nf) * (0.55 + 0.45 * Math.sin(t * 2 + st.p))})`;
    g.beginPath(); g.arc(st.x, st.y, st.s, 0, 6.29); g.fill();
  }
  // moon + halo (rises as night falls)
  const moonX = 928, moonY = lerp(210, 108, nf);
  const halo = g.createRadialGradient(moonX, moonY, 10, moonX, moonY, 130);
  halo.addColorStop(0, `rgba(255,244,200,${0.35 + 0.4 * nf})`); halo.addColorStop(1, 'rgba(255,244,200,0)');
  g.fillStyle = halo; g.beginPath(); g.arc(moonX, moonY, 130, 0, 6.29); g.fill();
  g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(moonX, moonY, 40, 0, 6.29); g.fill();
  g.fillStyle = 'rgba(220,198,150,0.55)';
  for (const [cx, cy, cr] of [[-14, -8, 8], [12, 10, 6], [4, -18, 5], [-4, 16, 4]]) {
    g.beginPath(); g.arc(moonX + cx, moonY + cy, cr, 0, 6.29); g.fill();
  }
  // drifting dusk clouds
  g.fillStyle = css(mix([255, 170, 140], [40, 44, 84], nf), 0.34);
  const cr = rng(55);
  for (let i = 0; i < 7; i++) {
    const cx = ((cr() * 1400 + t * (4 + i)) % 1450) - 90, cy = 60 + cr() * 190, s = 46 + cr() * 70;
    for (const [ox, oy, os] of [[0, 0, 1], [-0.7, 0.16, 0.7], [0.7, 0.14, 0.75], [0.2, -0.22, 0.65]]) {
      g.beginPath(); g.ellipse(cx + ox * s, cy + oy * s, s * os, s * 0.3 * os, 0, 0, 6.29); g.fill();
    }
  }
  // ---------- mountains + pine shores ----------
  const ridge = (base, amp, seed, color) => {
    const r = rng(seed); g.fillStyle = color; g.beginPath(); g.moveTo(0, HORIZON);
    let x = 0; const pts = [];
    while (x < W) { const px = x + 90 + r() * 150, py = base - r() * amp; pts.push([px, py]); x = px; }
    g.lineTo(0, base - amp * 0.4);
    for (const [px, py] of pts) g.lineTo(px, py);
    g.lineTo(W, HORIZON); g.closePath(); g.fill();
    return pts;
  };
  ridge(360, 150, 9, css(mix([96, 84, 140], [26, 32, 66], nf)));
  ridge(408, 95, 21, css(mix([58, 74, 104], [16, 26, 52], nf)));
  const pineC = css(mix([26, 64, 58], [8, 24, 34], nf));
  for (const p of PINES_L) pine(g, p.x, HORIZON + 4, p.h, pineC);
  for (const p of PINES_R) pine(g, p.x, HORIZON + 4, p.h, pineC);
  // shore strip
  g.fillStyle = css(mix([40, 70, 66], [12, 30, 40], nf));
  g.fillRect(0, HORIZON - 6, W, 12);

  // ---------- lake ----------
  const lake = g.createLinearGradient(0, HORIZON, 0, H);
  lake.addColorStop(0, css(mix([240, 150, 96], [64, 66, 112], nf)));
  lake.addColorStop(0.18, css(mix([120, 110, 150], [30, 48, 92], nf)));
  lake.addColorStop(0.55, css(mix([44, 86, 128], [14, 36, 72], nf)));
  lake.addColorStop(1, css(mix([22, 58, 96], [8, 24, 54], nf)));
  g.fillStyle = lake; g.fillRect(0, HORIZON, W, H - HORIZON);
  // moon glitter path
  const mr = rng(313);
  for (let i = 0; i < 90; i++) {
    const yy = HORIZON + 8 + mr() * (H - HORIZON - 30);
    const spread = 14 + (yy - HORIZON) * 0.55;
    const xx = moonX + (mr() - 0.5) * spread * 2 + Math.sin(t * 2.4 + yy * 0.08) * 7;
    g.fillStyle = `rgba(255,240,190,${0.1 + 0.4 * nf * mr()})`;
    g.fillRect(xx, yy, 8 + mr() * 26, 2.4);
  }
  // lantern reflections (dock + boat)
  for (const lx of [96, 196, 296, 1150]) {
    for (let i = 0; i < 16; i++) {
      const yy = HORIZON + 26 + i * 15 + Math.sin(t * 3 + i) * 2;
      g.fillStyle = `rgba(255,176,84,${0.34 - i * 0.018})`;
      g.fillRect(lx - 16 + Math.sin(t * 2.2 + i * 1.7) * 9, yy, 32 - i, 3);
    }
  }
  // gentle wave sparkles across the whole lake
  const wr = rng(808);
  g.lineWidth = 2;
  for (let i = 0; i < 110; i++) {
    const xx = wr() * W, yy = HORIZON + 14 + wr() * (H - HORIZON - 40);
    const ph = Math.sin(t * 1.8 + xx * 0.02 + yy * 0.05);
    g.strokeStyle = `rgba(210,235,255,${0.05 + 0.13 * Math.max(0, ph)})`;
    g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + 16 + wr() * 30, yy); g.stroke();
  }
  // species shadows cruising under the surface
  for (const sh of S.shadows) {
    g.save(); g.globalAlpha = 0.22;
    drawFish(g, sh.x, sh.y, sh.size, { color: '#0d2c44', belly: '#0d2c44', fin: '#0a2438', name: sh.name, long: sh.long },
      sh.dir, Math.sin(t * 3 + sh.p) * 0.06, 1, true);
    g.restore();
  }
  // ambient jumping fish
  if (S.jumper) {
    const j = S.jumper, k = j.k;
    const jx = j.x + k * 90, jy = j.y - Math.sin(k * Math.PI) * 74;
    drawFish(g, jx, jy, 46, j.sp, 1, (k - 0.5) * 1.5);
    g.strokeStyle = 'rgba(220,245,255,0.7)'; g.lineWidth = 2.5;
    g.beginPath(); g.ellipse(j.x, j.y + 4, 12 + k * 40, 4 + k * 8, 0, 0, 6.29); g.stroke();
  }
  // ripples
  for (const rp of S.ripples) {
    g.strokeStyle = `rgba(225,248,255,${0.75 * (1 - rp.k)})`; g.lineWidth = 2.5;
    g.beginPath(); g.ellipse(rp.x, rp.y, 8 + rp.k * rp.max, (8 + rp.k * rp.max) * 0.3, 0, 0, 6.29); g.stroke();
  }

  // ---------- far boat with lantern (right shore) ----------
  const boatY = HORIZON + 34 + Math.sin(t * 1.3) * 3;
  g.fillStyle = '#4a2e1c';
  g.beginPath(); g.moveTo(1078, boatY); g.lineTo(1226, boatY); g.lineTo(1196, boatY + 30); g.lineTo(1104, boatY + 30); g.closePath(); g.fill();
  g.fillStyle = '#6b4429'; g.fillRect(1078, boatY - 7, 148, 9);
  g.strokeStyle = '#3a2417'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(1150, boatY - 4); g.lineTo(1150, boatY - 74); g.stroke();
  lantern(g, 1150, boatY - 86, 15, t);
  g.fillStyle = '#22303e'; // resting fisher silhouette in boat
  g.beginPath(); g.arc(1122, boatY - 34, 11, 0, 6.29); g.fill();
  g.fillRect(1112, boatY - 26, 20, 24);

  // ---------- dock + fisherman (left) ----------
  const dockY = 512;
  g.fillStyle = '#3d2716';
  for (const px of [40, 150, 262, 352]) g.fillRect(px, dockY + 8, 16, 150);
  for (let i = 0; i < 9; i++) {
    g.fillStyle = i % 2 ? '#7a5230' : '#8a5f38';
    g.fillRect(-6 + i * 46, dockY, 43, 15);
  }
  g.fillStyle = 'rgba(255,190,110,0.35)'; g.fillRect(-6, dockY, 420, 4);
  // crates, bucket, coiled rope on the dock
  g.fillStyle = '#96683c'; g.fillRect(30, dockY - 44, 48, 44); g.fillRect(38, dockY - 82, 40, 38);
  g.strokeStyle = '#5f3d20'; g.lineWidth = 3; g.strokeRect(30, dockY - 44, 48, 44); g.strokeRect(38, dockY - 82, 40, 38);
  g.fillStyle = '#2e7d8c'; g.beginPath(); g.moveTo(322, dockY - 34); g.lineTo(362, dockY - 34); g.lineTo(356, dockY); g.lineTo(328, dockY); g.closePath(); g.fill();
  g.strokeStyle = '#c9a86a'; g.lineWidth = 4;
  g.beginPath(); g.ellipse(120, dockY - 4, 26, 8, 0, 0, 6.29); g.stroke();
  g.beginPath(); g.ellipse(120, dockY - 9, 18, 6, 0, 0, 6.29); g.stroke();
  // lantern posts + string lights over the dock
  for (const px of [96, 196, 296]) {
    g.fillStyle = '#33200f'; g.fillRect(px - 4, dockY - 128, 8, 128);
    lantern(g, px, dockY - 146, 17, t);
  }
  g.strokeStyle = 'rgba(40,26,14,0.8)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(96, dockY - 160); g.quadraticCurveTo(196, dockY - 118, 296, dockY - 160); g.stroke();
  for (let i = 1; i < 8; i++) {
    const k = i / 8, bx = lerp(96, 296, k), by = lerp(dockY - 160, dockY - 160, k) + Math.sin(k * Math.PI) * 30;
    lantern(g, bx, by + 10, 7, t + i, i % 2 ? '255,140,90' : '140,220,255');
  }
  // fisherman: hat, coat, arms to rod grip
  const fx = 238, fy = dockY;
  const lean = S.phase === 'fight' ? -0.12 - S.tension * 0.16 : S.phase === 'charge' ? 0.14 : 0.03;
  g.save(); g.translate(fx, fy); g.rotate(lean);
  g.fillStyle = '#274b5c'; g.fillRect(-13, -58, 12, 58); g.fillRect(3, -58, 12, 58); // legs
  g.fillStyle = '#17303e'; g.fillRect(-16, -6, 17, 7); g.fillRect(2, -6, 17, 7); // boots
  const coat = g.createLinearGradient(0, -128, 0, -52);
  coat.addColorStop(0, '#e8a13c'); coat.addColorStop(1, '#c9742a');
  g.fillStyle = coat;
  g.beginPath(); g.moveTo(-19, -52); g.quadraticCurveTo(-23, -112, -12, -126);
  g.lineTo(15, -126); g.quadraticCurveTo(24, -100, 19, -52); g.closePath(); g.fill();
  g.fillStyle = '#f2c184'; g.beginPath(); g.arc(2, -140, 14, 0, 6.29); g.fill(); // head
  g.fillStyle = '#7a4a22'; // wide hat
  g.beginPath(); g.ellipse(2, -150, 27, 7, -0.06, 0, 6.29); g.fill();
  g.beginPath(); g.ellipse(2, -156, 15, 10, 0, Math.PI, 6.29); g.fill();
  g.strokeStyle = '#c9742a'; g.lineWidth = 11; g.lineCap = 'round'; // arms forward
  g.beginPath(); g.moveTo(10, -112); g.lineTo(38, -96); g.stroke();
  g.beginPath(); g.moveTo(8, -100); g.lineTo(30, -84); g.stroke();
  g.fillStyle = '#f2c184'; g.beginPath(); g.arc(39, -95, 6.5, 0, 6.29); g.fill();
  g.restore();
  // rod: bends with tension / cast charge; tip tracked for the line
  const grip = { x: fx + 40, y: fy - 96 };
  const bend = S.phase === 'fight' ? 26 + S.tension * 78 : S.phase === 'charge' ? -34 * S.power : S.phase === 'bite' ? 40 : 12;
  const tip = { x: grip.x + 168, y: grip.y - 118 + bend * 0.55 };
  g.strokeStyle = '#5a3a1e'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(grip.x - 26, grip.y + 16);
  g.quadraticCurveTo(grip.x + 86, grip.y - 96 + bend * 0.2, tip.x, tip.y); g.stroke();
  g.strokeStyle = '#8a5f38'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(grip.x + 60, grip.y - 72 + bend * 0.14);
  g.quadraticCurveTo(grip.x + 122, grip.y - 104 + bend * 0.36, tip.x, tip.y); g.stroke();
  g.fillStyle = '#d8b25c'; g.beginPath(); g.arc(grip.x + 6, grip.y + 8, 9, 0, 6.29); g.fill(); // reel
  g.fillStyle = '#8a6a2a'; g.beginPath(); g.arc(grip.x + 6, grip.y + 8, 4, 0, 6.29); g.fill();

  // ---------- line, bobber, fighting fish ----------
  const target = S.lineTarget; // {x,y} or null
  if (target) {
    const sag = S.phase === 'fight' ? 6 : 46;
    g.strokeStyle = 'rgba(240,250,255,0.92)'; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(tip.x, tip.y);
    g.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y); g.stroke();
  }
  if (S.phase === 'cast' && S.bobber) { // flying bobber + lure sparkle
    lantern(g, S.bobber.x, S.bobber.y, 6, t, '255,220,140');
  }
  if ((S.phase === 'wait' || S.phase === 'bite') && S.bobber) {
    const dip = S.phase === 'bite' ? 7 + Math.sin(t * 26) * 3 : Math.sin(t * 2.6) * 2.4;
    g.fillStyle = '#e8433a'; g.beginPath(); g.arc(S.bobber.x, S.bobber.y + dip, 9, Math.PI, 6.29); g.fill();
    g.fillStyle = '#fff7e8'; g.beginPath(); g.arc(S.bobber.x, S.bobber.y + dip, 9, 0, Math.PI); g.fill();
    g.strokeStyle = '#7a4a22'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(S.bobber.x, S.bobber.y + dip - 8); g.lineTo(S.bobber.x, S.bobber.y + dip - 20); g.stroke();
    if (S.phase === 'bite') { // big readable hook cue
      const pulse = 1 + Math.sin(t * 14) * 0.14;
      g.save(); g.translate(S.bobber.x, S.bobber.y - 74); g.scale(pulse, pulse);
      g.fillStyle = '#ffd23e'; g.strokeStyle = '#7a3a00'; g.lineWidth = 3;
      g.beginPath(); g.arc(0, 0, 30, 0, 6.29); g.fill(); g.stroke();
      text(g, '!', 0, 2, 44, '#7a3a00', 'center', 900); g.restore();
      text(g, 'HOOK IT!  [SPACE]', S.bobber.x, S.bobber.y - 122, 30, '#ffd23e', 'center', 900);
    }
  }
  if (S.phase === 'fight' && S.fish) {
    const f = S.fish;
    // splash crown + spray
    for (const p of S.spray) {
      g.fillStyle = `rgba(225,248,255,${0.9 * (1 - p.k)})`;
      g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.29); g.fill();
    }
    g.strokeStyle = 'rgba(225,248,255,0.85)'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(f.x, f.y + 16, 58 + Math.sin(t * 9) * 8, 13, 0, 0, 6.29); g.stroke();
    g.beginPath(); g.ellipse(f.x, f.y + 16, 92 + Math.sin(t * 7) * 10, 19, 0, 0, 6.29); g.stroke();
    drawFish(g, f.x, f.y, 104 + f.kg * 8, f.sp, -1, Math.sin(t * 6.5) * 0.16 - 0.05);
    if (S.surge) text(g, 'SURGE! EASE OFF!', f.x, f.y - 104, 30, '#ff6b5e', 'center', 900);
    else if (S.reeling) text(g, 'REELING…', f.x, f.y - 104, 27, '#aef2c0', 'center', 900);
  }
  // foreground reeds framing both corners
  const reed = (baseX, n, seed) => {
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      const x = baseX + r() * 150, h = 90 + r() * 130, sway = Math.sin(t * 1.4 + x * 0.05) * 7;
      g.strokeStyle = i % 3 ? '#1d5c46' : '#2e7d5b'; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, H + 6); g.quadraticCurveTo(x + sway * 0.4, H - h * 0.6, x + sway, H - h); g.stroke();
      if (i % 4 === 0) { g.fillStyle = '#6b4429'; g.beginPath(); g.ellipse(x + sway, H - h - 12, 6, 20, sway * 0.01, 0, 6.29); g.fill(); }
    }
  };
  reed(-24, 15, 64); reed(W - 140, 15, 128);
  // fireflies
  for (const fl of FLIES) {
    const x = fl.x + Math.sin(t * fl.sp + fl.p) * 26, y = fl.y + Math.cos(t * fl.sp * 1.3 + fl.p) * 15;
    const a = Math.max(0, Math.sin(t * 2.2 + fl.p * 3)) * (0.25 + 0.75 * nf);
    g.fillStyle = `rgba(255,240,150,${a})`;
    g.beginPath(); g.arc(x, y, 2.6, 0, 6.29); g.fill();
  }

  drawHud(g, S, nf);
  if (S.catchCard) drawCatchCard(g, S);
  if (S.shopOpen) drawShop(g, S);
}

function clockLabel(hour) {
  const h = Math.floor(hour) % 24, m = Math.floor((hour % 1) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function drawHud(g, S, nf) {
  // top bar: title + counted status, all above the waterline view
  panel(g, 14, 12, 1252, 64);
  text(g, 'LANTERN LAKE', 34, 36, 30, '#ffd98a', 'left', 900);
  text(g, 'dusk fishing', 36, 60, 16, '#bcd8f2', 'left', 600);
  const stat = (x, label, value, color) => {
    text(g, label, x, 30, 15, '#9fc3e8', 'left', 700);
    text(g, value, x, 56, 27, color, 'left', 900);
  };
  stat(330, 'CAUGHT', `${S.catches} fish`, '#aef2c0');
  stat(500, 'COINS', `${S.coins}`, '#ffd23e');
  stat(640, 'DAY WORTH', `${S.dayWorth} coins`, '#ffb98a');
  stat(860, 'LAKE TIME', clockLabel(S.hour) + (nf > 0.75 ? ' night' : nf > 0.35 ? ' dusk' : ' sunset'), '#cfe6ff');
  stat(1060, 'SPOT', SPOTS[S.spot].name, SPOTS[S.spot].tint);
  // spot tabs (clickable) under the bar, left
  SPOTS.forEach((sp, i) => {
    const x = 14 + i * 196, on = i === S.spot;
    panel(g, x, 86, 186, 44, on ? 'rgba(122,74,20,0.92)' : 'rgba(10,22,38,0.72)');
    text(g, `${sp.key}  ${sp.name}`, x + 93, 108, 19, on ? '#fff3d0' : '#cfe6ff', 'center', 800);
  });
  // catch log panel, right side over the shore (not the fishing water)
  panel(g, 1014, 86, 252, 196);
  text(g, 'CATCH LOG', 1032, 108, 19, '#ffd98a', 'left', 900);
  text(g, `${S.catches} counted`, 1248, 108, 16, '#aef2c0', 'right', 700);
  if (!S.log.length) text(g, 'No fish yet — cast!', 1032, 140, 17, '#bcd8f2');
  S.log.slice(-5).forEach((e, i) => {
    const y = 140 + i * 27;
    g.fillStyle = e.color; g.beginPath(); g.arc(1044, y, 7, 0, 6.29); g.fill();
    text(g, e.name, 1060, y, 17, '#fff7e8', 'left', 700);
    text(g, `${e.kg}kg +${e.coins}`, 1248, y, 16, '#ffd23e', 'right', 700);
  });
  // event banner
  if (S.message) {
    g.save();
    g.font = '900 40px "Trebuchet MS", Verdana, sans-serif';
    const wdt = g.measureText(S.message).width + 56;
    panel(g, (W - wdt) / 2, 140, wdt, 62, 'rgba(64,32,8,0.88)');
    text(g, S.message, W / 2, 172, 40, '#ffe9b0', 'center', 900);
    g.restore();
  }
  if (S.subMessage) text(g, S.subMessage, W / 2, 224, 22, '#eaf6ff', 'center', 700);

  // bottom bar: phase meter + controls, below the water action
  panel(g, 14, H - 78, 1252, 64);
  const meter = (x, w, label, k, color, note) => {
    text(g, label, x, H - 58, 16, '#9fc3e8', 'left', 800);
    g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.roundRect(x, H - 44, w, 20, 9); g.fill();
    const grad = g.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, color[0]); grad.addColorStop(1, color[1]);
    g.fillStyle = grad; g.beginPath(); g.roundRect(x, H - 44, Math.max(14, w * Math.min(1, k)), 20, 9); g.fill();
    if (note) text(g, note, x + w + 14, H - 34, 19, '#fff7e8', 'left', 800);
  };
  if (S.phase === 'fight') {
    meter(34, 430, 'LINE TENSION — hold SPACE to reel, ease off in the red', S.tension, ['#57d977', '#ff4b3e'], `${Math.round(S.tension * 100)}%`);
    meter(640, 300, 'FISH DISTANCE', S.fish ? S.fish.dist : 0, ['#57b8ff', '#b48cff'], S.fish ? `${(S.fish.dist * 32).toFixed(0)} m` : '');
  } else if (S.phase === 'charge') {
    meter(34, 430, 'CAST POWER — release SPACE to cast', S.power, ['#57d977', '#ffd23e'], `${Math.round(S.power * 100)}%`);
    meter(640, 300, 'LURE DEPTH  [W/S]', S.depth, ['#7fe0ff', '#2e6bff'], S.depth < 0.34 ? 'shallow' : S.depth < 0.67 ? 'mid' : 'deep');
  } else {
    meter(34, 430, S.phase === 'wait' || S.phase === 'bite' ? 'WATCH THE BOBBER…' : 'HOLD SPACE / MOUSE TO CHARGE CAST', S.phase === 'bite' ? 1 : 0.06, ['#57d977', '#ffd23e'], '');
    meter(640, 300, 'LURE DEPTH  [W/S]', S.depth, ['#7fe0ff', '#2e6bff'], S.depth < 0.34 ? 'shallow' : S.depth < 0.67 ? 'mid' : 'deep');
  }
  text(g, '[1-3] spot   [B] shop & log   [M] sound', 1248, H - 58, 18, '#bcd8f2', 'right', 700);
}

function drawCatchCard(g, S) {
  const c = S.catchCard;
  g.fillStyle = 'rgba(6,14,28,0.45)'; g.fillRect(0, 0, W, H);
  panel(g, 390, 196, 500, 330, 'rgba(16,34,54,0.96)');
  text(g, c.rare ? 'LEGENDARY CATCH!' : 'CAUGHT!', W / 2, 238, 40, c.rare ? '#ffd23e' : '#aef2c0', 'center', 900);
  // pond disc behind the fish
  const disc = g.createRadialGradient(W / 2, 330, 10, W / 2, 330, 150);
  disc.addColorStop(0, 'rgba(120,210,255,0.5)'); disc.addColorStop(1, 'rgba(120,210,255,0)');
  g.fillStyle = disc; g.beginPath(); g.arc(W / 2, 330, 150, 0, 6.29); g.fill();
  drawFish(g, W / 2, 330, 210, c.sp, 1, Math.sin(S.t * 3) * 0.05);
  text(g, c.sp.name, W / 2, 428, 34, '#fff7e8', 'center', 900);
  text(g, `${c.kg} kg  •  ${c.sp.rarity}  •  +${c.coins} coins`, W / 2, 464, 24, '#ffd23e', 'center', 800);
  text(g, `Catch #${S.catches} counted in the log — day worth ${S.dayWorth} coins`, W / 2, 498, 19, '#bcd8f2', 'center', 700);
}

function drawShop(g, S) {
  g.fillStyle = 'rgba(6,14,28,0.55)'; g.fillRect(0, 0, W, H);
  panel(g, 300, 128, 680, 452, 'rgba(16,34,54,0.97)');
  text(g, 'LANTERN SHOP & CATCH LOG', W / 2, 166, 32, '#ffd98a', 'center', 900);
  text(g, `Coins ${S.coins}   •   Day worth ${S.dayWorth} coins   •   ${S.catches} fish counted`, W / 2, 200, 21, '#eaf6ff', 'center', 700);
  GEAR.forEach((gear, i) => {
    const y = 252 + i * 82, lvl = S.gear[gear.id], maxed = lvl >= 3;
    panel(g, 336, y - 34, 608, 68, 'rgba(24,48,74,0.95)');
    text(g, gear.levels[lvl], 360, y - 12, 24, '#fff7e8', 'left', 900);
    text(g, gear.desc, 360, y + 16, 17, '#9fc3e8', 'left', 600);
    for (let p = 0; p < 3; p++) {
      g.fillStyle = p < lvl ? '#ffd23e' : 'rgba(255,255,255,0.22)';
      g.beginPath(); g.arc(720 + p * 26, y - 12, 8, 0, 6.29); g.fill();
    }
    text(g, maxed ? 'MAX' : `[${'QWE'[i]}] upgrade ${gear.prices[lvl + 1]} coins`, 920, y + 14, 19, maxed ? '#aef2c0' : '#ffd23e', 'right', 800);
  });
  const best = S.log.reduce((a, e) => (!a || e.kg > a.kg ? e : a), null);
  text(g, best ? `Best so far: ${best.name} ${best.kg} kg (+${best.coins})` : 'Best so far: —', W / 2, 510, 20, '#ffb98a', 'center', 700);
  text(g, 'Press B or click to close — gear changes cast, tension and bites', W / 2, 544, 18, '#bcd8f2', 'center', 600);
}
