// Preview controls for a film page (createFilm): play/pause, scrub bar, time, aspect switch, safe zones.
// The stage (canvas + captions) is letterboxed to the chosen aspect, exactly as the MP4 will crop it.
// In capture mode (?capture=1, used by scripts/render_three.mjs) the stage fills the viewport and the
// controls are hidden.
//
//   const ui = createFilmUI({ film, stage, onResize(w, h), format, chapters: [{ t, label }] });
import { FORMATS } from './film.js';

const CSS = `
#filmbar{position:fixed;left:50%;bottom:10px;transform:translateX(-50%);width:min(96vw,760px);display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center;
  padding:8px 10px;background:#fff8e7;border:3px solid #1d1a24;border-radius:16px;box-shadow:0 4px 0 #1d1a24;z-index:20;font-family:'Baloo 2',system-ui,sans-serif}
#filmbar button{font:inherit;font-size:15px;border:2px solid #1d1a24;border-radius:10px;padding:2px 10px 0;background:#ffd54a;cursor:pointer;box-shadow:0 3px 0 #1d1a24;color:#1d1a24}
#filmbar button.alt{background:#fff} #filmbar button.on{background:#ffe08a}
#filmbar input[type=range]{flex:1 1 100%;order:-1;accent-color:#2f6fb0;margin:0;height:22px}
#filmtime{font-size:14px;min-width:92px;font-variant-numeric:tabular-nums}
#filmchap{font-size:13px;opacity:.75;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.safezone{position:absolute;pointer-events:none;border:2px dashed rgba(255,60,60,.8);background:rgba(255,60,60,.12);display:none;z-index:9}
.safe-on .safezone{display:block}
`;

export function createFilmUI({ film, stage, onResize, format = '9x16', chapters = [], capture = false }) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
  let fmt = FORMATS[format] ? format : '9x16';

  // platform UI covers these parts of a vertical video (TikTok/Reels caption + buttons)
  const zones = [
    Object.assign(document.createElement('div'), { className: 'safezone', title: 'tertutup UI aplikasi' }),
    Object.assign(document.createElement('div'), { className: 'safezone', title: 'tertutup tombol aplikasi' }),
  ];
  zones.forEach((z) => stage.appendChild(z));

  function layout() {
    const f = FORMATS[fmt];
    let w, h;
    if (capture) { w = window.innerWidth; h = window.innerHeight; }
    else {
      const barH = (document.getElementById('filmbar')?.offsetHeight || 100) + 22;
      const availH = window.innerHeight - barH, availW = window.innerWidth - 16;
      const s = Math.min(availW / f.w, availH / f.h); w = Math.floor(f.w * s); h = Math.floor(f.h * s);
    }
    Object.assign(stage.style, { position: 'fixed', width: w + 'px', height: h + 'px', left: capture ? '0' : `calc(50% - ${w / 2}px)`, top: capture ? '0' : '8px', overflow: 'hidden' });
    stage.style.setProperty('--u', (Math.min(w, h) / 100) + 'px'); // 1% of the short side: captions scale with the video
    const vertical = f.h > f.w;
    stage.dataset.orient = vertical ? 'portrait' : f.h === f.w ? 'square' : 'landscape'; // captions place themselves per orientation
    Object.assign(zones[0].style, vertical ? { left: '0', right: '0', bottom: '0', height: '20%', top: 'auto' } : { left: '0', right: '0', bottom: '0', height: '12%', top: 'auto' });
    if (!zones[2]) zones[2] = stage.appendChild(Object.assign(document.createElement('div'), { className: 'safezone', title: 'tertutup tab aplikasi' }));
    Object.assign(zones[2].style, vertical ? { display: '', left: '0', right: '0', top: '0', height: '8%' } : { display: 'none' });
    Object.assign(zones[1].style, vertical ? { display: '', right: '0', top: '40%', width: '14%', height: '40%' } : { display: 'none' });
    onResize(w, h, fmt);
  }
  window.addEventListener('resize', layout);

  if (capture) { layout(); return { layout, get format() { return fmt; } }; }

  const bar = document.createElement('div'); bar.id = 'filmbar';
  bar.innerHTML = `<input id="filmscrub" type="range" min="0" max="1000" value="0" step="1">
    <button id="filmplay">▶ Putar</button><button id="filmback" class="alt">⏮</button>
    <span id="filmtime">0:00.0</span><span id="filmchap"></span>
    <button id="filmfmt" class="alt"></button><button id="filmsafe" class="alt" title="Area yang tertutup UI TikTok/Reels">▦ Safe</button>`;
  document.body.appendChild(bar);
  const $ = (id) => document.getElementById(id);
  const scrub = $('filmscrub'), playBtn = $('filmplay'), timeEl = $('filmtime'), chapEl = $('filmchap'), fmtBtn = $('filmfmt');
  const mmss = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
  let dragging = false;
  function update(t) {
    if (!dragging) scrub.value = String(Math.round((t / film.duration) * 1000));
    timeEl.textContent = `${mmss(t)} / ${mmss(film.duration)}`;
    const c = [...chapters].reverse().find((x) => t >= x.t); chapEl.textContent = c ? c.label : '';
    playBtn.textContent = film.playing ? '⏸ Jeda' : '▶ Putar';
  }
  scrub.oninput = () => { dragging = true; film.pause(); film.seek((Number(scrub.value) / 1000) * film.duration); };
  scrub.onchange = () => { dragging = false; };
  playBtn.onclick = () => { film.toggle(); update(film.t); };
  $('filmback').onclick = () => { film.pause(); film.seek(0); };
  $('filmsafe').onclick = (e) => { stage.classList.toggle('safe-on'); e.target.classList.toggle('on'); };
  const order = Object.keys(FORMATS);
  const syncFmt = () => { fmtBtn.textContent = '⬚ ' + FORMATS[fmt].label.split(' · ')[0]; fmtBtn.title = FORMATS[fmt].label; };
  fmtBtn.onclick = () => { fmt = order[(order.indexOf(fmt) + 1) % order.length]; syncFmt(); layout(); film.seek(film.t); };
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); film.toggle(); update(film.t); }
    if (e.code === 'ArrowRight') film.seek(film.t + (e.shiftKey ? 1 : 1 / film.fps));
    if (e.code === 'ArrowLeft') film.seek(film.t - (e.shiftKey ? 1 : 1 / film.fps));
  });
  syncFmt(); layout();
  return { layout, update, get format() { return fmt; } };
}
