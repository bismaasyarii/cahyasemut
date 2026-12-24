/* ============================================================
   PERJUANGAN SEMUT — DUNIA
   Tata letak halaman, zona spawn, gambar latar (offscreen canvas),
   dan fungsi bantu matematika.
   ============================================================ */

function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function lerp(a, b, t) { return a + (b - a) * t; }
function dist(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }
function rand(a, b) { return a + Math.random() * (b - a); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const World = {
  W: DATA.config.worldW,
  H: DATA.config.worldH,
  NEST: { x: DATA.config.nestX, y: DATA.config.nestY },
  TREE: { x: 350, y: 350, r: 260 },
  PICNIC: { x: 1650, y: 445, w: 350, h: 245, rot: -0.1 },
  FLOWER: { x: 470, y: 1235, r: 185 },
  LOG: { x: 1835, y: 1265, r: 175 },
  HERB: { x: 800, y: 245, r: 150 },
  PUDDLES: [
    { x: 560, y: 840, max: 128 },
    { x: 1580, y: 880, max: 138 },
    { x: 985, y: 520, max: 105 },
    { x: 1420, y: 1255, max: 122 },
    { x: 820, y: 1410, max: 110 },
    { x: 1945, y: 800, max: 104 }
  ],
  _ground: null,
  _groundScale: 0.75,

  zonePoint(zone) {
    const W = this.W, H = this.H, m = 55;
    let x, y;
    if (zone === 'tree') {
      const a = rand(0, Math.PI * 2), r = Math.sqrt(Math.random()) * 270;
      x = this.TREE.x + Math.cos(a) * r; y = this.TREE.y + 60 + Math.sin(a) * r;
    } else if (zone === 'picnic') {
      x = this.PICNIC.x + rand(-1, 1) * (this.PICNIC.w / 2 - 18);
      y = this.PICNIC.y + rand(-1, 1) * (this.PICNIC.h / 2 - 18);
    } else if (zone === 'flower') {
      const a = rand(0, Math.PI * 2), r = Math.sqrt(Math.random()) * this.FLOWER.r;
      x = this.FLOWER.x + Math.cos(a) * r; y = this.FLOWER.y + Math.sin(a) * r;
    } else if (zone === 'log') {
      const a = rand(0, Math.PI * 2), r = Math.sqrt(Math.random()) * this.LOG.r;
      x = this.LOG.x + Math.cos(a) * r; y = this.LOG.y + Math.sin(a) * r;
    } else if (zone === 'herb') {
      const a = rand(0, Math.PI * 2), r = 55 + Math.sqrt(Math.random()) * (this.HERB.r - 55);
      x = this.HERB.x + Math.cos(a) * r; y = this.HERB.y + Math.sin(a) * r;
    } else if (zone === 'nest') {
      const a = rand(0, Math.PI * 2), r = rand(190, 520);
      x = this.NEST.x + Math.cos(a) * r; y = this.NEST.y + Math.sin(a) * r;
    } else {
      x = rand(m, W - m); y = rand(m, H - m);
    }
    return { x: clamp(x, m, W - m), y: clamp(y, m, H - m) };
  },

  /* titik spawn di tepi dunia untuk raid / boss */
  edgePoint(side) {
    const W = this.W, H = this.H, m = 70;
    const s = side === undefined ? Math.floor(rand(0, 4)) : side;
    if (s === 0) return { x: rand(m, W - m), y: m };
    if (s === 1) return { x: W - m, y: rand(m, H - m) };
    if (s === 2) return { x: rand(m, W - m), y: H - m };
    return { x: m, y: rand(m, H - m) };
  },

  puddleRadiusAt(i, level, time) {
    const p = this.PUDDLES[i];
    const wob = 1 + Math.sin(time * 0.9 + i * 1.7) * 0.035;
    return p.max * level * wob;
  },

  /* ================= GAMBAR LATAR ================= */
  buildGround() {
    if (this._ground) return this._ground;
    const S = this._groundScale;
    const W = this.W * S, H = this.H * S;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.scale(S, S);
    const rng = mulberry32(20261224);

    /* rumput dasar */
    g.fillStyle = '#6dbb53';
    g.fillRect(0, 0, this.W, this.H);

    /* bercak rumput */
    for (let i = 0; i < 220; i++) {
      const x = rng() * this.W, y = rng() * this.H, r = 50 + rng() * 150;
      const cols = ['#63b04b', '#77c75b', '#5ea746', '#82d165', '#69b64f'];
      g.fillStyle = cols[Math.floor(rng() * cols.length)];
      g.globalAlpha = 0.35 + rng() * 0.25;
      g.beginPath(); g.ellipse(x, y, r, r * (0.55 + rng() * 0.4), rng() * 3, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;

    /* helai rumput */
    for (let i = 0; i < 2600; i++) {
      const x = rng() * this.W, y = rng() * this.H;
      const h = 5 + rng() * 9;
      g.strokeStyle = ['#4f9c3f', '#8ad96c', '#57a844', '#7ccd61'][Math.floor(rng() * 4)];
      g.lineWidth = 1.6 + rng() * 1.2;
      g.globalAlpha = 0.55;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rng() - 0.5) * 6, y - h); g.stroke();
    }
    g.globalAlpha = 1;

    /* tanah setapak yang berkelok */
    const path = () => {
      g.beginPath();
      g.moveTo(-20, 850);
      g.bezierCurveTo(520, 980, 830, 1080, 1100, 1035);
      g.bezierCurveTo(1400, 985, 1760, 900, 2220, 790);
    };
    g.lineCap = 'round';
    g.strokeStyle = '#a8834f'; g.lineWidth = 156; path(); g.stroke();
    g.strokeStyle = '#d3ad76'; g.lineWidth = 140; path(); g.stroke();
    g.strokeStyle = '#dab984'; g.lineWidth = 96; path(); g.stroke();
    for (let i = 0; i < 420; i++) {
      const t = rng();
      const x = t * this.W, y = 880 - Math.sin(t * 3.1) * 50 + (rng() - 0.5) * 110;
      g.fillStyle = rng() > 0.5 ? '#c39a63' : '#e4c795';
      g.globalAlpha = 0.6;
      g.beginPath(); g.ellipse(x, y, 2 + rng() * 4, 1.5 + rng() * 2.5, rng() * 3, 0, 7); g.fill();
    }
    g.globalAlpha = 1;

    /* batu-batu kecil */
    for (let i = 0; i < 46; i++) {
      const x = 40 + rng() * (this.W - 80), y = 40 + rng() * (this.H - 80);
      const r = 4 + rng() * 9;
      g.fillStyle = 'rgba(40,70,40,.18)';
      g.beginPath(); g.ellipse(x + 2, y + 3, r, r * 0.6, 0, 0, 7); g.fill();
      g.fillStyle = ['#b9b6a6', '#a8a595', '#c9c5b4'][Math.floor(rng() * 3)];
      g.beginPath(); g.ellipse(x, y, r, r * 0.68, rng() * 3, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.3)';
      g.beginPath(); g.ellipse(x - r * 0.25, y - r * 0.2, r * 0.45, r * 0.25, 0, 0, 7); g.fill();
    }

    /* bayangan pohon */
    g.fillStyle = 'rgba(25,70,30,.20)';
    g.beginPath(); g.ellipse(this.TREE.x + 30, this.TREE.y + 85, 290, 200, 0.2, 0, 7); g.fill();

    /* pohon jambu */
    this._drawTree(g, rng);
    /* taman bunga */
    this._drawFlowerBed(g, rng);
    /* semak obat */
    this._drawHerbBush(g, rng);
    /* batang kayu jamur */
    this._drawLog(g, rng);
    /* tikar piknik */
    this._drawPicnic(g, rng);
    /* sarang (tanah) */
    this._drawNestGround(g, rng);

    /* tepi halaman sedikit gelap */
    const edge = 70;
    let gr = g.createLinearGradient(0, 0, 0, edge);
    gr.addColorStop(0, 'rgba(15,50,25,.35)'); gr.addColorStop(1, 'rgba(15,50,25,0)');
    g.fillStyle = gr; g.fillRect(0, 0, this.W, edge);
    gr = g.createLinearGradient(0, this.H, 0, this.H - edge);
    gr.addColorStop(0, 'rgba(15,50,25,.35)'); gr.addColorStop(1, 'rgba(15,50,25,0)');
    g.fillStyle = gr; g.fillRect(0, this.H - edge, this.W, edge);
    gr = g.createLinearGradient(0, 0, edge, 0);
    gr.addColorStop(0, 'rgba(15,50,25,.35)'); gr.addColorStop(1, 'rgba(15,50,25,0)');
    g.fillStyle = gr; g.fillRect(0, 0, edge, this.H);
    gr = g.createLinearGradient(this.W, 0, this.W - edge, 0);
    gr.addColorStop(0, 'rgba(15,50,25,.35)'); gr.addColorStop(1, 'rgba(15,50,25,0)');
    g.fillStyle = gr; g.fillRect(this.W - edge, 0, edge, this.H);

    /* pagar batu di tepi atas & kanan (dekorasi) */
    for (let x = 30; x < this.W; x += 78) {
      if (rng() > 0.25) {
        const y = 22 + rng() * 14, r = 22 + rng() * 12;
        g.fillStyle = '#8f8a7c';
        g.beginPath(); g.ellipse(x, y, r, r * 0.68, rng(), 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,.18)';
        g.beginPath(); g.ellipse(x - r * 0.25, y - r * 0.2, r * 0.5, r * 0.3, 0, 0, 7); g.fill();
      }
    }

    this._ground = c;
    return c;
  },

  _drawTree(g, rng) {
    const T = this.TREE;
    const bx = T.x + 8, by = T.y + 128;
    /* akar */
    g.fillStyle = '#5a3b22';
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + 0.4;
      g.beginPath();
      g.ellipse(bx + Math.cos(a) * 42, by + Math.sin(a) * 16, 30, 10, a * 0.4, 0, 7);
      g.fill();
    }
    /* batang */
    const tr = g.createLinearGradient(bx - 30, 0, bx + 30, 0);
    tr.addColorStop(0, '#6b4526');
    tr.addColorStop(0.45, '#8f6038');
    tr.addColorStop(1, '#55351d');
    g.fillStyle = tr;
    g.beginPath();
    g.moveTo(bx - 34, by);
    g.quadraticCurveTo(bx - 24, by - 60, bx - 20, by - 150);
    g.lineTo(bx + 20, by - 150);
    g.quadraticCurveTo(bx + 26, by - 60, bx + 36, by);
    g.closePath(); g.fill();
    /* dahan */
    g.strokeStyle = '#6b4526'; g.lineCap = 'round';
    g.lineWidth = 14;
    g.beginPath(); g.moveTo(bx, by - 130); g.quadraticCurveTo(bx - 70, by - 180, bx - 130, by - 210); g.stroke();
    g.beginPath(); g.moveTo(bx + 4, by - 120); g.quadraticCurveTo(bx + 80, by - 160, bx + 140, by - 170); g.stroke();
    /* serat kulit pohon */
    g.strokeStyle = 'rgba(40,24,12,0.35)'; g.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const x = bx - 20 + rng() * 42, y0 = by - 20 - rng() * 90;
      g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x + (rng() - 0.5) * 10, y0 - 22, x + (rng() - 0.5) * 8, y0 - 44); g.stroke();
    }
    /* daun bawah yang rimbun (dasar kanopi) */
    const blobs = [[-120, -30, 125], [90, -60, 140], [-10, -120, 150], [-160, -110, 100], [160, -130, 95], [-40, -20, 120], [60, 10, 100]];
    blobs.forEach(([dx, dy, r], i) => {
      g.fillStyle = i % 2 ? '#2f8a44' : '#37994c';
      g.beginPath(); g.ellipse(T.x + dx, T.y + dy, r, r * 0.86, 0, 0, 7); g.fill();
      g.fillStyle = i % 2 ? '#46a85a' : '#3f9d52';
      g.beginPath(); g.ellipse(T.x + dx - r * 0.16, T.y + dy - r * 0.2, r * 0.72, r * 0.56, 0, 0, 7); g.fill();
    });
    for (let i = 0; i < 46; i++) {
      const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 240;
      const x = T.x + Math.cos(a) * r, y = T.y - 40 + Math.sin(a) * r * 0.8;
      g.fillStyle = rng() > 0.5 ? 'rgba(150,225,120,0.38)' : 'rgba(25,95,45,0.3)';
      g.beginPath(); g.ellipse(x, y, 18 + rng() * 16, 9 + rng() * 7, rng() * 3, 0, 7); g.fill();
    }
    /* buah jambu */
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + 0.3, r = 90 + (i % 3) * 45;
      const x = T.x + Math.cos(a) * r, y = T.y - 30 + Math.sin(a) * r * 0.72;
      g.fillStyle = 'rgba(0,0,0,0.15)';
      g.beginPath(); g.arc(x + 2, y + 4, 13, 0, 7); g.fill();
      g.fillStyle = i % 2 ? '#b7d64f' : '#d3e36a';
      g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.beginPath(); g.ellipse(x - 4, y - 4, 5, 3.4, -0.5, 0, 7); g.fill();
      g.fillStyle = '#4a8f3a';
      g.beginPath(); g.ellipse(x + 3, y - 11, 5, 2.6, 0.5, 0, 7); g.fill();
    }
  },

  _drawFlowerBed(g, rng) {
    const F = this.FLOWER;
    const cols = ['#ff8fb1', '#ffd166', '#ffffff', '#c69cff', '#ff9f68', '#7fd8ff'];
    /* daun dasar */
    for (let i = 0; i < 40; i++) {
      const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * F.r;
      g.fillStyle = rng() > 0.5 ? '#3f8f3f' : '#4fa04a';
      g.globalAlpha = 0.5;
      g.beginPath(); g.ellipse(F.x + Math.cos(a) * r, F.y + Math.sin(a) * r, 16 + rng() * 14, 7 + rng() * 5, rng() * 3, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 46; i++) {
      const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * (F.r - 10);
      const x = F.x + Math.cos(a) * r, y = F.y + Math.sin(a) * r;
      const h = 12 + rng() * 16;
      g.strokeStyle = '#2f7d36'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 4, y - h / 2, x, y - h); g.stroke();
      const col = cols[Math.floor(rng() * cols.length)];
      const pr = 4 + rng() * 2.5;
      for (let k = 0; k < 5; k++) {
        const pa = k / 5 * Math.PI * 2 + rng();
        g.fillStyle = col;
        g.beginPath(); g.ellipse(x + Math.cos(pa) * pr, y - h + Math.sin(pa) * pr, pr * 0.9, pr * 0.9, 0, 0, 7); g.fill();
      }
      g.fillStyle = '#ffcf3d';
      g.beginPath(); g.arc(x, y - h, pr * 0.7, 0, 7); g.fill();
    }
  },

  _drawHerbBush(g, rng) {
    const H = this.HERB;
    /* potongan kayu / batu penanda */
    g.fillStyle = 'rgba(20,50,20,.22)';
    g.beginPath(); g.ellipse(H.x + 8, H.y + 22, 120, 62, 0, 0, 7); g.fill();
    const blobs = [[0, 0, 82], [-62, 22, 58], [64, 18, 62], [-28, -42, 56], [36, -38, 54]];
    blobs.forEach(([dx, dy, r], i) => {
      g.fillStyle = i % 2 ? '#2f7d43' : '#37904a';
      g.beginPath(); g.ellipse(H.x + dx, H.y + dy, r, r * 0.82, 0, 0, 7); g.fill();
    });
    for (let i = 0; i < 34; i++) {
      const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 92;
      const x = H.x + Math.cos(a) * r, y = H.y + Math.sin(a) * r * 0.8;
      g.fillStyle = rng() > 0.45 ? '#6fd06a' : '#9be37a';
      g.beginPath(); g.ellipse(x, y, 13 + rng() * 8, 6 + rng() * 4, rng() * 3, 0, 7); g.fill();
    }
    for (let i = 0; i < 7; i++) {
      const a = rng() * Math.PI * 2, r = rng() * 70;
      const x = H.x + Math.cos(a) * r, y = H.y + Math.sin(a) * r * 0.8;
      g.fillStyle = '#f3ffe9';
      g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
    }
  },

  _drawLog(g, rng) {
    const L = this.LOG;
    g.save();
    g.translate(L.x, L.y);
    g.rotate(0.16);
    g.fillStyle = 'rgba(20,45,20,.25)';
    g.beginPath(); g.ellipse(6, 26, 150, 42, 0, 0, 7); g.fill();
    g.fillStyle = '#6b4426';
    g.beginPath(); g.roundRect(-128, -30, 256, 62, 30); g.fill();
    g.fillStyle = '#855a35';
    g.beginPath(); g.roundRect(-124, -27, 248, 40, 22); g.fill();
    g.fillStyle = '#a3774a';
    for (let i = 0; i < 9; i++) {
      g.globalAlpha = 0.5;
      g.beginPath(); g.ellipse(-100 + i * 25, -8 + (rng() - 0.5) * 10, 16 + rng() * 8, 3 + rng() * 2, 0, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    g.fillStyle = '#d9b382';
    g.beginPath(); g.ellipse(128, -1, 13, 31, 0, 0, 7); g.fill();
    g.strokeStyle = '#a37a4d'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(128, -1, 7, 18, 0, 0, 7); g.stroke();
    /* jamur kecil di batang */
    const ms = [[-70, -34, 14], [-10, -42, 11], [48, -32, 15], [92, -22, 10]];
    ms.forEach(([mx, my, mr]) => {
      g.fillStyle = '#f5ead6';
      g.fillRect(mx - mr * 0.28, my, mr * 0.56, mr * 0.9);
      g.fillStyle = '#d94a3d';
      g.beginPath(); g.ellipse(mx, my, mr, mr * 0.62, 0, Math.PI, 0); g.fill();
      g.fillStyle = '#fff6e8';
      g.beginPath(); g.arc(mx - mr * 0.35, my - mr * 0.22, mr * 0.16, 0, 7); g.fill();
      g.beginPath(); g.arc(mx + mr * 0.3, my - mr * 0.3, mr * 0.13, 0, 7); g.fill();
    });
    g.restore();
  },

  _drawPicnic(g, rng) {
    const P = this.PICNIC;
    g.save();
    g.translate(P.x, P.y);
    g.rotate(P.rot);
    g.fillStyle = 'rgba(20,50,20,.25)';
    g.beginPath(); g.roundRect(-P.w / 2 + 8, -P.h / 2 + 14, P.w, P.h, 20); g.fill();
    /* tikar kotak-kotak */
    g.save();
    g.beginPath(); g.roundRect(-P.w / 2, -P.h / 2, P.w, P.h, 18); g.clip();
    const cell = 46;
    for (let ix = 0; ix < Math.ceil(P.w / cell); ix++) {
      for (let iy = 0; iy < Math.ceil(P.h / cell); iy++) {
        g.fillStyle = (ix + iy) % 2 === 0 ? '#e85a4a' : '#fff3e0';
        g.fillRect(-P.w / 2 + ix * cell, -P.h / 2 + iy * cell, cell + 1, cell + 1);
      }
    }
    g.restore();
    g.strokeStyle = '#b8453a'; g.lineWidth = 7;
    g.beginPath(); g.roundRect(-P.w / 2, -P.h / 2, P.w, P.h, 18); g.stroke();
    /* keranjang piknik */
    g.fillStyle = '#b07a3c';
    g.beginPath(); g.roundRect(-58, -20, 116, 76, 16); g.fill();
    g.fillStyle = '#c98f4d';
    g.beginPath(); g.roundRect(-52, -12, 104, 60, 12); g.fill();
    g.strokeStyle = '#8f5f2b'; g.lineWidth = 5;
    for (let i = -36; i <= 36; i += 24) { g.beginPath(); g.moveTo(i, -10); g.lineTo(i, 46); g.stroke(); }
    g.beginPath(); g.arc(0, -22, 46, Math.PI, 0); g.stroke();
    g.fillStyle = '#e8564a'; g.fillRect(-58, -22, 116, 14);
    /* piring */
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(-118, 68, 36, 22, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(116, -68, 36, 22, 0, 0, 7); g.fill();
    g.strokeStyle = '#d9d2c4'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(-118, 68, 26, 15, 0, 0, 7); g.stroke();
    g.beginPath(); g.ellipse(116, -68, 26, 15, 0, 0, 7); g.stroke();
    /* gelas */
    g.fillStyle = 'rgba(160,220,255,.85)';
    g.beginPath(); g.roundRect(128, 42, 28, 40, 6); g.fill();
    g.restore();
  },

  _drawNestGround(g, rng) {
    const N = this.NEST;
    g.fillStyle = 'rgba(20,50,20,.20)';
    g.beginPath(); g.ellipse(N.x + 6, N.y + 16, 175, 120, 0, 0, 7); g.fill();
    g.fillStyle = '#c79f66';
    g.beginPath(); g.ellipse(N.x, N.y, 158, 112, 0, 0, 7); g.fill();
    g.fillStyle = '#b68d55';
    g.beginPath(); g.ellipse(N.x, N.y + 8, 128, 84, 0, 0, 7); g.fill();
    for (let i = 0; i < 70; i++) {
      const a = rng() * Math.PI * 2, r = Math.sqrt(rng());
      const x = N.x + Math.cos(a) * r * 150, y = N.y + Math.sin(a) * r * 104;
      g.fillStyle = rng() > 0.5 ? '#d9b57f' : '#a67c47';
      g.globalAlpha = 0.65;
      g.beginPath(); g.arc(x, y, 1.5 + rng() * 2.6, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    /* batu penanda di sekeliling sarang */
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2 + 0.3;
      const x = N.x + Math.cos(a) * 170, y = N.y + Math.sin(a) * 122;
      g.fillStyle = '#9e9a8c';
      g.beginPath(); g.ellipse(x, y, 10 + (i % 3) * 2, 7 + (i % 2) * 2, a, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.25)';
      g.beginPath(); g.ellipse(x - 2, y - 2, 5, 3, a, 0, 7); g.fill();
    }
  }
};
