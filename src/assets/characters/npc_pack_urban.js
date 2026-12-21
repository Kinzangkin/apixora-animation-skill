// Reusable Smooth 2D Illustrated Urban NPC Pack (1024x384 atlas, 4 characters)
// LESSON #2 & #4 ENFORCED: Smooth illustrated 2D sprites (never blocky cubes) with grounded shoes (0px gap).

import { roundRect } from '../../engine/math.js';

export const URBAN_NPC_STYLES = [
  { jacket: '#3b82f6', pants: '#1e293b', hair: '#27201c', skin: '#f6c8a8', bag: '#f59e0b', hairType: 'short' },
  { jacket: '#ec4899', pants: '#334155', hair: '#3b241a', skin: '#f8d0b4', bag: '#fef3c7', hairType: 'ponytail' },
  { jacket: '#10b981', pants: '#1f2937', hair: '#181822', skin: '#e8b38c', bag: '#38bdf8', hairType: 'beanie' },
  { jacket: '#a855f7', pants: '#1e1b4b', hair: '#4a2e1f', skin: '#f5c6a5', bag: '#fb7185', hairType: 'bob' },
];

export const DEFAULT_URBAN_NPCS = [
  { styleIdx: 0, startX: -9,   z: -6.6, speed: 1.25, dir: 1  },
  { styleIdx: 1, startX: -1,   z: -7.5, speed: 1.05, dir: -1 },
  { styleIdx: 2, startX: 6,    z: -6.4, speed: 1.35, dir: 1  },
  { styleIdx: 3, startX: 12,   z: -7.7, speed: 1.12, dir: -1 },
  { styleIdx: 1, startX: -14,  z: -7.1, speed: 1.18, dir: 1  },
  { styleIdx: 2, startX: 8.5,  z: 2.85, speed: 1.08, dir: -1 },
  { styleIdx: 0, startX: -7.5, z: 2.65, speed: 1.22, dir: 1  },
];

export function drawUrbanNpcAtlas(nctx, t) {
  nctx.clearRect(0, 0, 1024, 384);
  URBAN_NPC_STYLES.forEach((st, idx) => {
    const cx = idx * 256 + 128;
    const walk = t * 6.5 + idx * 1.6;
    const swing = Math.sin(walk);
    const bob = Math.abs(Math.cos(walk)) * 6;

    nctx.save();
    // Grounded at 388 so sneakers touch y=384 cleanly!
    nctx.translate(cx, 388 - bob);
    nctx.lineJoin = 'round';
    nctx.lineCap = 'round';
    nctx.strokeStyle = '#181a26';
    nctx.lineWidth = 5;

    // Back Leg
    nctx.save();
    nctx.translate(0, -112);
    nctx.rotate(-swing * 0.42);
    nctx.fillStyle = st.pants;
    roundRect(nctx, -13, 0, 26, 94, 12, true, true);
    nctx.fillStyle = '#f8fafc';
    roundRect(nctx, -12, 86, 36, 18, 8, true, true);
    nctx.restore();

    // Back Arm
    nctx.save();
    nctx.translate(2, -196);
    nctx.rotate(swing * 0.38);
    nctx.fillStyle = st.jacket;
    roundRect(nctx, -11, 0, 22, 74, 10, true, true);
    nctx.fillStyle = st.skin;
    nctx.beginPath(); nctx.arc(0, 78, 10, 0, Math.PI * 2); nctx.fill(); nctx.stroke();
    nctx.restore();

    // Backpack
    nctx.fillStyle = st.bag;
    roundRect(nctx, -46, -206, 26, 68, 12, true, true);

    // Front Leg
    nctx.save();
    nctx.translate(0, -112);
    nctx.rotate(swing * 0.42);
    nctx.fillStyle = st.pants;
    roundRect(nctx, -13, 0, 26, 94, 12, true, true);
    nctx.fillStyle = '#ffffff';
    roundRect(nctx, -12, 86, 36, 18, 8, true, true);
    nctx.restore();

    // Torso
    nctx.fillStyle = st.jacket;
    roundRect(nctx, -28, -214, 58, 112, 24, true, true);
    nctx.fillStyle = 'rgba(255,255,255,0.22)';
    roundRect(nctx, 10, -206, 14, 94, 7, true, false);

    // Head
    nctx.save();
    nctx.translate(4, -258);
    nctx.rotate(Math.sin(walk * 0.5) * 0.04);
    if (st.hairType === 'ponytail') {
      nctx.fillStyle = st.hair;
      nctx.beginPath();
      nctx.ellipse(-34, 4, 18, 28, 0.35 + swing * 0.08, 0, Math.PI * 2);
      nctx.fill(); nctx.stroke();
    }
    nctx.fillStyle = st.skin;
    nctx.beginPath(); nctx.ellipse(0, 0, 32, 34, 0, 0, Math.PI * 2); nctx.fill(); nctx.stroke();
    nctx.fillStyle = '#181a26';
    nctx.beginPath(); nctx.arc(14, -2, 4.2, 0, Math.PI * 2); nctx.fill();
    nctx.fillStyle = '#ffffff';
    nctx.beginPath(); nctx.arc(15.5, -3.5, 1.5, 0, Math.PI * 2); nctx.fill();
    nctx.fillStyle = st.hair;
    nctx.beginPath();
    nctx.arc(-3, -10, 33, Math.PI * 0.85, Math.PI * 2.08);
    nctx.quadraticCurveTo(10, -14, -14, 8);
    nctx.closePath();
    nctx.fill(); nctx.stroke();
    if (st.hairType === 'beanie') {
      nctx.fillStyle = '#facc15';
      nctx.beginPath(); nctx.arc(-2, -16, 30, Math.PI, Math.PI * 2); nctx.closePath(); nctx.fill(); nctx.stroke();
    }
    nctx.restore();

    // Front Arm
    nctx.save();
    nctx.translate(-2, -196);
    nctx.rotate(-swing * 0.38);
    nctx.fillStyle = st.jacket;
    roundRect(nctx, -11, 0, 22, 74, 10, true, true);
    nctx.fillStyle = st.skin;
    nctx.beginPath(); nctx.arc(0, 78, 10, 0, Math.PI * 2); nctx.fill(); nctx.stroke();
    nctx.restore();

    nctx.restore();
  });
}
