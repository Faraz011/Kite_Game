// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does spin-and-pull feel good on a phone, and is out-sliding a bot's string fun?
// Date: 2026-12-19
// The living picture: time of day, light, cloth kites, vibrating strings, birds, other people's
// duels, fireworks. Looks only: nothing here changes the rules. index.html owns the canvas, the
// camera and the scenes; these functions read them when they are called.
'use strict';

// ---- Time of day -----------------------------------------------------------------------------------
// Round 1 is Sankranti noon, round 2 the golden hour, round 3 the night of lanterns.
const MOODS = {
  noon: { sky: ['#2f93d8', '#86cbee', '#dcf0ea', '#ffe9bd'], sun: [0.27, 0.24], disc: ['255,253,240', '255,247,214'], glow: 400, rays: 0.055,
    far: ['#ffffff', 0, '#cfe6ee', 0.22], near: ['#ffffff', 0, '', 0], cloud: ['#ffffff', 0, '', 0], haze: '255,242,214', ink: '#2a1c33', bird: '#4a4560', lamps: 0 },
  dusk: { sky: ['#4a3f86', '#c65f8c', '#ff9d62', '#ffdc94'], sun: [0.3, 0.63], disc: ['255,244,204', '255,176,92'], glow: 620, rays: 0.1,
    far: ['#d98a86', 0.75, '#e58a78', 0.3], near: ['#ffb98f', 0.7, '', 0], cloud: ['#ffb7a0', 0.9, '#ff9d7c', 0.15], haze: '255,170,110', ink: '#3a1a3c', bird: '#3a1f46', lamps: 0.55 },
  night: { sky: ['#080d30', '#18235c', '#43407f', '#9a5a86'], sun: [0.74, 0.22], disc: ['250,248,232', '170,190,255'], glow: 300, rays: 0,
    far: ['#6a75b8', 1, '#3a3f86', 0.22], near: ['#7f84c8', 0.95, '', 0], cloud: ['#59639f', 1, '#2b3270', 0.3], haze: '90,70,130', ink: '#fff6e2', bird: '#a9b0de', lamps: 1 },
};
let mood = 'noon', M = MOODS.noon, skyCache = null, skyKey = '', litFor = '', LOW = false; // LOW: a slow device drops the extras
const sheetOf = a => a.lit || a.im;
const surface = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

// A finished picture: much cheaper to draw than a canvas that might still change.
const freeze = (c, put) => { if (window.createImageBitmap) createImageBitmap(c).then(put, () => { /* the canvas still works */ }); };

/** Light the painted sheets once for a time of day, so light costs nothing per frame. */
function setMood(name) {
  mood = MOODS[name] ? name : 'noon'; M = MOODS[mood]; skyKey = '';
  const plan = { landmark: M.far, houseFar: M.far, house: M.near, front: M.near, crowd: M.near, flyYou: M.near, flyRival: M.near, cloud: M.cloud, farKite: M.far };
  if (litFor === mood || !Object.keys(plan).every(n => ART[n].im.naturalWidth)) return;
  litFor = mood;
  for (const [n, [mul, strength, haze, thick]] of Object.entries(plan)) {
    const a = ART[n]; if (!strength && !thick) { a.lit = null; continue; }
    const c = surface(a.im.naturalWidth, a.im.naturalHeight), g = c.getContext('2d'); g.drawImage(a.im, 0, 0);
    if (strength) { g.globalAlpha = strength; g.globalCompositeOperation = 'multiply'; g.fillStyle = mul; g.fillRect(0, 0, c.width, c.height); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(a.im, 0, 0); }
    if (thick) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = thick; g.fillStyle = haze; g.fillRect(0, 0, c.width, c.height); }
    a.lit = c; const m = mood; freeze(c, b => { if (a.lit === c && litFor === m) a.lit = b; });
  }
}
const moodOf = round => params.get('mood') || (!state.online && PICK.sky !== 'day' ? PICK.sky : round >= 3 ? 'night' : round === 2 ? 'dusk' : 'noon');

// ---- Small painted lights, drawn once ------------------------------------------------------------
const glows = {};
function glow(rgb) {
  if (glows[rgb]) return glows[rgb];
  const c = surface(128, 128), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(0.18, `rgba(${rgb},.62)`); r.addColorStop(0.5, `rgba(${rgb},.16)`); r.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); glows[rgb] = c; freeze(c, b => { glows[rgb] = b; }); return c;
}
function light(x, y, r, rgb, a) { // adds light; the caller sets nothing
  if (a <= 0.01) return; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(glow(rgb), x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
let queue = []; // many small lights go down in one batch: switching blend modes is what costs time
const later = (x, y, r, rgb, a) => { if (a > 0.01) queue.push([x, y, r, rgb, Math.min(1, a)]); };
function shine() { if (!queue.length) return; ctx.globalCompositeOperation = 'lighter'; for (const [x, y, r, rgb, a] of queue) { ctx.globalAlpha = a; ctx.drawImage(glow(rgb), x - r, y - r, r * 2, r * 2); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; queue = []; }
let rayArt = null;
function rays() {
  if (rayArt) return rayArt; rayArt = surface(512, 512); const g = rayArt.getContext('2d'); g.translate(256, 256);
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283 + hash(i) * 0.2, w = 0.04 + hash(i + 7) * 0.09; g.fillStyle = `rgba(255,255,255,${0.4 + hash(i + 3) * 0.6})`; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * 256, Math.sin(a - w) * 256); g.lineTo(Math.cos(a + w) * 256, Math.sin(a + w) * 256); g.fill(); }
  const f = g.createRadialGradient(0, 0, 20, 0, 0, 256); f.addColorStop(0, 'rgba(0,0,0,1)'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = f; g.fillRect(-256, -256, 512, 512);
  freeze(rayArt, b => { rayArt = b; }); return rayArt;
}

// ---- Sky --------------------------------------------------------------------------------------------
function paintSky() { // gradient, sun or moon, stars: once per size and time of day, at half size
  const key = `${mood} ${W}x${H}`; if (skyKey === key) return; skyKey = key;
  skyCache = surface(W / 2, H / 2); const g = skyCache.getContext('2d'); g.scale(0.5, 0.5);
  const s = g.createLinearGradient(0, 0, 0, H); M.sky.forEach((c, i) => s.addColorStop([0, 0.46, 0.8, 1][i], c)); g.fillStyle = s; g.fillRect(0, 0, W, H);
  const X = W * M.sun[0], Y = H * M.sun[1];
  if (mood === 'night') for (let i = 0; i < 150; i++) { const r = 0.8 + hash(i) * 1.9; g.globalAlpha = 0.25 + hash(i + 400) * 0.7; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(hash(i + 100) * W, hash(i + 200) ** 1.4 * H * 0.75, r, 0, 7); g.fill(); }
  g.globalAlpha = 1; const r = g.createRadialGradient(X, Y, 10, X, Y, M.glow), [a, b] = M.disc;
  r.addColorStop(0, `rgba(${b},.75)`); r.addColorStop(0.3, `rgba(${b},.3)`); r.addColorStop(1, `rgba(${b},0)`); g.fillStyle = r; g.fillRect(0, 0, W, H);
  const R = mood === 'dusk' ? 74 : 46, d = g.createRadialGradient(X, Y, R * 0.7, X, Y, R + 5); d.addColorStop(0, `rgba(${a},1)`); d.addColorStop(0.75, `rgba(${a},.95)`); d.addColorStop(1, `rgba(${a},0)`); g.fillStyle = d; g.beginPath(); g.arc(X, Y, R + 5, 0, 7); g.fill();
  if (mood === 'night') { g.globalAlpha = 0.13; g.fillStyle = '#7d86b8'; for (const [x, y, q] of [[-14, -10, 11], [12, 6, 8], [-4, 18, 6], [18, -18, 5]]) { g.beginPath(); g.arc(X + x, Y + y, q, 0, 7); g.fill(); } }
  const c = skyCache; freeze(c, b => { if (skyCache === c) skyCache = b; });
}
function drawSky() {
  paintSky(); ctx.imageSmoothingQuality = 'low'; ctx.drawImage(skyCache, 0, 0, W, H); const t = state.clock, X = W * M.sun[0], Y = H * M.sun[1];
  if (M.rays && !LOW) { ctx.globalCompositeOperation = 'lighter'; for (const [v, r] of [[0.02, 620], [-0.014, 460]]) { ctx.save(); ctx.globalAlpha = M.rays * (0.8 + 0.2 * Math.sin(t * 0.7 + r)); ctx.translate(X, Y); ctx.rotate(t * v); ctx.drawImage(rays(), -r, -r, r * 2, r * 2); ctx.restore(); } ctx.globalCompositeOperation = 'source-over'; }
  if (mood === 'night') for (let i = 0; i < 12; i++) later(hash(i + 900) * W, hash(i + 950) * H * 0.5, 9, '255,255,255', 0.5 + 0.5 * Math.sin(t * (1.5 + hash(i) * 3) + i * 2)); // a few stars twinkle
  const cloud = (i, near, v, u, yy, a) => { const span = W + 900; ctx.globalAlpha = a; sprite('cloud', i, mod(i * 397 + t * v - view.x * view.s * near, span) - 450, yy, u, 0, i % 2 ? -1 : 1); };
  for (let i = 0; i < 6; i++) cloud(i, 0.05, 5, 12 + hash(i) * 8, H * (0.3 + 0.36 * hash(i + 9)) + view.y * 0.7, 0.6);
  ctx.globalAlpha = 1; drawDuels(0);
  for (let i = 0; i < 3; i++) cloud(i + 8, 0.15, 13, 32 + hash(i) * 14, H * (0.2 + 0.4 * hash(i + 19)) + view.y * 1.6, mood === 'night' ? 0.6 : 0.9);
  ctx.globalAlpha = 1; if (mood === 'night') drawLanterns(); drawFireworks(); drawDuels(1); drawCity(); ctx.imageSmoothingQuality = 'high';
}
function drawLanterns() { // tukkal: one kite carries a whole chain of paper lanterns
  const t = state.clock;
  for (let j = 0; j < 3; j++) {
    const X = mod(W * (0.2 + j * 0.36) - view.x * 1.6 + t * 3, W + 300) - 150, Y = H * (0.2 + 0.1 * hash(j + 4)) + Math.sin(t * 0.5 + j) * 10 + view.y * 0.8, n = 8;
    ctx.strokeStyle = 'rgba(255,220,170,.35)'; ctx.lineWidth = 1.2; ctx.beginPath(); const at = i => { const f = i / n; return [X - f * f * 120 - f * 30 + Math.sin(t * 1.1 + i * 0.7 + j) * 5 * f, Y + f * H * 0.42]; };
    for (let i = 0; i <= n; i++) ctx.lineTo(...at(i)); ctx.stroke();
    for (let i = 1; i <= n; i++) { const [x, y] = at(i), f = 0.75 + 0.25 * Math.sin(t * 7 + i * 3 + j); later(x, y + 6, 26, '255,150,60', 0.6 * f); ctx.fillStyle = '#ffd27a'; ctx.fillRect(x - 3.5, y, 7, 10); ctx.fillStyle = '#e2582c'; ctx.fillRect(x - 3.5, y, 7, 2); ctx.fillRect(x - 3.5, y + 8, 7, 2); }
    sprite('farKite', j, X, Y, 17, Math.sin(t + j) * 0.2);
  }
  shine();
}

// ---- Other people's fights: far kites loop and dive; now and then one is cut and sails off --------------
let duels = [], duelT = 3; // far fights
function seedDuels() { duels = []; for (let i = 0; i < 18; i++) duels.push({ i, d: i % 3 ? 0 : 1, x: hash(i + 11) * 1.1, y: 0.1 + hash(i + 21) * 0.5, ph: hash(i + 31) * 6, v: 0.6 + hash(i + 41) * 0.8, cut: 0 }); }
function duelAt(k) {
  const t = state.clock * k.v + k.ph, near = k.d ? 1 : 0.55, span = W + 200, c = k.cut;
  return { x: mod(k.x * span + Math.sin(t) * 46 * near + Math.sin(t * 2.3) * 14 + c * 60 - view.x * (k.d ? 3.4 : 1.8), span) - 100, y: k.y * H + Math.sin(t * 1.7 + 1) * 34 * near + c * c * 16 + view.y * (k.d ? 1.4 : 0.8), r: c ? c * 4 : Math.cos(t) * 0.7 + Math.cos(t * 2.3) * 0.3 };
}
function drawDuels(depth) {
  for (const k of duels) {
    if (k.d !== depth || (LOW && k.i % 2)) continue; const p = duelAt(k), size = (depth ? 19 : 10) + hash(k.i) * 5, a = SIM.clamp(4 - k.cut, 0, 1);
    ctx.globalAlpha = (depth ? 0.5 : 0.28) * a; ctx.strokeStyle = mood === 'night' ? '#b9c0ea' : '#ffffff'; ctx.lineWidth = depth ? 1.6 : 1.1; ctx.beginPath(); ctx.moveTo(p.x, p.y);
    if (k.cut) ctx.quadraticCurveTo(p.x - 14, p.y - 12, p.x - 30, p.y + 14 + Math.sin(state.clock * 6) * 6); else ctx.quadraticCurveTo(p.x - 16, p.y + 90, p.x - 80, p.y + (depth ? 260 : 150)); ctx.stroke();
    ctx.globalAlpha = (depth ? 0.95 : 0.7) * a; sprite('farKite', k.i, p.x, p.y, size, p.r);
  }
  ctx.globalAlpha = 1;
}

// ---- Birds: a flock crosses the sky and scatters from the kites ------------------------------------------
let birds = [], birdT = 4;
function stepBirds(R, dt) {
  birdT -= dt;
  if (birdT <= 0 && !birds.length) { birdT = 9 + fx() * 9; const y = 34 + fx() * 34, n = LOW ? 6 : 13, x0 = view.x - W / 2 / view.s - 8; for (let i = 0; i < n; i++) birds.push({ x: x0 - i * 1.5 - fx() * 3, y: y + (i % 2 ? 1 : -1) * i * 0.7 + fx() * 2, vx: 13, vy: 0, ph: fx() * 6, f: 0 }); }
  for (const b of birds) {
    for (const k of R.kites) { const dx = b.x - k.x, dy = b.y - k.y, d = Math.hypot(dx, dy) || 1; if (d < 11) { const p = (11 - d) * 9 * dt; b.vx += dx / d * p * 3; b.vy += dy / d * p * 3; b.f = 1; } }
    b.f = Math.max(0, b.f - dt * 0.6); b.vx += (13 - b.vx) * dt * 0.8; b.vy += (Math.sin(b.x * 0.12 + b.ph) * 1.5 - b.vy) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.ph += dt * (9 + b.f * 12);
  }
  const edge = view.x + W / 2 / view.s + 25; birds = birds.filter(b => b.x < edge);
}
function drawBirds() {
  ctx.strokeStyle = M.bird; ctx.lineWidth = 2.6; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath();
  for (const b of birds) { const x = sx(b.x), y = sy(b.y), z = SIM.clamp(view.s * 1.05, 7, 14), f = Math.sin(b.ph) * z * 0.75; ctx.moveTo(x - z, y - f); ctx.quadraticCurveTo(x - z * 0.45, y - f * 0.5 - z * 0.35, x, y); ctx.quadraticCurveTo(x + z * 0.45, y - f * 0.5 - z * 0.35, x + z, y - f); }
  ctx.stroke();
}

// ---- Fireworks --------------------------------------------------------------------------------------------
let shells = [], bits = [], flashes = [], fireT = 2;
const FIRE = ['255,120,90', '255,210,90', '120,230,200', '255,110,190', '150,170,255'];
function launchFire(x, y, size) { shells.push({ x, y: H + 10, ty: y, v: (H + 10 - y) / 0.8, size, c: FIRE[Math.floor(fx() * FIRE.length)] }); }
function stepFire(dt, every) { // every: seconds between shells, 0 for none
  if (every) { fireT -= dt; if (fireT <= 0) { fireT = every * (0.5 + fx()); launchFire(W * (0.08 + fx() * 0.84), H * (0.1 + fx() * 0.34), 0.7 + fx() * 0.7); } }
  for (const s of shells) { s.y -= s.v * dt; if (s.y <= s.ty) { s.done = true; SOUND.firework(scene === 'play'); if (V3.on) { V3.burst(s.size, s.c); continue; } flashes.push({ x: s.x, y: s.y, life: 1, c: s.c, r: 190 * s.size }); const n = LOW ? 22 : 54; for (let i = 0; i < n; i++) { const a = i / n * 6.283, v = [340, 250, 150][i % 3] * s.size * (0.85 + fx() * 0.3); bits.push({ x: s.x, y: s.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: s.c }); } } }
  shells = shells.filter(s => !s.done);
  for (const b of bits) { const q = Math.exp(-dt * 2.2); b.vx *= q; b.vy = b.vy * q + 70 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt * 0.75; }
  bits = bits.filter(b => b.life > 0); for (const f of flashes) f.life -= dt * 1.6; flashes = flashes.filter(f => f.life > 0);
}
function drawFireworks() {
  for (const s of shells) light(s.x, s.y, 14, s.c, 0.9);
  for (const f of flashes) light(f.x, f.y, f.r * (1.3 - f.life * 0.3), f.c, f.life * 0.7);
  if (!bits.length) return; ctx.globalCompositeOperation = mood === 'noon' ? 'source-over' : 'lighter'; ctx.lineCap = 'round';
  for (const b of bits) { ctx.strokeStyle = `rgba(${b.c},${b.life})`; ctx.lineWidth = 3.4 * b.life + 1; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.13, b.y - b.vy * 0.13); ctx.stroke(); }
  ctx.globalCompositeOperation = 'source-over';
}

// ---- Cloth kites ---------------------------------------------------------------------------------------------
// The painted kite is cut into strips across its span. Each is moved, squeezed and shaded on its own:
// a pull bends the bow and steadies the paper; slack lets it roll and ripple.
const cloth = [0, 1].map(() => ({ c: null, roll: 0, vr: 0, bow: 0.2, rip: 0.4, ph: 0, trail: [], twang: 0, vb: 0, pitch: 0, vp: 0, sway: 0, vs: 0, ox: 0, oy: 0, lx: 0, ly: 0 }));
function stepCloth(k, dt, R) {
  const c = cloth[k.id], loose = k.attached ? 1 - k.tension : 1, speed = Math.hypot(k.vx, k.vy), w = SIM.wind(R, k.x, k.y), t = state.clock, turn = SIM.diff(k.hd, k.phd);
  // Forces on the sheet: how the kite's speed just changed, along its nose and across it, and the rough air.
  const ax = (k.vx - c.ox) / SIM.DT, ay = (k.vy - c.oy) / SIM.DT, C = Math.cos(k.hd * SIM.RAD), S = Math.sin(k.hd * SIM.RAD), slip = k.vy * C - k.vx * S;
  if (c.tick !== R.tick) { c.tick = R.tick; c.ox = k.vx; c.oy = k.vy; c.push = SIM.clamp(ax * C + ay * S, -90, 90); }
  const along = c.push || 0;
  const u = t * 2.6 + k.id * 9, calm = CALM ? 0.3 : 1, air = (0.25 + loose * 0.75) * w / 6 * calm;
  // Twirling, the sheet banks into the turn by one fixed amount and holds it: gusts and slip would rock it once per turn.
  const free = k.attached ? 1 - Math.min(1, Math.abs(k.w) / 130) : 1, bank = k.attached ? SIM.clamp(k.w * 0.0016, -0.34, 0.34) : SIM.clamp(turn * 0.07, -0.75, 0.75);
  const aim = bank + free * (SIM.unrest(R, 11 + k.id, u) * 0.6 * air - SIM.clamp(slip * 0.045, -0.5, 0.5)), lift = 0.16 * loose + 0.2 * (k.twirl || 0) - 0.34 * k.pull * k.tension + free * (SIM.unrest(R, 21 + k.id, u * 1.2) * 0.3 * air - along * 0.006);
  const f = Math.min(1, dt * 2.5); c.lx += (SIM.unrest(R, 31 + k.id, u * 0.35) * 0.16 * air - c.lx) * f; c.ly += (SIM.unrest(R, 41 + k.id, u * 0.35) * 0.12 * air - c.ly) * f; // the whole kite leans slowly on the wind, whichever way its nose points
  for (let n = 0; n < 2; n++) { // springs, in two half steps so they never blow up: roll and pitch overshoot and settle, the bow snaps
    const h = dt / 2; c.vr += ((aim - c.roll) * 90 - c.vr * 11) * h; c.roll += c.vr * h; c.vp += ((lift - c.pitch) * 90 - c.vp * 11) * h; c.pitch += c.vp * h;
    c.vb += ((0.14 + 0.85 * k.pull * k.tension + (w - 6) * 0.035 + SIM.clamp(along, 0, 60) * 0.004 - c.bow) * 240 - c.vb * 11) * h; c.bow = Math.max(-0.1, c.bow + c.vb * h);
  } c.rip += ((0.18 + loose * 0.75 + speed * 0.012) - c.rip) * Math.min(1, dt * 8); c.ph += dt * (9 + speed * 0.9 + w * 0.6);
  c.twang = Math.max(0, c.twang - dt * 2.2);
  if (speed > 7 && k.attached) c.trail.push({ x: k.x, y: k.y, life: 1 }); for (const p of c.trail) p.life -= dt * 2.6; c.trail = c.trail.filter(p => p.life > 0);
}
function drawCloth(k, x, y, hd, skin, size, look) {
  const c = look || cloth[k.id], a = ART[skin.kite]; if (!a.im.naturalWidth) return;
  if (!a.fast) { a.fast = a.im; freeze(a.im, b => { a.fast = b; }); }
  if (!c.c) { c.c = surface(a.w, a.h + 40); c.g = c.c.getContext('2d'); }
  const g = c.g, f = mod(Math.floor(state.clock * 14 + (skin === RIVAL ? 5 : 0)), a.n), X0 = (f % a.cols) * a.w, Y0 = Math.floor(f / a.cols) * a.h, n = LOW ? 8 : 12, half = a.w / 2, cs = Math.max(0.35, Math.cos(c.roll));
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, c.c.width, c.c.height);
  const px = u => half + u * half * cs * (1 - c.bow * 0.13 * u * u), wave = u => Math.sin(Math.abs(u) * 4.5 - c.ph) * c.rip * Math.pow(Math.abs(u), 1.3), py = u => 20 + c.bow * 34 * u * u + wave(u) * 13;
  const lit = g.createLinearGradient(px(-1), 0, px(1), 0);
  for (let i = 0; i < n; i++) { // each strip is sheared to meet the next, so the edge stays smooth
    const u0 = -1 + 2 * i / n, u1 = u0 + 2 / n, x0 = px(u0), x1 = px(u1), sw = a.w / n;
    g.setTransform((x1 - x0) / sw, (py(u1) - py(u0)) / sw, 0, 1, x0, py(u0)); g.drawImage(a.fast, X0 + i * sw, Y0, sw, a.h, 0, 0, sw + 0.9, a.h);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i <= 10; i++) { // light and shadow follow the bend, only where there is paper
    const u = -1 + i / 5, v = SIM.clamp(Math.sin(c.roll) * 0.34 - u * c.bow * 0.4 + Math.cos(Math.abs(u) * 4.5 - c.ph) * c.rip * Math.abs(u) * 0.28, -0.5, 0.5);
    lit.addColorStop(i / 10, v > 0 ? `rgba(255,246,214,${v})` : `rgba(28,15,51,${-v})`);
  }
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = lit; g.fillRect(0, 0, c.c.width, c.c.height);
  const s = size / a.ppu; ctx.save(); ctx.translate(x, y);
  if (M.lamps) { ctx.restore(); light(x, y, size * 2.3, skin === YOU ? '255,180,70' : '90,220,220', 0.34 * M.lamps); ctx.save(); ctx.translate(x, y); }
  ctx.rotate(-(hd - 90) * SIM.RAD); ctx.scale(s, s); ctx.drawImage(c.c, -a.ox, -a.oy - 20); ctx.restore();
}
function drawTrail(k, skin) { // a ribbon of air behind a kite at speed
  const t = cloth[k.id].trail; if (t.length < 3 || LOW) return; ctx.lineCap = 'round';
  for (let i = 1; i < t.length; i++) { const a = t[i - 1], b = t[i]; ctx.globalAlpha = b.life * 0.3; ctx.strokeStyle = i % 2 ? skin.main : '#ffffff'; ctx.lineWidth = 2 + b.life * 15; ctx.beginPath(); ctx.moveTo(sx(a.x), sy(a.y)); ctx.lineTo(sx(b.x), sy(b.y)); ctx.stroke(); }
  ctx.globalAlpha = 1;
}

// ---- Living strings --------------------------------------------------------------------------------------------
// The rope has 12 points. The picture runs a smooth curve through them and lets it tremble: a wave
// runs up from the hand on a pull, a buzz near the crossing while the strings saw.
function livePath(k, pts, hit) {
  const X = p => sx(lerp(p.px, p.x, blend)), Y = p => sy(lerp(p.py, p.y, blend)), n = pts.length, P = pts.map(p => [X(p), Y(p)]), c = k ? cloth[k.id] : null, t = state.clock;
  const twang = c ? c.twang * 9 : 0, buzz = k && k.attached ? SIM.clamp((k.strain - 45) / 55, 0, 1) * 2.4 : 0, saw = hit && k ? 2 + Math.min(5, k.slide * 0.35) : 0;
  ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]);
  if (!c || CALM || (twang < 0.2 && buzz < 0.2 && !saw)) { for (let i = 1; i < n - 1; i++) ctx.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2); ctx.lineTo(P[n - 1][0], P[n - 1][1]); return; }
  const q = 4;
  for (let i = 0; i < n - 1; i++) {
    const a = P[Math.max(0, i - 1)], b = P[i], d = P[i + 1], e = P[Math.min(n - 1, i + 2)];
    for (let j = 1; j <= q; j++) {
      const s = j / q, s2 = s * s, s3 = s2 * s, at = m => 0.5 * (2 * b[m] + (d[m] - a[m]) * s + (2 * a[m] - 5 * b[m] + 4 * d[m] - e[m]) * s2 + (3 * b[m] - a[m] - 3 * d[m] + e[m]) * s3);
      let x = at(0), y = at(1); const dx = d[0] - b[0], dy = d[1] - b[1], l = Math.hypot(dx, dy) || 1, u = (i + s) / (n - 1), pin = Math.sin(u * Math.PI);
      let o = pin * (twang * Math.sin(u * 14 - t * 42) + buzz * Math.sin(u * 40 + t * 130)); if (saw) { const h = Math.hypot(x - hit[0], y - hit[1]); o += saw * Math.exp(-h / 90) * Math.sin(h * 0.12 - t * 95); }
      ctx.lineTo(x - dy / l * o, y + dx / l * o);
    }
  }
}

// ---- Lights along the roofs, and haze that drifts in front of everything ------------------------------------------
function roofLamps(x, w, y, i) {
  if (!M.lamps) return; const t = state.clock, n = 9, c = ['255,190,90', '255,110,120', '120,220,180', '150,160,255'];
  for (let j = 0; j < n; j++) { const f = (j + 0.5) / n, X = x - w / 2 + f * w, Y = y + Math.sin((f * 2 % 1) * Math.PI) * 9; later(X, Y, 17, c[(i + j) & 3], M.lamps * (0.55 + 0.35 * Math.sin(t * 3 + j * 1.7 + i))); }
  for (let j = 0; j < 2; j++) if (hash(i * 3 + j) > 0.35) later(x + w * (j ? 0.24 : -0.24), y + w * 0.17, w * 0.14, '255,176,84', M.lamps * 0.6);
}
let wisp = null;
function drawWisps() { // soft cloud right in front of the camera: it moves fastest, so the sky has depth
  if (LOW) return;
  if (!wisp) { wisp = surface(256, 128); const g = wisp.getContext('2d'); for (let i = 0; i < 16; i++) { const x = 50 + hash(i) * 156, y = 50 + hash(i + 30) * 34, r = 22 + hash(i + 60) * 26, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.22)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 128); } freeze(wisp, b => { wisp = b; }); }
  ctx.imageSmoothingQuality = 'low';
  for (let i = 0; i < 2; i++) { const w = 760 + i * 260, span = W + w * 2 + 500, x = mod(i * 900 + state.clock * (60 + i * 34) - view.x * view.s * 1.25, span) - w; ctx.globalAlpha = mood === 'night' ? 0.22 : 0.5; ctx.drawImage(wisp, x, H * (0.3 + i * 0.28) + (view.y - 30) * 7, w, w * 0.42); }
  ctx.globalAlpha = 1; ctx.imageSmoothingQuality = 'high';
}

// ---- What people shout ---------------------------------------------------------------------------------------------
let shouts = [];
function shout(s, x, y, who) { if (who) shouts = shouts.filter(b => b.who !== who); if (shouts.length < 3) shouts.push({ s, x, y, who, t: 0 }); } // who: a kite to stay with, or none for the roofs
function drawShouts() {
  for (const b of shouts) {
    const k = b.who, q = k && spot(k.x, k.y), X = SIM.clamp(k ? q.x + 62 : b.x, 90, W - 220), Y = SIM.clamp(k ? q.y - 74 : b.y, state.R.outcome ? H * 0.46 : 110, H - 130), a = Math.min(1, b.t * 8, (1.9 - b.t) * 4), p = Math.min(1, 0.6 + b.t * 4); if (a <= 0) continue;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(X, Y - b.t * 6); ctx.scale(p, p); ctx.font = `bold 24px ${FONT}`; const w = ctx.measureText(b.s).width + 30;
    if (slim()) { panel(-w / 2, -20, w, 40); ctx.fillStyle = k ? (k.id ? '#3cc9bf' : YOU.main) : '#ffffff'; ctx.fillRect(-12, 18, 24, 3); text(b.s, 0, -1, 24, INK); ctx.restore(); continue; }
    ctx.fillStyle = k ? (SKIN[k.id].main) : CREAM; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(-w / 2, -20, w, 38, 15); ctx.moveTo(-w / 2 + 22, 16); ctx.lineTo(-w / 2 + 10, 34); ctx.lineTo(-w / 2 + 42, 17); ctx.fill(); ctx.stroke(); ctx.fillRect(-w / 2 + 22, 10, 19, 8);
    text(b.s, 0, -1, 24, k && k.id ? '#ffffff' : INK); ctx.restore();
  }
}
function stepShouts(dt) { for (const b of shouts) b.t += dt; shouts = shouts.filter(b => b.t < 1.9); }
function resetLook() { birds = []; birdT = 3; shells = []; bits = []; flashes = []; shouts = []; if (!duels.length) seedDuels(); for (const c of cloth) { c.trail = []; c.twang = 0; c.roll = c.vr = c.pitch = c.vp = c.vb = c.ox = c.oy = 0; } if (window.V3 && V3.still) V3.still(); }
