// Browser adaptation of Moka33160/poids/boids.py (retrieved 2026-11-30).
// Keep synchronous updates, protected/visual neighbour distinction and danger priority.
export const defaults = {
  width: 640, height: 480, margin: 100, turn: 0.2,
  visual: 40, protected: 8, cohesion: 0.0005, separation: 0.05,
  alignment: 0.05, minSpeed: 3, maxSpeed: 6,
  predatorRange: 100, predatorForce: 0.05, predatorMin: 1.5,
  predatorMax: 3, predatorRandomness: 0.3,
};
export function createFlock(count = 100, predatorCount = 3, random = Math.random) {
  const make = predator => {
    const angle = random() * Math.PI * 2;
    const speed = predator ? 2 : 3 + random() * 3;
    return { x: random() * 640, y: random() * 480, vx: speed * Math.cos(angle), vy: speed * Math.sin(angle) };
  };
  return { birds: Array.from({ length: count }, () => make(false)), predators: Array.from({ length: predatorCount }, () => make(true)) };
}
function limit(vx, vy, min, max) {
  const speed = Math.hypot(vx, vy);
  const factor = speed ? Math.max(min, Math.min(max, speed)) / speed : 1;
  return [vx * factor, vy * factor];
}
function bounce(b, p) {
  if (b.x < 0 || b.x > p.width) { b.x = Math.max(0, Math.min(p.width, b.x)); b.vx = -b.vx; }
  if (b.y < 0 || b.y > p.height) { b.y = Math.max(0, Math.min(p.height, b.y)); b.vy = -b.vy; }
}
export function step(flock, p = defaults, random = Math.random) {
  const copies = flock.birds.map(b => ({ ...b }));
  copies.forEach((b, i) => {
    let sx = 0, sy = 0, x = 0, y = 0, vx = 0, vy = 0, n = 0;
    copies.forEach((other, j) => {
      if (i === j) return;
      const dx = b.x - other.x, dy = b.y - other.y, d2 = dx * dx + dy * dy;
      if (d2 < p.protected ** 2) { sx += dx; sy += dy; }
      else if (d2 < p.visual ** 2) { x += other.x; y += other.y; vx += other.vx; vy += other.vy; n++; }
    });
    let nvx = b.vx + sx * p.separation, nvy = b.vy + sy * p.separation, danger = false;
    flock.predators.forEach(predator => {
      let dx = b.x - predator.x, dy = b.y - predator.y;
      const distance = Math.hypot(dx, dy);
      if (distance >= p.predatorRange) return;
      danger = true;
      if (!distance) { const a = random() * Math.PI * 2; dx = Math.cos(a); dy = Math.sin(a); }
      else { dx /= distance; dy /= distance; }
      const force = p.predatorForce * (p.predatorRange - distance / 2);
      nvx += dx * force; nvy += dy * force;
    });
    if (n && !danger) {
      nvx += (x / n - b.x) * p.cohesion + (vx / n - b.vx) * p.alignment;
      nvy += (y / n - b.y) * p.cohesion + (vy / n - b.vy) * p.alignment;
    }
    if (b.x < p.margin) nvx += p.turn; else if (b.x > p.width - p.margin) nvx -= p.turn;
    if (b.y < p.margin) nvy += p.turn; else if (b.y > p.height - p.margin) nvy -= p.turn;
    const bird = flock.birds[i];
    [bird.vx, bird.vy] = limit(nvx, nvy, p.minSpeed, p.maxSpeed);
    bird.x = b.x + bird.vx; bird.y = b.y + bird.vy; bounce(bird, p);
  });
  flock.predators.forEach(b => {
    let vx = b.vx + (random() * 2 - 1) * p.predatorRandomness;
    let vy = b.vy + (random() * 2 - 1) * p.predatorRandomness;
    if (!Math.hypot(vx, vy)) { const a = random() * Math.PI * 2; vx = Math.cos(a); vy = Math.sin(a); }
    [b.vx, b.vy] = limit(vx, vy, p.predatorMin, p.predatorMax);
    b.x += b.vx; b.y += b.vy; bounce(b, p);
  });
}
export function metrics(birds, range = defaults.visual) {
  if (!birds.length) return { polarization: 0, dispersion: 0, groups: 0 };
  let ux = 0, uy = 0, moving = 0;
  const center = birds.reduce((c, b) => ({ x: c.x + b.x / birds.length, y: c.y + b.y / birds.length }), { x: 0, y: 0 });
  birds.forEach(b => { const speed = Math.hypot(b.vx, b.vy); if (speed) { ux += b.vx / speed; uy += b.vy / speed; moving++; } });
  const visited = new Set(); let groups = 0;
  birds.forEach((_, i) => {
    if (visited.has(i)) return;
    groups++; const queue = [i]; visited.add(i);
    for (let k = 0; k < queue.length; k++) {
      const b = birds[queue[k]];
      birds.forEach((other, j) => { if (!visited.has(j) && (b.x - other.x) ** 2 + (b.y - other.y) ** 2 < range ** 2) { visited.add(j); queue.push(j); } });
    }
  });
  return { polarization: moving ? Math.hypot(ux / moving, uy / moving) : 0,
    dispersion: birds.reduce((sum, b) => sum + Math.hypot(b.x - center.x, b.y - center.y), 0) / birds.length, groups };
}
