import { useEffect, useRef, useState } from 'react';
import { useLanguage } from './useLanguage.js';
import { createFlock, defaults, metrics, step } from './boids/simulation.js';
import './BoidsDemo.css';

export default function BoidsDemo() {
  const { t } = useLanguage();
  const canvas = useRef(null);
  const flock = useRef(null);
  const [count, setCount] = useState(100);
  const [predators, setPredators] = useState(3);
  const [running, setRunning] = useState(false);
  const [revision, setRevision] = useState(0);
  const [params, setParams] = useState({ ...defaults });
  const [stats, setStats] = useState({ polarization: 0, dispersion: 0, groups: 0 });
  const [ranges, setRanges] = useState(true);
  const config = useRef({ running, params, ranges });
  useEffect(() => { config.current = { running, params, ranges }; }, [running, params, ranges]);
  useEffect(() => {
    flock.current = createFlock(count, predators);
    let frame, last = 0, accumulator = 0, lastStats = -1000;
    const ctx = canvas.current.getContext('2d');
    if (!ctx) return;
    const draw = now => {
      const { running, params: p, ranges } = config.current;
      // Original Python cadence: one synchronous step every 30 ms, independent of screen refresh rate.
      const elapsed = last ? Math.min(now - last, 90) : 0; last = now;
      if (running && !document.hidden) {
        accumulator += elapsed;
        while (accumulator >= 30) { step(flock.current, p); accumulator -= 30; }
      } else accumulator = 0;
      ctx.fillStyle = '#101b23'; ctx.fillRect(0, 0, 640, 480);
      ctx.strokeStyle = '#ffffff08'; ctx.lineWidth = 1;
      for (let x = 0; x <= 640; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 480); ctx.stroke(); }
      for (let y = 0; y <= 480; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(640, y); ctx.stroke(); }
      if (ranges) flock.current.predators.forEach(b => {
        ctx.beginPath(); ctx.arc(b.x, b.y, p.predatorRange, 0, Math.PI * 2);
        ctx.fillStyle = '#ed94720a'; ctx.fill(); ctx.strokeStyle = '#ed947247'; ctx.setLineDash([4, 6]); ctx.stroke(); ctx.setLineDash([]);
      });
      const bird = (b, color, size) => {
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx));
        ctx.beginPath(); ctx.moveTo(size, 0); ctx.lineTo(-size / 2, -size / 2); ctx.lineTo(-size / 4, 0); ctx.lineTo(-size / 2, size / 2); ctx.closePath();
        ctx.fillStyle = color; ctx.fill(); ctx.restore();
      };
      flock.current.birds.forEach(b => bird(b, '#d6e5bb', 6));
      flock.current.predators.forEach(b => bird(b, '#f29b77', 10));
      if (now - lastStats > 250) { setStats(metrics(flock.current.birds, p.visual)); lastStats = now; }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [count, predators, revision]);
  return <main className="boids-demo">
    <div className="boids-intro"><p className="eyebrow">{t('SIMULATION INTERACTIVE')}</p><h1>{t('Une nuée, trois règles.')}</h1><p>{t('Séparation, alignement, cohésion : des règles locales font émerger un mouvement collectif. Ajoutez des prédateurs et observez la fuite des oiseaux.')}</p></div>
    <div className="boids-layout"><section className="boids-stage" aria-label={t('Simulation de la nuée')}>
      <canvas ref={canvas} width="640" height="480" role="img" aria-label={t('Les oiseaux verts se déplacent en groupe et évitent les prédateurs orange.')}>{t('Votre navigateur doit prendre en charge Canvas pour afficher la simulation.')}</canvas>
      <div className="boids-legend"><span><i/>{t('Oiseaux')}</span><span><i/>{t('Prédateurs')}</span><strong>{t(running ? 'En mouvement' : 'En pause')}</strong></div>
    </section><aside className="boids-controls"><h2>{t('À vous de jouer')}</h2>
      <div className="boids-actions"><button className="button button-dark" onClick={() => setRunning(v => !v)}>{t(running ? 'Mettre en pause' : 'Démarrer la simulation')}</button><button className="boids-reset" onClick={() => { setRevision(v => v + 1); setRunning(false); }}>{t('Recommencer')}</button></div>
      <label>{t('Nombre d’oiseaux')}<output>{count}</output><input type="range" min="20" max="250" step="10" value={count} onChange={e => setCount(Number(e.target.value))}/></label>
      <label>{t('Prédateurs')}<output>{predators}</output><input type="range" min="0" max="6" value={predators} onChange={e => setPredators(Number(e.target.value))}/></label>
      {[["separation", 'Séparation', 0, 0.15, 0.005], ["alignment", 'Alignement', 0, 0.15, 0.005], ["cohesion", 'Cohésion', 0, 0.002, 0.0001]].map(([key, label, min, max, increment]) => <label key={key}>{t(label)}<output>{params[key].toFixed(key === 'cohesion' ? 4 : 3)}</output><input type="range" min={min} max={max} step={increment} value={params[key]} onChange={e => setParams(p => ({ ...p, [key]: Number(e.target.value) }))}/></label>)}
      <label className="boids-checkbox"><input type="checkbox" checked={ranges} onChange={e => setRanges(e.target.checked)}/>{t('Afficher les zones de danger')}</label>
    </aside></div>
    <dl className="boids-stats"><div><dt>{t('Polarisation')}</dt><dd>{stats.polarization.toFixed(3)}</dd><p>{t('De 0 à 1 : plus la valeur est haute, plus les oiseaux volent dans la même direction.')}</p></div><div><dt>{t('Dispersion')}</dt><dd>{stats.dispersion.toFixed(1)} <small>px</small></dd><p>{t('Distance moyenne des oiseaux au centre de la nuée.')}</p></div><div><dt>{t('Groupes')}</dt><dd>{stats.groups}</dd><p>{t('Groupes reliés par le rayon de perception de 40 pixels.')}</p></div></dl>
    <p className="boids-source">{t('Adaptation web du projet Python/Tkinter « poids ». Les règles et les mesures sont reprises du code source ; la simulation fonctionne entièrement dans votre navigateur.')}</p>
  </main>;
}
