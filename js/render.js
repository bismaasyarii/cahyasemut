/* ============================================================
   PERJUANGAN SEMUT — RENDER
   Semua penggambaran canvas: latar, semut, musuh, cuaca, cahaya.
   ============================================================ */

const EMOJI_FONT = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", "Twemoji Mozilla", sans-serif';
const TEXT_FONT = '"Baloo 2", "Nunito", "Segoe UI", system-ui, sans-serif';

const Render = {
  _rain: null,
  _mctx: null,

  resize(G) {
    const c = G.canvas;
    const rect = c.getBoundingClientRect();
    const cssW = Math.max(1, Math.round(rect.width)), cssH = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const bw = Math.round(cssW * dpr), bh = Math.round(cssH * dpr);
    if (c.width !== bw || c.height !== bh) { c.width = bw; c.height = bh; }
    G.cssW = cssW; G.cssH = cssH; G.dpr = dpr;
    G.zoom = Math.max(0.82, Math.min(1.25, Math.min(cssW, cssH) / 590));
    G.vw = cssW / G.zoom; G.vh = cssH / G.zoom;
    if (!this._rain) {
      this._rain = [];
      for (let i = 0; i < 170; i++) {
        this._rain.push({ x: Math.random(), y: Math.random(), len: 10 + Math.random() * 18, spd: 0.55 + Math.random() * 0.9, w: 1 + Math.random() * 1.2 });
      }
    }
  },

  nightAmount(S) {
    const t = S.time;
    let n = 0;
    if (t >= 0.72 && t < 0.82) n = (t - 0.72) / 0.10;
    else if (t >= 0.82 || t < 0.18) n = 1;
    else if (t >= 0.18 && t < 0.28) n = 1 - (t - 0.18) / 0.10;
    const w = S.weather;
    if (w === 'mendung') n = Math.max(n, 0.22);
    else if (w === 'hujan') n = Math.max(n, 0.42);
    else if (w === 'badai') n = Math.max(n, 0.62);
    return clamp(n, 0, 1.2);
  },

  draw(G) {
    const ctx = G.ctx, S = G.state;
    if (!ctx || !S) return;
    const dpr = G.dpr, cw = G.cssW, ch = G.cssH;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);

    const sh = G.shake;
    const shx = sh > 0 ? (Math.random() * 2 - 1) * sh : 0;
    const shy = sh > 0 ? (Math.random() * 2 - 1) * sh : 0;

    ctx.save();
    ctx.translate(cw / 2 + shx, ch / 2 + shy);
    ctx.scale(G.zoom, G.zoom);
    ctx.translate(-G.cam.x, -G.cam.y);

    const pad = 80;
    const L = G.cam.x - G.vw / 2 - pad, R = G.cam.x + G.vw / 2 + pad;
    const T = G.cam.y - G.vh / 2 - pad, B = G.cam.y + G.vh / 2 + pad;
    const inView = (x, y, m) => x > L - (m || 0) && x < R + (m || 0) && y > T - (m || 0) && y < B + (m || 0);

    // latar
    const ground = World.buildGround();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(ground, 0, 0, World.W, World.H);

    // genangan air
    this.drawPuddles(ctx, G);
    // sarang
    this.drawNest(ctx, G);
    // makanan
    this.drawFoods(ctx, G, inView);

    // semut koloni
    for (const a of G.ants) {
      if (!inView(a.x, a.y, 40)) continue;
      this.drawColonyAnt(ctx, G, a);
    }
    // musuh
    for (const e of G.enemies) {
      if (!inView(e.x, e.y, 80)) continue;
      this.drawEnemy(ctx, G, e);
    }
    // pemain
    this.drawPlayer(ctx, G);

    // partikel
    for (const p of G.particles) {
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const s of G.splashes) {
      const k = 1 - s.life / s.max;
      ctx.strokeStyle = `rgba(200,235,255,${(1 - k) * 0.8})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(s.x, s.y, 18 * k + 4, (18 * k + 4) * 0.6, 0, 0, 7); ctx.stroke();
    }

    // kanopi pohon (di atas semut, tembus pandang)
    this.drawCanopy(ctx, G);

    // pencahayaan malam / cuaca
    const night = this.nightAmount(S);
    if (night > 0.02) {
      ctx.fillStyle = `rgba(8,14,42,${Math.min(0.62, night * 0.54)})`;
      ctx.fillRect(L, T, R - L, B - T);
      ctx.globalCompositeOperation = 'lighter';
      const p = G.player;
      this._light(ctx, p.x, p.y, 250, 'rgba(255,214,130,0.30)');
      this._light(ctx, World.NEST.x, World.NEST.y, 210, 'rgba(255,200,110,0.22)');
      if (night > 0.6) {
        for (let i = 0; i < 14; i++) {
          const fx = ((i * 733.7 + G.clock * (12 + i * 2.3)) % World.W);
          const fy = 200 + ((i * 419.3 + Math.sin(G.clock * 0.8 + i) * 120 + World.H) % (World.H - 300));
          const blink = 0.55 + 0.45 * Math.sin(G.clock * 3 + i * 1.7);
          if (inView(fx, fy, 30)) this._light(ctx, fx, fy, 34, `rgba(210,255,120,${0.5 * blink})`);
        }
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    // teks melayang
    for (const f of G.floaters) {
      const al = clamp(f.life / 0.35, 0, 1);
      const sc = 1 + Math.max(0, (f.life - f.max + 0.15)) * 3;
      ctx.save();
      ctx.globalAlpha = al;
      ctx.translate(f.x, f.y);
      ctx.scale(sc, sc);
      ctx.font = `800 17px ${TEXT_FONT}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,25,15,0.65)';
      ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }

    ctx.restore();

    // penunjuk arah sarang saat raid & sarang di luar layar
    if (G.raid && G.raid.active) this.drawNestPointer(ctx, G);

    // cuaca layar penuh (hujan, kilat, badai)
    this.drawWeather(ctx, G, night);

    // kilau merah saat kena serangan
    if (G.hurtFlash > 0) {
      const a = clamp(G.hurtFlash / 0.3, 0, 1);
      const gr = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.3, cw / 2, ch / 2, Math.max(cw, ch) * 0.72);
      gr.addColorStop(0, 'rgba(255,40,40,0)');
      gr.addColorStop(1, `rgba(255,30,30,${0.5 * a})`);
      ctx.fillStyle = gr; ctx.fillRect(0, 0, cw, ch);
    }
  },

  _light(ctx, x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  },

  /* ================= GAMBAR DUNIA ================= */
  drawPuddles(ctx, G) {
    if (G.puddleLevel < 0.03) return;
    for (let i = 0; i < World.PUDDLES.length; i++) {
      const p = World.PUDDLES[i];
      const r = World.puddleRadiusAt(i, G.puddleLevel, G.clock);
      if (r < 10) continue;
      const ry = r * 0.66;
      const gr = ctx.createRadialGradient(p.x, p.y, r * 0.15, p.x, p.y, r);
      gr.addColorStop(0, 'rgba(120,190,240,0.30)');
      gr.addColorStop(0.72, 'rgba(70,140,215,0.46)');
      gr.addColorStop(1, 'rgba(40,100,180,0.30)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, r, ry, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(210,240,255,0.35)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, r - 2, ry - 2, 0, 0, 7); ctx.stroke();
      // riak
      for (let k = 0; k < 2; k++) {
        const ph = (G.clock * 0.5 + i * 0.37 + k * 0.5) % 1;
        ctx.strokeStyle = `rgba(230,246,255,${(1 - ph) * 0.35})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(p.x + Math.cos(i + k * 2) * r * 0.25, p.y + Math.sin(i * 1.3 + k) * ry * 0.25, 8 + ph * r * 0.45, (8 + ph * r * 0.45) * 0.55, 0, 0, 7);
        ctx.stroke();
      }
    }
  },

  drawNest(ctx, G) {
    const N = World.NEST, S = G.state, t = G.clock;
    const mods = Game.mods();
    // lubang sarang
    const gr = ctx.createRadialGradient(N.x, N.y, 4, N.x, N.y, 60);
    gr.addColorStop(0, '#1c120b');
    gr.addColorStop(0.75, '#3a2717');
    gr.addColorStop(1, '#6b4a2c');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.ellipse(N.x, N.y, 62, 42, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#b68d55'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(N.x, N.y, 66, 46, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(N.x, N.y + 4, 44, 26, 0, 0, 7); ctx.fill();

    // tumpukan makanan di mulut sarang
    const pile = Math.min(6, Math.ceil(S.food / 18));
    for (let i = 0; i < pile; i++) {
      const a = -0.3 + i * 1.05, rr = 34 + (i % 2) * 12;
      ctx.font = `15px ${EMOJI_FONT}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('🍞', N.x + Math.cos(a) * rr, N.y + 8 + Math.sin(a) * rr * 0.55);
    }

    // cincin simpan saat membawa barang
    const carryN = G.player.carry.length;
    if (carryN > 0 || dist(G.player.x, G.player.y, N.x, N.y) < 300) {
      ctx.save();
      ctx.setLineDash([11, 11]);
      ctx.lineDashOffset = -t * 28;
      ctx.strokeStyle = carryN > 0 ? 'rgba(255,226,120,0.9)' : 'rgba(255,240,200,0.28)';
      ctx.lineWidth = carryN > 0 ? 3.5 : 2;
      if (carryN > 0) { ctx.shadowColor = 'rgba(255,220,100,0.9)'; ctx.shadowBlur = 14; }
      ctx.beginPath();
      ctx.ellipse(N.x, N.y, DATA.config.depositRadius, DATA.config.depositRadius * 0.82, 0, 0, 7);
      ctx.stroke();
      ctx.restore();
    }

    // label
    ctx.font = `800 14px ${TEXT_FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(30,20,10,0.65)';
    ctx.strokeText('SARANG', N.x, N.y - 96);
    ctx.fillStyle = '#fff6dc';
    ctx.fillText('SARANG', N.x, N.y - 96);

    // bar ketahanan sarang
    const hp = Math.max(0, S.nestHp), max = mods.nestMaxHp;
    if (hp < max - 0.5 || (G.raid && G.raid.active)) {
      const w = 124, h = 11, bx = N.x - w / 2, by = N.y - 80;
      const pct = clamp(hp / max, 0, 1);
      ctx.fillStyle = 'rgba(20,15,10,0.62)';
      ctx.beginPath(); ctx.roundRect(bx - 2, by - 2, w + 4, h + 4, 7); ctx.fill();
      ctx.fillStyle = pct > 0.5 ? '#7fdc6b' : (pct > 0.25 ? '#ffbf47' : '#ff5a4a');
      ctx.beginPath(); ctx.roundRect(bx, by, Math.max(4, w * pct), h, 5); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = `800 11px ${TEXT_FONT}`;
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,15,10,0.7)';
      const txt = `🛡️ ${Math.ceil(hp)}/${max}`;
      ctx.strokeText(txt, N.x, by + h / 2 + 1); ctx.fillText(txt, N.x, by + h / 2 + 1);
    }
  },

  drawFoods(ctx, G, inView) {
    const t = G.clock;
    for (const f of G.foods) {
      if (!inView(f.x, f.y, 30)) continue;
      const def = DATA.items[f.id];
      const bob = Math.sin(t * 2.2 + f.bob) * 2.2;
      let alpha = 1;
      if (f.wash !== null) {
        if (f.wash < 4.5) alpha = Math.sin(t * 16 + f.bob) > 0 ? 1 : 0.28;
        else alpha = 0.92;
      }
      const y = f.y + bob;
      ctx.save();
      ctx.globalAlpha = alpha;
      // bayangan
      ctx.fillStyle = 'rgba(20,50,20,0.25)';
      ctx.beginPath(); ctx.ellipse(f.x, f.y + def.size * 0.42, def.size * 0.42, def.size * 0.2, 0, 0, 7); ctx.fill();
      // kilau untuk barang spesial / langka
      if (def.glow || def.rare) {
        const pulse = 0.55 + 0.45 * Math.sin(t * 4 + f.bob);
        const col = def.glow || '#ffe066';
        const gr = ctx.createRadialGradient(f.x, y, 2, f.x, y, def.size * 1.25);
        gr.addColorStop(0, this._rgba(col, 0.55 + 0.25 * pulse));
        gr.addColorStop(1, this._rgba(col, 0));
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.arc(f.x, y, def.size * 1.25, 0, 7); ctx.fill();
      }
      if (f.special) {
        // cincin berdenyut
        const ph = (t * 0.9 + f.bob) % 1;
        ctx.strokeStyle = this._rgba(def.glow, (1 - ph) * 0.8);
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(f.x, y, def.size * 0.55 + ph * 14, 0, 7); ctx.stroke();
      }
      ctx.font = `${def.size}px ${EMOJI_FONT}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(def.emoji, f.x, y);
      ctx.restore();
    }
  },

  _rgba(hex, a) {
    if (hex.startsWith('rgba') || hex.startsWith('rgb')) {
      const m = hex.match(/[\d.]+/g);
      return `rgba(${m[0]},${m[1]},${m[2]},${a})`;
    }
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  },

  drawCanopy(ctx, G) {
    const T = World.TREE;
    ctx.save();
    ctx.globalAlpha = 0.26;
    ctx.fillStyle = '#1f6a34';
    ctx.beginPath(); ctx.arc(T.x - 40, T.y - 20, 180, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(T.x + 110, T.y + 30, 140, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(T.x - 150, T.y + 60, 130, 0, 7); ctx.fill();
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = '#b6f27a';
    for (let i = 0; i < 9; i++) {
      const a = i * 2.1 + G.clock * 0.05;
      ctx.beginPath();
      ctx.ellipse(T.x + Math.cos(a) * 120, T.y + Math.sin(a * 1.4) * 80, 34, 18, a, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  },

  drawWeather(ctx, G, night) {
    const S = G.state, w = S.weather, cw = G.cssW, ch = G.cssH, t = G.clock;
    if (w === 'hujan' || w === 'badai') {
      const heavy = w === 'badai';
      // lapisan mendung
      const gr = ctx.createLinearGradient(0, 0, 0, ch);
      gr.addColorStop(0, heavy ? 'rgba(20,32,58,0.45)' : 'rgba(30,50,80,0.25)');
      gr.addColorStop(1, 'rgba(30,50,80,0.05)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, cw, ch);
      // garis hujan
      const n = heavy ? 170 : 92;
      const slant = heavy ? 0.32 : 0.2;
      ctx.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const r = this._rain[i];
        const y = ((r.y + t * r.spd * (heavy ? 1.5 : 1.1)) % 1) * (ch + 70) - 40;
        const x = ((r.x + y * slant * 0.01) % 1.06) * cw - cw * 0.03 - 30;
        ctx.strokeStyle = `rgba(190,225,255,${heavy ? 0.5 : 0.4})`;
        ctx.lineWidth = r.w * (heavy ? 1.25 : 1);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - r.len * slant, y - r.len);
        ctx.stroke();
      }
      if (heavy) {
        // kabut bawah
        const fog = ctx.createLinearGradient(0, ch * 0.55, 0, ch);
        fog.addColorStop(0, 'rgba(160,190,215,0)');
        fog.addColorStop(1, 'rgba(160,190,215,0.22)');
        ctx.fillStyle = fog; ctx.fillRect(0, 0, cw, ch);
      }
    }
    // kilat
    if (G.lightning > 0) {
      const a = clamp(G.lightning / 0.3, 0, 1);
      ctx.fillStyle = `rgba(225,240,255,${a * 0.55})`;
      ctx.fillRect(0, 0, cw, ch);
    }
    // hujan ringan saat gerimis? tidak
  },

  drawNestPointer(ctx, G) {
    const N = World.NEST;
    const sx = (N.x - G.cam.x) * G.zoom + G.cssW / 2;
    const sy = (N.y - G.cam.y) * G.zoom + G.cssH / 2;
    if (sx > 20 && sx < G.cssW - 20 && sy > 20 && sy < G.cssH - 20) return;
    const m = 34;
    const px = clamp(sx, m, G.cssW - m), py = clamp(sy, m, G.cssH - m);
    const ang = Math.atan2(sy - G.cssH / 2, sx - G.cssW / 2);
    const pulse = 1 + Math.sin(G.clock * 8) * 0.12;
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(229,72,59,0.92)';
    ctx.beginPath(); ctx.arc(0, 0, 20, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.rotate(ang);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(16, -8); ctx.lineTo(16, 8); ctx.closePath(); ctx.fill();
    ctx.rotate(-ang);
    ctx.font = `16px ${EMOJI_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🏠', 0, 1);
    ctx.restore();
  },

  /* ================= SEMUT ================= */
  drawPlayer(ctx, G) {
    const p = G.player, t = G.clock;
    const lx = p.lunge > 0 ? Math.cos(p.angle) * 14 : 0;
    const ly = p.lunge > 0 ? Math.sin(p.angle) * 14 : 0;
    const x = p.x + lx, y = p.y + ly;
    // bayangan
    ctx.fillStyle = 'rgba(15,35,15,0.28)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 10, 21, 8, 0, 0, 7); ctx.fill();

    if (p.down > 0) {
      ctx.save();
      ctx.globalAlpha = 0.65;
      this._antBody(ctx, {
        x: p.x, y: p.y, angle: p.angle + Math.PI / 2, size: 1.06,
        color: '#2b1d16', dark: '#140d09', moving: false, phase: 0, scarf: '#e5483b', tired: true
      });
      ctx.restore();
      ctx.font = `20px ${EMOJI_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('💫', p.x + Math.cos(t * 5) * 12, p.y - 38 + Math.sin(t * 5) * 4);
      ctx.font = `800 13px ${TEXT_FONT}`;
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,20,10,.7)';
      const msg = `Bangun ${Math.ceil(p.down)} dtk`;
      ctx.strokeText(msg, p.x, p.y - 62); ctx.fillStyle = '#fff'; ctx.fillText(msg, p.x, p.y - 62);
      return;
    }

    const blink = p.invuln > 0 && p.hitFlash <= 0 && Math.sin(t * 34) > 0;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.55;
    this._antBody(ctx, {
      x, y, angle: p.angle, size: 1.08,
      color: p.hitFlash > 0 ? '#ffffff' : '#2b1d16', dark: '#140d09',
      moving: p.moving, phase: p.phase, scarf: '#e5483b',
      bite: p.biteAnim > 0 ? Math.sin((1 - p.biteAnim / 0.22) * Math.PI) : 0
    });
    ctx.restore();

    // barang bawaan di atas punggung
    const n = p.carry.length;
    if (n > 0) {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const show = Math.min(n, 6);
      for (let i = 0; i < show; i++) {
        const def = DATA.items[p.carry[i]];
        const cx = p.x + (i - (show - 1) / 2) * 14;
        const cy = p.y - 27 - (i % 2) * 4 + Math.sin(t * 6 + i) * 1.2;
        ctx.font = `15px ${EMOJI_FONT}`;
        ctx.fillText(def.emoji, cx, cy);
      }
      if (n > show) {
        ctx.font = `800 11px ${TEXT_FONT}`;
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,20,10,.7)';
        ctx.strokeText(`+${n - show}`, p.x + show * 7 + 6, p.y - 34);
        ctx.fillStyle = '#fff'; ctx.fillText(`+${n - show}`, p.x + show * 7 + 6, p.y - 34);
      }
    }

    // bar nyawa pemain
    const pct = clamp(p.hp / p.maxHp, 0, 1);
    if (pct < 1 || G.enemies.length > 0) {
      const w = 46, h = 6, bx = p.x - w / 2, by = p.y - 46;
      ctx.fillStyle = 'rgba(15,20,10,0.55)';
      ctx.beginPath(); ctx.roundRect(bx - 2, by - 2, w + 4, h + 4, 5); ctx.fill();
      ctx.fillStyle = pct > 0.5 ? '#7fdc6b' : (pct > 0.25 ? '#ffbf47' : '#ff5a4a');
      ctx.beginPath(); ctx.roundRect(bx, by, Math.max(3, w * pct), h, 3); ctx.fill();
    }
  },

  drawColonyAnt(ctx, G, a) {
    const isDown = a.down > 0;
    ctx.fillStyle = 'rgba(15,35,15,0.25)';
    ctx.beginPath(); ctx.ellipse(a.x, a.y + 8, a.type === 'soldier' ? 17 : 13, 6, 0, 0, 7); ctx.fill();
    let color = '#4a2f1f', dark = '#2b1a10', size = 0.88, scarf = null;
    if (a.type === 'soldier') { color = '#6b2c1c'; dark = '#3b160d'; size = 1.14; }
    else if (a.type === 'scout') { color = '#5a4632'; dark = '#33261a'; size = 0.92; scarf = '#ffd166'; }
    const bob = isDown ? 0 : Math.sin(G.clock * 2 + a.homeA) * 0.6;
    ctx.save();
    if (isDown) ctx.globalAlpha = 0.5;
    this._antBody(ctx, {
      x: a.x, y: a.y + bob, angle: isDown ? a.angle + Math.PI / 2 : a.angle, size,
      color, dark, moving: a.moving && !isDown, phase: a.phase, scarf, soldier: a.type === 'soldier',
      bite: a.lunge > 0 ? 1 : 0, tired: isDown
    });
    ctx.restore();
    if (isDown) {
      ctx.font = `14px ${EMOJI_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('💫', a.x, a.y - 24 + Math.sin(G.clock * 4) * 2);
    }
    if (a.carry) {
      const def = DATA.items[a.carry];
      ctx.font = `15px ${EMOJI_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(def.emoji, a.x, a.y - 22 + bob);
    }
    // bar nyawa tentara
    if (a.type === 'soldier' && !isDown && a.hp < a.maxHp) {
      const w = 26, h = 4, bx = a.x - w / 2, by = a.y - 33;
      ctx.fillStyle = 'rgba(15,20,10,0.55)';
      ctx.beginPath(); ctx.roundRect(bx - 1.5, by - 1.5, w + 3, h + 3, 4); ctx.fill();
      ctx.fillStyle = '#7fdc6b';
      ctx.beginPath(); ctx.roundRect(bx, by, Math.max(2, w * clamp(a.hp / a.maxHp, 0, 1)), h, 2); ctx.fill();
    }
  },

  /* Semut menghadap +X. opts: x,y,angle,size,color,dark,moving,phase,scarf,soldier,bite,tired,angry,alpha */
  _antBody(ctx, o) {
    const s = o.size || 1;
    const color = o.color || '#3b2418', dark = o.dark || '#1c110b';
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.angle);
    ctx.scale(s, s);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    const sw = o.moving ? 3.4 : 0.6;
    const ph = o.phase || 0;

    // --- kaki (di belakang badan) ---
    ctx.strokeStyle = dark; ctx.lineWidth = 2.1;
    const legDefs = [
      { bx: 4.5, kx: 9, ky: 10, fx: 15, fy: 15 },   // depan
      { bx: 0.5, kx: 2, ky: 12, fx: 3, fy: 19 },    // tengah
      { bx: -3.5, kx: -8, ky: 10, fx: -14, fy: 15 } // belakang
    ];
    for (let i = 0; i < 3; i++) {
      const L = legDefs[i];
      for (const side of [-1, 1]) {
        const step = o.moving ? Math.sin(ph * 2 + i * 2.1 + (side > 0 ? Math.PI : 0)) * sw : 0;
        ctx.beginPath();
        ctx.moveTo(L.bx, side * 3);
        ctx.lineTo(L.bx + (L.kx - L.bx) * 0.55 + step, side * L.ky);
        ctx.lineTo(L.fx + step * 1.7, side * L.fy);
        ctx.stroke();
      }
    }

    // --- badan ---
    ctx.fillStyle = color;
    // perut
    ctx.beginPath(); ctx.ellipse(-14, 0, 11.5, 8.6, 0, 0, 7); ctx.fill();
    // garis perut
    ctx.strokeStyle = this._rgba(dark, 0.55); ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.ellipse(-11, 0, 2.2, 8, 0, -1.2, 1.2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-16.5, 0, 2.2, 8, 0, -1.2, 1.2); ctx.stroke();
    // pinggang
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.arc(-4.2, 0, 2.9, 0, 7); ctx.fill();
    // dada
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(1.5, 0, 7.2, 5.6, 0, 0, 7); ctx.fill();
    // kepala
    const hr = o.soldier ? 8 : 6.9;
    ctx.beginPath(); ctx.ellipse(11.6, 0, hr, hr * 0.93, 0, 0, 7); ctx.fill();
    // kilau punggung
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.ellipse(-16, -2.6, 6.2, 2.8, -0.15, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(1, -2.2, 4, 1.8, 0, 0, 7); ctx.fill();

    // syal / pita
    if (o.scarf) {
      ctx.fillStyle = o.scarf;
      ctx.beginPath(); ctx.roundRect(-7.6, -6.2, 4.6, 12.4, 2); ctx.fill();
      // ekor syal berkibar
      ctx.beginPath();
      ctx.moveTo(-6, -5.2);
      ctx.quadraticCurveTo(-14, -9 + Math.sin((o.phase || 0) * 2) * 2, -19, -4 + Math.sin((o.phase || 0) * 2) * 2);
      ctx.lineTo(-17, -1.5);
      ctx.quadraticCurveTo(-12, -3, -6, -1.5);
      ctx.closePath(); ctx.fill();
    }

    // mata
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(13.6, -3.6, 2.2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(13.6, 3.6, 2.2, 0, 7); ctx.fill();
    ctx.fillStyle = o.angry ? '#7d1010' : '#120b07';
    ctx.beginPath(); ctx.arc(14.3, -3.5, 1.1, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(14.3, 3.5, 1.1, 0, 7); ctx.fill();
    if (o.angry) {
      ctx.strokeStyle = '#2a0606'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(10.4, -6.4); ctx.lineTo(15.8, -4.6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10.4, 6.4); ctx.lineTo(15.8, 4.6); ctx.stroke();
    }
    if (o.tired) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(11.6, -5); ctx.lineTo(15.4, -2.2); ctx.moveTo(15.4, -5); ctx.lineTo(11.6, -2.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(11.6, 2.2); ctx.lineTo(15.4, 5); ctx.moveTo(15.4, 2.2); ctx.lineTo(11.6, 5); ctx.stroke();
    }

    // antena
    const wig = Math.sin((o.phase || 0) * 1.7) * 1.4;
    ctx.strokeStyle = dark; ctx.lineWidth = 1.6;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(15.2, side * 2.6);
      ctx.quadraticCurveTo(20.5, side * 8.5, 26 + wig * 0.4, side * (6.5 + wig));
      ctx.stroke();
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.arc(26 + wig * 0.4, side * (6.5 + wig), 1.4, 0, 7); ctx.fill();
    }

    // rahang (mandibula)
    const bite = o.bite || 0;
    const open = 2.4 + bite * 3.2;
    ctx.strokeStyle = dark; ctx.lineWidth = o.soldier ? 2.4 : 1.9;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(16.8, side * 2.4);
      ctx.quadraticCurveTo(22 + bite * 2.4, side * (open + 1.2), 22.8 + bite * 3.2, side * (open * 0.25));
      ctx.stroke();
    }

    ctx.restore();
  },

  drawEnemy(ctx, G, e) {
    const def = e.def, t = G.clock;
    const lx = e.lunge > 0 ? Math.cos(e.angle) * 12 * def.size : 0;
    const ly = e.lunge > 0 ? Math.sin(e.angle) * 12 * def.size : 0;
    const x = e.x + lx, y = e.y + ly;

    // bayangan
    ctx.fillStyle = 'rgba(15,30,15,0.28)';
    ctx.beginPath(); ctx.ellipse(e.x, e.y + 9 * def.size, 18 * def.size, 7 * def.size, 0, 0, 7); ctx.fill();

    ctx.save();
    if (e.spawnT > 0) ctx.globalAlpha = clamp(1 - e.spawnT / 0.5, 0.15, 1);

    if (def.kind === 'beetle') {
      this._beetleBody(ctx, {
        x, y, angle: e.angle, size: def.size, moving: e.moving, phase: e.phase,
        flash: e.hitFlash > 0, boss: !!e.boss, enraged: e.enraged
      });
      if (e.boss && e.bossKey === 'redGeneral') { /* bukan kumbang */ }
      if (e.boss) {
        // mahkota untuk Kumbang Raja
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(e.angle);
        ctx.scale(def.size, def.size);
        ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(10, -12); ctx.lineTo(10, -22); ctx.lineTo(15, -16); ctx.lineTo(19, -25);
        ctx.lineTo(23, -16); ctx.lineTo(28, -22); ctx.lineTo(28, -12); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    } else if (def.kind === 'spider') {
      this._spiderBody(ctx, { x, y, angle: e.angle, size: def.size, phase: e.phase, moving: e.moving, flash: e.hitFlash > 0, lunge: e.lunge > 0 });
    } else {
      // semut merah / panglima merah
      this._antBody(ctx, {
        x, y, angle: e.angle, size: def.size,
        color: e.hitFlash > 0 ? '#ffffff' : (def.body || def.color),
        dark: def.dark, moving: e.moving, phase: e.phase,
        angry: true, soldier: !!e.boss, bite: e.lunge > 0 ? 1 : 0
      });
      if (e.boss) {
        // mahkota Panglima Merah
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(e.angle);
        ctx.scale(def.size, def.size);
        ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = '#7a4a00'; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(8, -5.6); ctx.lineTo(8.6, -13); ctx.lineTo(11.5, -8.6); ctx.lineTo(14, -15.5);
        ctx.lineTo(16.6, -8.4); ctx.lineTo(19.6, -12.6); ctx.lineTo(19, -5);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // jubah / tanda panglima
        ctx.fillStyle = '#3a0a10';
        ctx.beginPath(); ctx.roundRect(-8.5, -6.5, 4.4, 13, 2); ctx.fill();
        ctx.fillStyle = '#ffd24a';
        ctx.beginPath(); ctx.arc(-6.3, 0, 1.8, 0, 7); ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();

    // bar nyawa musuh kecil (jika terluka)
    if (!e.boss && e.hp < e.maxHp && e.spawnT <= 0) {
      const w = Math.max(24, e.r * 1.6), h = 4, bx = e.x - w / 2, by = e.y - e.r - 14;
      ctx.fillStyle = 'rgba(15,10,10,0.55)';
      ctx.beginPath(); ctx.roundRect(bx - 1.5, by - 1.5, w + 3, h + 3, 4); ctx.fill();
      ctx.fillStyle = '#ff6a55';
      ctx.beginPath(); ctx.roundRect(bx, by, Math.max(2, w * clamp(e.hp / e.maxHp, 0, 1)), h, 2); ctx.fill();
    }
    // tanda seru saat baru diprovokasi
    if (e.provoked && !e.boss && e.hp > 0) {
      ctx.font = `800 15px ${TEXT_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(60,0,0,.75)';
      ctx.strokeText('!', e.x, e.y - e.r - 22); ctx.fillStyle = '#ffd84d'; ctx.fillText('!', e.x, e.y - e.r - 22);
    }
  },

  _beetleBody(ctx, o) {
    const flash = o.flash;
    const shell = flash ? '#ffffff' : (o.boss ? '#5a3418' : '#6b4423');
    const shellHi = flash ? '#ffffff' : (o.boss ? '#8a5427' : '#96683a');
    const darkc = flash ? '#ffffff' : '#2e1b0c';
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.angle);
    ctx.scale(o.size, o.size);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // kaki
    ctx.strokeStyle = darkc; ctx.lineWidth = 2.5;
    const ph = o.phase || 0;
    const legX = [9, 0, -9];
    for (let i = 0; i < 3; i++) {
      for (const side of [-1, 1]) {
        const step = o.moving ? Math.sin(ph * 2 + i * 2.1 + (side > 0 ? Math.PI : 0)) * 3 : 0;
        ctx.beginPath();
        ctx.moveTo(legX[i], side * 10);
        ctx.lineTo(legX[i] + step * 0.7 + (i - 1) * 2, side * 20);
        ctx.lineTo(legX[i] + step * 1.5 + (i - 1) * 5, side * 26);
        ctx.stroke();
      }
    }
    // perisai sayap
    ctx.fillStyle = shell;
    ctx.beginPath(); ctx.ellipse(-4, 0, 22, 16, 0, 0, 7); ctx.fill();
    ctx.fillStyle = shellHi;
    ctx.beginPath(); ctx.ellipse(-6, -4, 16, 9, -0.15, 0, 7); ctx.fill();
    // garis belah
    ctx.strokeStyle = darkc; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-25, 0); ctx.lineTo(15, 0); ctx.stroke();
    if (o.boss) {
      ctx.fillStyle = '#e8b24a';
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-16 + i * 9, -6 + (i % 2) * 10, 2.6, 0, 7); ctx.fill(); }
      if (o.enraged) {
        ctx.fillStyle = 'rgba(255,80,60,0.5)';
        ctx.beginPath(); ctx.ellipse(-4, 0, 22, 16, 0, 0, 7); ctx.fill();
      }
    }
    // dada
    ctx.fillStyle = flash ? '#fff' : (o.boss ? '#4a2b12' : '#57361b');
    ctx.beginPath(); ctx.ellipse(13, 0, 10, 12, 0, 0, 7); ctx.fill();
    // kepala
    ctx.fillStyle = darkc;
    ctx.beginPath(); ctx.ellipse(23, 0, 7.5, 6.8, 0, 0, 7); ctx.fill();
    // cula
    ctx.strokeStyle = darkc; ctx.lineWidth = o.boss ? 5 : 3.6;
    ctx.beginPath();
    ctx.moveTo(26, -3.5);
    ctx.quadraticCurveTo(36, -11, 42, -2);
    ctx.stroke();
    ctx.strokeStyle = flash ? '#fff' : (o.boss ? '#c99a56' : '#8b6238'); ctx.lineWidth = o.boss ? 2 : 1.3;
    ctx.beginPath();
    ctx.moveTo(27, -4.4);
    ctx.quadraticCurveTo(36, -11, 41.5, -3);
    ctx.stroke();
    // mata
    ctx.fillStyle = '#ffdf7a';
    ctx.beginPath(); ctx.arc(25.5, -5, 1.9, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(25.5, 5, 1.9, 0, 7); ctx.fill();
    ctx.fillStyle = '#1a0f07';
    ctx.beginPath(); ctx.arc(26.2, -5, 0.9, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(26.2, 5, 0.9, 0, 7); ctx.fill();
    ctx.restore();
  },

  _spiderBody(ctx, o) {
    const c = o.flash ? '#ffffff' : '#241f2e';
    const c2 = o.flash ? '#ffffff' : '#3a3348';
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.angle);
    ctx.scale(o.size, o.size);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // 8 kaki
    ctx.strokeStyle = c; ctx.lineWidth = 2.3;
    const ph = o.phase || 0;
    for (let i = 0; i < 4; i++) {
      for (const side of [-1, 1]) {
        const wig = Math.sin(ph * 2 + i * 1.5 + (side > 0 ? Math.PI : 0)) * (o.moving ? 2.6 : 0.8);
        const bx = 6 - i * 4.2;
        const spread = [1, 0.35, -0.35, -1][i];
        ctx.beginPath();
        ctx.moveTo(bx, side * 5);
        ctx.lineTo(bx + spread * 9 + wig * 0.6, side * 16);
        ctx.lineTo(bx + spread * 20 + wig * 1.4, side * (24 + (i === 1 || i === 2 ? 4 : 0)));
        ctx.stroke();
      }
    }
    // perut
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(-11, 0, 13.5, 11.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = c2;
    ctx.beginPath(); ctx.ellipse(-12, -3, 8, 5, -0.2, 0, 7); ctx.fill();
    // pola jam pasir merah
    ctx.fillStyle = o.flash ? '#fff' : '#e5483b';
    ctx.beginPath(); ctx.moveTo(-11, -4); ctx.lineTo(-7, 0); ctx.lineTo(-11, 4); ctx.lineTo(-15, 0); ctx.closePath(); ctx.fill();
    // kepala
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(8, 0, 8, 7, 0, 0, 7); ctx.fill();
    // mata merah
    ctx.fillStyle = '#ff5b4a';
    [[11, -3.2], [11, 3.2], [13, -1.2], [13, 1.2]].forEach(([mx, my]) => {
      ctx.beginPath(); ctx.arc(mx, my, 1.3, 0, 7); ctx.fill();
    });
    // taring
    ctx.strokeStyle = o.flash ? '#fff' : '#d9d0e8'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(14, -2.2); ctx.lineTo(18.5, -0.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, 2.2); ctx.lineTo(18.5, 0.8); ctx.stroke();
    ctx.restore();
  },

  /* ================= MINIMAP ================= */
  minimap(G, mcanvas) {
    if (!mcanvas) return;
    const mw = mcanvas.width, mh = mcanvas.height;
    if (!this._mctx) this._mctx = mcanvas.getContext('2d');
    const c = this._mctx;
    const sx = mw / World.W, sy = mh / World.H;
    c.clearRect(0, 0, mw, mh);
    c.fillStyle = 'rgba(22,58,36,0.82)';
    c.fillRect(0, 0, mw, mh);
    // zona
    c.fillStyle = 'rgba(255,220,120,0.16)';
    c.beginPath(); c.ellipse(World.PICNIC.x * sx, World.PICNIC.y * sy, 26, 18, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(60,160,80,0.35)';
    c.beginPath(); c.arc(World.TREE.x * sx, World.TREE.y * sy, 24, 0, 7); c.fill();
    // makanan
    for (const f of G.foods) {
      const def = DATA.items[f.id];
      c.fillStyle = def.special ? def.glow : (def.rare || def.food >= 5 ? '#ffe066' : 'rgba(255,236,180,0.7)');
      const r = def.special || def.rare ? 2.2 : 1.4;
      c.beginPath(); c.arc(f.x * sx, f.y * sy, r, 0, 7); c.fill();
    }
    // koloni
    for (const a of G.ants) {
      if (a.down > 0) continue;
      c.fillStyle = a.type === 'soldier' ? '#9be37a' : 'rgba(170,230,150,0.75)';
      c.beginPath(); c.arc(a.x * sx, a.y * sy, 1.6, 0, 7); c.fill();
    }
    // musuh
    for (const e of G.enemies) {
      c.fillStyle = e.boss ? '#ff2d1f' : '#ff6a55';
      c.beginPath(); c.arc(e.x * sx, e.y * sy, e.boss ? 4 : 2.2, 0, 7); c.fill();
      if (e.boss) { c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.stroke(); }
    }
    // sarang
    c.fillStyle = '#ffd84d';
    c.beginPath(); c.arc(World.NEST.x * sx, World.NEST.y * sy, 3.6, 0, 7); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 1; c.stroke();
    // pemain
    const p = G.player;
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(p.x * sx, p.y * sy, 3, 0, 7); c.fill();
    c.strokeStyle = '#1b2a1b'; c.lineWidth = 1.5; c.stroke();
    // bingkai
    c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 2;
    c.strokeRect(1, 1, mw - 2, mh - 2);
  }
};
