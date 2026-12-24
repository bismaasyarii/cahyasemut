/* ============================================================
   PERJUANGAN SEMUT — ENGINE
   Simulasi halaman: pemain, makanan, koloni, musuh, raid, cuaca.
   (Penggambaran ada di render.js)
   ============================================================ */

const Engine = {
  canvas: null, ctx: null,
  state: null,
  player: null,
  foods: [], enemies: [], ants: [], particles: [], floaters: [], splashes: [],
  cam: { x: 0, y: 0 }, zoom: 1, vw: 0, vh: 0, cssW: 0, cssH: 0, dpr: 1,
  clock: 0, shake: 0, hurtFlash: 0,
  raid: null, boss: null, bossWarnT: 0, enrageT: 0, _enrageAnnounced: false,
  puddleLevel: 0,
  lightning: 0, lightningT: 9,
  spawnTimer: 0.4, specialTimer: 1.5, wildTimer: 3.5, objTimer: 0, fullMsgT: 0,
  nightRaidArmed: true,
  input: { mx: 0, my: 0, held: false },
  _attackQueued: false,

  init(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.state = Game.state;
    this.reset();
    Render.resize(this);
  },

  reset() {
    const C = DATA.config, N = World.NEST;
    this.player = {
      x: N.x + 20, y: N.y + 150, angle: -Math.PI / 2, hp: C.playerHp, maxHp: C.playerHp,
      carry: [], phase: 0, moving: false, atkCd: 0, invuln: 0, down: 0, hitFlash: 0,
      biteAnim: 0, lunge: 0, attackDir: 0
    };
    this.foods = []; this.enemies = []; this.ants = [];
    this.particles = []; this.floaters = []; this.splashes = [];
    this.raid = null; this.boss = null; this.bossWarnT = 0; this.enrageT = 0; this._enrageAnnounced = false;
    this.shake = 0; this.hurtFlash = 0; this.nightRaidArmed = true;
    this.spawnTimer = 0.3; this.specialTimer = 1.5; this.wildTimer = 4; this.objTimer = 0;
    this._attackQueued = false;
    this.puddleLevel = this._puddleTarget();
    this.cam.x = this.player.x; this.cam.y = this.player.y;
    this.syncColony();
    for (let i = 0; i < 14; i++) this.spawnFoodRandom(i < 6 ? 'nest' : null, true);
    // beri sedikit makanan awal di dekat sarang
    for (let i = 0; i < 5; i++) {
      const p = this._ringPoint(World.NEST.x, World.NEST.y, 130, 260);
      this.spawnFood(['remah', 'nasi', 'buah', 'daun', 'remah'][i % 5], p.x, p.y, true);
    }
  },

  /* dipanggil Game.startChapter / load */
  onChapterStart() {
    const ch = Game.chapter();
    this.enemies = []; this.raid = null; this.boss = null; this.bossWarnT = 0;
    this._enrageAnnounced = false; this.enrageT = 0;
    const p = this.player;
    p.x = World.NEST.x + 10; p.y = World.NEST.y + 150; p.angle = -Math.PI / 2;
    p.hp = p.maxHp; p.down = 0; p.invuln = 1.2; p.atkCd = 0;
    this.cam.x = p.x; this.cam.y = p.y;
    this.nightRaidArmed = true;
    this.objTimer = 0;
    if (ch) {
      this.state.pendingRaid = ch.raidAfter || 0;
      if (ch.weather) this.state.weather = ch.weather;
      if (ch.boss) this.state.bossSpawned = false;
    }
    if (this.state.weather !== 'hujan' && this.state.weather !== 'badai') {
      for (const f of this.foods) f.wash = null;
    }
  },

  /* ================= MODIFIKASI STATE ================= */
  _puddleTarget() {
    const w = this.state.weather;
    return w === 'badai' ? 1 : (w === 'hujan' ? 0.72 : 0);
  },

  playerSlow() {
    let w = 0;
    for (const id of this.player.carry) w += DATA.items[id].weight || 1;
    return Math.min(0.34, w * 0.014);
  },

  inPuddle(x, y) {
    for (let i = 0; i < World.PUDDLES.length; i++) {
      const r = World.PUDDLES[i].max * this.puddleLevel;
      if (r > 26 && dist(x, y, World.PUDDLES[i].x, World.PUDDLES[i].y) < r * 0.86) return true;
    }
    return false;
  },

  syncColony() {
    const C = this.state.colony;
    const caps = { worker: 12, soldier: 9, scout: 5 };
    const want = {
      worker: Math.min(caps.worker, C.workers),
      soldier: Math.min(caps.soldier, C.soldiers),
      scout: Math.min(caps.scout, C.scouts)
    };
    const have = { worker: 0, soldier: 0, scout: 0 };
    for (const a of this.ants) have[a.type]++;
    for (const type in want) {
      while (have[type] < want[type]) {
        this.ants.push(this._makeAnt(type));
        have[type]++;
      }
      while (have[type] > want[type]) {
        const idx = this.ants.map(a => a.type).lastIndexOf(type);
        if (idx >= 0) this.ants.splice(idx, 1);
        have[type]--;
      }
    }
  },

  _makeAnt(type) {
    const N = World.NEST, a = rand(0, Math.PI * 2), r = rand(26, 70);
    return {
      type, x: N.x + Math.cos(a) * r, y: N.y + Math.sin(a) * r, angle: a,
      hp: type === 'soldier' ? DATA.config.soldierHp : 20,
      maxHp: type === 'soldier' ? DATA.config.soldierHp : 20,
      down: 0, state: 'wander', carry: null, target: null, biteCd: rand(0, 0.4),
      phase: rand(0, 6), tx: N.x, ty: N.y, wait: rand(0.2, 1.2), moving: false,
      homeA: a, homeR: r, scanT: rand(0, 0.6), lunge: 0
    };
  },

  /* ================= SPAWN ================= */
  _wpick(table) {
    let total = 0;
    for (const k in table) total += table[k];
    let r = Math.random() * total;
    for (const k in table) { r -= table[k]; if (r <= 0) return k; }
    return Object.keys(table)[0];
  },

  _ringPoint(cx, cy, r1, r2) {
    const a = rand(0, Math.PI * 2), r = rand(r1, r2);
    return { x: clamp(cx + Math.cos(a) * r, 50, World.W - 50), y: clamp(cy + Math.sin(a) * r, 50, World.H - 50) };
  },

  spawnFood(id, x, y, silent) {
    id = id || 'remah';
    const def = DATA.items[id];
    const f = {
      id, x, y, r: 15, born: this.clock, wash: null, claimedBy: null,
      bob: rand(0, Math.PI * 2), near: dist(x, y, World.NEST.x, World.NEST.y) < 560,
      special: !!def.special
    };
    this.foods.push(f);
    if (!silent) this.burst(x, y, def.rare || def.special || def.food >= 5 ? '#ffe066' : 'rgba(255,255,255,.8)', 4, 40);
    return f;
  },

  spawnFoodRandom(zone, silent) {
    const ch = Game.chapter();
    const scouts = this.state.colony.scouts;
    const picnic = !!(ch && ch.picnic);
    const near = this.foods.filter(f => f.near && !f.special).length;
    if (near >= DATA.config.maxNearNestFood) zone = zone === 'nest' ? null : zone;

    if (zone === null || zone === undefined) {
      if (picnic && Math.random() < 0.6) zone = 'picnic';
      else zone = this._wpick({ nest: near < DATA.config.maxNearNestFood ? 3.2 : 0, tree: 2.2, flower: 1.4, log: 1.3, random: 1.6 });
    }

    let table;
    if (zone === 'tree') table = { buah: 30, semangka: 10, daun: 22, jamur: 10, remah: 14, biskuit: 6, madu: 3 * (1 + scouts * 0.35), permen: 5 };
    else if (zone === 'flower') table = { madu: 13 * (1 + scouts * 0.35), permen: 18, nasi: 16, remah: 14, daun: 22, buah: 10, biskuit: 6 };
    else if (zone === 'log') table = { jamur: 36, daun: 22, remah: 20, nasi: 10, biskuit: 10, madu: 3 * (1 + scouts * 0.35) };
    else if (zone === 'picnic') table = picnic ? { keju: 22, kue: 20, roti: 16, semangka: 16, biskuit: 12, buah: 10, permen: 6 } : { keju: 18, kue: 18, roti: 12, semangka: 14, biskuit: 16, buah: 14, permen: 8 };
    else table = { remah: 28, nasi: 20, daun: 18, buah: 12, permen: 8, biskuit: 7, jamur: 5, madu: 2.5 * (1 + scouts * 0.35) };

    const id = this._wpick(table);
    let p = World.zonePoint(zone);
    if (dist(p.x, p.y, World.NEST.x, World.NEST.y) < 150) p = World.zonePoint(zone);
    if (dist(p.x, p.y, World.NEST.x, World.NEST.y) < 140) {
      const q = this._ringPoint(World.NEST.x, World.NEST.y, 170, 320);
      p.x = q.x; p.y = q.y;
    }
    return this.spawnFood(id, p.x, p.y, silent);
  },

  spawnEnemy(type, x, y, opts = {}) {
    const def = DATA.enemies[type];
    const hpMul = opts.hpMul || 1;
    const e = {
      type, def, x, y, angle: 0, hp: def.hp * hpMul, maxHp: def.hp * hpMul,
      r: def.r, atkCd: rand(0.2, 0.8), hitFlash: 0, stunned: 0, lunge: 0, phase: rand(0, 6),
      raid: !!opts.raid, minion: !!opts.minion, provoked: false, returning: false,
      homeX: opts.homeX !== undefined ? opts.homeX : x, homeY: opts.homeY !== undefined ? opts.homeY : y,
      tx: x, ty: y, wanderT: rand(0.5, 2), moving: false, boss: !!def.boss, bossKey: def.bossKey || null,
      spawnT: 0.45, enraged: false
    };
    this.enemies.push(e);
    return e;
  },

  spawnBoss(key) {
    const def = DATA.enemies[key];
    let x, y;
    if (key === 'kingBeetle') { x = World.LOG.x - 40; y = World.LOG.y - 130; }
    else { x = World.W - 90; y = 470; }
    const e = this.spawnEnemy(key, x, y, {});
    e.spawnT = 0.8;
    this.boss = e;
    this.state.bossSpawned = true;
    this.enrageT = 0; this._enrageAnnounced = false;
    UI.banner(`⚠️ ${def.name} muncul!`, 'danger');
    Sound.play('horn');
    this.shake = 8;
    if (key === 'redGeneral') this.startRaid(6, true);
    Game.onBossSpawned(key);
  },

  /* ================= RAID ================= */
  startRaid(total, isEscort) {
    if (this.raid) return;
    const base = total || (5 + this.state.raidCount * 2 + (this.state.chapter >= 5 ? 2 : 0));
    const totalN = Math.min(26, base);
    this.raid = {
      active: true, total: totalN, toSpawn: totalN, spawnEvery: 0.5, spawnTimer: 0.2,
      waveGap: 0, secondWave: Math.ceil(totalN * 0.4), escort: !!isEscort
    };
    if (!isEscort) {
      UI.banner('⚔️ Semut merah menyerang sarang!', 'danger');
      Sound.play('horn');
      this.shake = 6;
    } else {
      UI.banner('⚔️ Pasukan Panglima Merah menyerbu!', 'danger');
    }
  },

  _spawnRaidAnt() {
    const p = World.edgePoint();
    // pastikan muncul cukup jauh dari sarang
    let x = p.x, y = p.y;
    if (dist(x, y, World.NEST.x, World.NEST.y) < 480) {
      x = clamp(World.W - x, 70, World.W - 70);
      y = clamp(World.H - y, 70, World.H - 70);
      if (dist(x, y, World.NEST.x, World.NEST.y) < 480) { x = World.NEST.x; y = 70; }
    }
    const hpMul = 1 + Math.min(0.5, this.state.raidCount * 0.06);
    const e = this.spawnEnemy('redAnt', x, y, { raid: true, hpMul });
    e.spawnT = 0.5;
    this.burst(x, y, '#e04a36', 8, 60);
  },

  _finishRaid() {
    const wasEscort = this.raid && this.raid.escort;
    this.raid = null;
    if (wasEscort) return;
    const bonus = 10;
    const given = Game.rewardRaidBonus(bonus);
    UI.banner('🛡️ Serangan digagalkan!', 'good');
    this.addFloat(World.NEST.x, World.NEST.y - 70, `+${given} 🍞`, '#ffe066', 1.6);
    Sound.play('success');
    Game.onRaidSurvived();
  },

  nestBreached() {
    const lost = Game.onNestBreached();
    this.shake = 12; this.hurtFlash = 0.35;
    UI.banner(`💥 Sarang kebobolan! -${lost} 🍞`, 'danger');
    Sound.play('alarm');
    for (const e of this.enemies) if (e.raid) this.puff(e.x, e.y);
    this.enemies = this.enemies.filter(e => !e.raid);
    this.raid = null;
  },

  /* ================= EFEK ================= */
  addFloat(x, y, text, color, life) {
    this.floaters.push({ x, y, text, color: color || '#fff', life: life || 1.0, max: life || 1.0, vy: -34 });
    if (this.floaters.length > 40) this.floaters.shift();
  },

  burst(x, y, color, n, spd) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), v = rand(0.3, 1) * (spd || 70);
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.25, 0.55), max: 0.55,
        size: rand(2, 4.5), color
      });
    }
    if (this.particles.length > 220) this.particles.splice(0, this.particles.length - 220);
  },

  puff(x, y) {
    this.burst(x, y, 'rgba(230,225,210,.9)', 7, 50);
  },

  say(text, tone) {
    if (typeof UI !== 'undefined' && UI.toast) UI.toast(text, tone);
  },

  /* ================= PEMAIN ================= */
  requestAttack() { this._attackQueued = true; },

  doAttack(mods) {
    const p = this.player;
    if (p.down > 0 || p.atkCd > 0) return;
    p.atkCd = DATA.config.attackCd;
    p.biteAnim = 0.22;
    p.attackDir = p.angle;
    // cari musuh terdekat dalam jangkauan
    let best = null, bestD = 1e9;
    for (const e of this.enemies) {
      if (e.spawnT > 0.35) continue;
      const d = dist(p.x, p.y, e.x, e.y) - e.r * 0.55;
      if (d < DATA.config.attackRange && d < bestD) { bestD = d; best = e; }
    }
    if (best) {
      const dmg = Math.round(mods.dmg * rand(0.9, 1.12));
      best.hp -= dmg;
      best.hitFlash = 0.16; best.stunned = Math.max(best.stunned, best.boss ? 0.06 : 0.2);
      best.provoked = true;
      const a = Math.atan2(best.y - p.y, best.x - p.x);
      const kb = best.boss ? 4 : 22;
      best.x = clamp(best.x + Math.cos(a) * kb, 40, World.W - 40);
      best.y = clamp(best.y + Math.sin(a) * kb, 40, World.H - 40);
      this.burst(p.x + Math.cos(a) * 34, p.y + Math.sin(a) * 34, '#fff2a8', 6, 90);
      this.addFloat(best.x, best.y - best.r - 10, `-${dmg}`, '#fff2a8', 0.7);
      this.shake = Math.max(this.shake, 3);
      Sound.play(dmg > 16 ? 'hit' : 'bite');
      p.lunge = 0.14;
      if (best.hp <= 0) this.killEnemy(best, 'player');
    } else {
      Sound.play('swipe');
      const ax = p.x + Math.cos(p.angle) * 42, ay = p.y + Math.sin(p.angle) * 42;
      this.burst(ax, ay, 'rgba(255,255,255,.55)', 2, 30);
    }
  },

  killEnemy(e, by) {
    const idx = this.enemies.indexOf(e);
    if (idx < 0) return;
    this.enemies.splice(idx, 1);
    const def = e.def;
    this.burst(e.x, e.y, e.type === 'redAnt' || e.type === 'redGeneral' ? '#ff7a5c' : '#d9c08a', e.boss ? 26 : 10, e.boss ? 150 : 90);
    Sound.play('die');
    // hadiah makanan
    if (e.boss) {
      this.shake = 12;
      UI.banner(`🏆 ${def.name} dikalahkan!`, 'good');
      const loot = e.bossKey === 'kingBeetle' ? ['jamur', 'buah', 'jamur', 'biskuit'] : ['roti', 'keju', 'semangka', 'kue'];
      loot.forEach((id, i) => {
        const a = i / loot.length * Math.PI * 2 + 0.4;
        this.spawnFood(id, clamp(e.x + Math.cos(a) * 64, 50, World.W - 50), clamp(e.y + Math.sin(a) * 64, 50, World.H - 50));
      });
      if (this.boss === e) this.boss = null;
      if (e.bossKey === 'redGeneral') {
        for (const o of this.enemies) if (o.raid || o.type === 'redAnt') this.puff(o.x, o.y);
        this.enemies = this.enemies.filter(o => !(o.raid || o.type === 'redAnt'));
        this.raid = null;
      }
    } else {
      let chance = 0, id = 'remah';
      if (e.type === 'redAnt') { chance = 0.22; id = pick(['remah', 'nasi', 'permen']); }
      else if (e.type === 'beetle') { chance = 0.6; id = pick(['jamur', 'buah', 'daun']); }
      else if (e.type === 'spider') { chance = 0.45; id = pick(['buah', 'madu', 'biskuit']); }
      if (Math.random() < chance) this.spawnFood(id, clamp(e.x + rand(-14, 14), 50, World.W - 50), clamp(e.y + rand(-14, 14), 50, World.H - 50));
    }
    Game.registerKill(e);
    if (this.raid && !e.raid) { /* tetap cek di update */ }
  },

  hurtPlayer(dmg, srcX, srcY) {
    const p = this.player;
    if (p.invuln > 0 || p.down > 0) return;
    const d = Math.max(1, Math.round(dmg * rand(0.9, 1.1)));
    p.hp -= d;
    p.invuln = 0.6; p.hitFlash = 0.25;
    this.hurtFlash = Math.max(this.hurtFlash, 0.28);
    this.shake = Math.max(this.shake, 6);
    const a = Math.atan2(p.y - srcY, p.x - srcX);
    p.x = clamp(p.x + Math.cos(a) * 26, 40, World.W - 40);
    p.y = clamp(p.y + Math.sin(a) * 26, 40, World.H - 40);
    this.addFloat(p.x, p.y - 34, `-${d}`, '#ff8a7a', 0.8);
    this.burst(p.x, p.y, '#ff6b5a', 6, 80);
    Sound.play('hurt');
    if (p.hp <= 0) {
      p.hp = 0; p.down = Game.mods().respawnTime;
      // jatuhkan bawaan
      const offs = p.carry.slice();
      p.carry = [];
      offs.forEach((id, i) => {
        const ang = i / Math.max(1, offs.length) * Math.PI * 2 + rand(-0.3, 0.3);
        this.spawnFood(id, clamp(p.x + Math.cos(ang) * rand(34, 66), 50, World.W - 50), clamp(p.y + Math.sin(ang) * rand(34, 66), 50, World.H - 50));
      });
      UI.banner('💫 Kecil pingsan! Bangun kembali di sarang...', 'danger');
      Sound.play('alarm');
    }
  },

  hurtAnt(ant, dmg) {
    if (ant.down > 0) return;
    ant.hp -= dmg;
    this.addFloat(ant.x, ant.y - 26, `-${Math.round(dmg)}`, '#ffb199', 0.6);
    if (ant.hp <= 0) {
      ant.hp = 0; ant.down = 9; ant.carry = null; ant.state = 'wander'; ant.target = null;
      this.puff(ant.x, ant.y);
      this.addFloat(ant.x, ant.y - 34, '😵', '#fff', 1.0);
    }
  },

  _pickup() {
    const p = this.player, mods = Game.mods();
    if (p.carry.length >= mods.carryCap) return;
    let best = null, bestD = 1e9;
    for (const f of this.foods) {
      const d = dist(p.x, p.y, f.x, f.y);
      if (d < 36 && d < bestD) { bestD = d; best = f; }
    }
    if (!best) return;
    this.foods.splice(this.foods.indexOf(best), 1);
    p.carry.push(best.id);
    Sound.play('pickup');
    const def = DATA.items[best.id];
    this.addFloat(p.x, p.y - 34, def.emoji, def.glow || '#ffffff', 0.7);
    this.burst(best.x, best.y, def.glow || 'rgba(255,255,255,.8)', 3, 36);
  },

  _deposit() {
    const p = this.player, mods = Game.mods();
    if (!p.carry.length) return;
    const ids = p.carry.slice();
    p.carry = [];
    const sum = Game.deliver(ids);
    const parts = [];
    if (sum.food > 0) parts.push(`+${sum.food} 🍞`);
    if (sum.leaves > 0) parts.push(`+${sum.leaves} 🍃`);
    if (sum.obat > 0) parts.push(`+${sum.obat} 🌿`);
    if (sum.embun > 0) parts.push(`+${sum.embun} 💧`);
    if (sum.wasted > 0) parts.push('Gudang penuh!');
    if (parts.length) this.addFloat(World.NEST.x, World.NEST.y - 62, parts.join('  '), '#fff6cf', 1.25);
    this.burst(World.NEST.x, World.NEST.y - 10, '#ffe27a', 10, 80);
    Sound.play(sum.wasted > 0 && sum.food + sum.leaves + sum.obat + sum.embun === 0 ? 'error' : 'deposit');
    Game.checkObjectives();
  },

  /* ================= UPDATE UTAMA ================= */
  update(dt) {
    const S = this.state;
    if (!S) return;
    dt = Math.min(dt, 0.05);
    this.clock += dt;
    const mods = Game.mods();
    const C = DATA.config;
    const ch = Game.chapter();

    /* --- waktu & cuaca --- */
    const prev = S.time;
    S.time += dt / C.dayLength;
    if (S.time >= 1) {
      S.time -= 1;
      this._newDay();
    } else {
      // malam tiba -> peluang raid
      if (prev < 0.8 && S.time >= 0.8) {
        if (ch && ch.boss && !S.chapterProg.boss) { /* boss chapter: jangan raid tambahan */ }
        else if (this.nightRaidArmed && !this.raid && S.pendingRaid <= 0 && (!ch || !ch.weather || ch.weather === 'cerah' || ch.weather === 'mendung') && (S.chapter >= 3 || S.freeMode)) {
          const chance = S.freeMode ? 0.7 : 0.42;
          if (Math.random() < chance) this.startRaid();
        }
        this.nightRaidArmed = false;
      }
      if (S.time < 0.2) this.nightRaidArmed = true;
    }

    // level genangan
    this.puddleLevel = lerp(this.puddleLevel, this._puddleTarget(), Math.min(1, dt * 0.22));
    const wet = S.weather === 'hujan' || S.weather === 'badai';

    // kilat saat badai
    if (S.weather === 'badai') {
      this.lightningT -= dt;
      if (this.lightningT <= 0) {
        this.lightningT = rand(6, 13); this.lightning = 0.3;
        if (typeof Sound !== 'undefined') Sound.play('thunder');
      }
    }
    if (this.lightning > 0) this.lightning -= dt;

    /* --- pemain --- */
    this._updatePlayer(dt, mods, S);

    /* --- koloni --- */
    this._updateAnts(dt, mods, S);

    /* --- musuh --- */
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e) continue;
      if (e.spawnT > 0) { e.spawnT -= dt; continue; }
      this._enemyUpdate(e, dt, mods, S, ch);
    }
    this._separateEnemies();

    /* --- boss & raid --- */
    if (ch && ch.boss && !this.boss && !S.bossSpawned && (S.chapterProg.boss || 0) < 1) {
      this.bossWarnT += dt;
      if (this.bossWarnT >= 2.4) this.spawnBoss(ch.boss);
    }
    if (S.pendingRaid > 0 && !this.raid) {
      S.pendingRaid -= dt;
      if (S.pendingRaid <= 0) { S.pendingRaid = 0; this.startRaid(); }
    }
    if (this.raid) {
      if (this.raid.toSpawn > 0) {
        this.raid.spawnTimer -= dt;
        if (this.raid.spawnTimer <= 0) {
          this._spawnRaidAnt();
          this.raid.toSpawn--;
          this.raid.spawnTimer = this.raid.spawnEvery;
          if (this.raid.toSpawn === this.raid.secondWave) this.raid.waveGap = 11;
        }
      } else if (this.raid.waveGap > 0) {
        this.raid.waveGap -= dt;
      }
      if (this.raid.toSpawn <= 0 && this.raid.waveGap <= 0 && !this.boss && !this.enemies.some(e => e.raid)) {
        this._finishRaid();
      }
    }

    /* --- spawn makanan --- */
    const S2 = this.state;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const base = (ch && ch.picnic) ? 0.62 : 1.0;
      this.spawnTimer = base * rand(0.8, 1.2);
      if (this.foods.length < C.maxWorldFood) this.spawnFoodRandom(null, true);
    }
    // obat & embun
    if (ch && ch.spawnSpecial) {
      this.specialTimer -= dt;
      if (this.specialTimer <= 0) {
        this.specialTimer = 3.0;
        const needObat = S.chapterProg.obat < ch.objectives.find(o => o.type === 'obat').target;
        const needEmbun = S.chapterProg.embun < ch.objectives.find(o => o.type === 'embun').target;
        const onMapObat = this.foods.filter(f => f.id === 'obat').length;
        const onMapEmbun = this.foods.filter(f => f.id === 'embun').length;
        if (needObat && onMapObat < 3) { const p = World.zonePoint('herb'); this.spawnFood('obat', p.x, p.y, true); }
        if (needEmbun && onMapEmbun < 3) { const p = World.zonePoint('flower'); this.spawnFood('embun', p.x, p.y, true); }
      }
    }
    // makanan hanyut saat hujan
    if (wet) {
      for (const f of this.foods) {
        if (f.special) continue;
        if (f.wash === null) f.wash = rand(13, 23) * (S.weather === 'badai' ? 0.72 : 1);
      }
    }
    for (let i = this.foods.length - 1; i >= 0; i--) {
      const f = this.foods[i];
      if (f.wash !== null) {
        if (!wet) { f.wash = null; continue; }
        f.wash -= dt;
        if (f.wash <= 0) {
          if (f.claimedBy) { /* biarkan pekerja mendeteksi hilang */ }
          this.foods.splice(i, 1);
          this.puff(f.x, f.y);
          this.splashes.push({ x: f.x, y: f.y, life: 0.6, max: 0.6 });
        }
      }
    }

    /* --- musuh liar --- */
    this.wildTimer -= dt;
    if (this.wildTimer <= 0) {
      this.wildTimer = rand(5, 8);
      this._trySpawnWild(ch, S);
    }

    /* --- partikel / floater / gelombang --- */
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.life -= dt; f.y += f.vy * dt; f.vy *= 0.94;
      if (f.life <= 0) this.floaters.splice(i, 1);
    }
    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const s = this.splashes[i]; s.life -= dt;
      if (s.life <= 0) this.splashes.splice(i, 1);
    }

    /* --- tujuan berbasis waktu --- */
    if (ch) {
      const timeObj = ch.objectives.find(o => o.type === 'time');
      if (timeObj) {
        S.chapterProg.time = Math.min(timeObj.target, (S.chapterProg.time || 0) + dt);
      }
    }
    this.objTimer += dt;
    if (this.objTimer >= 0.4) { this.objTimer = 0; Game.checkObjectives(); }

    /* pulihkan sarang saat aman */
    if (S.nestHp < mods.nestMaxHp) {
      const raiding = this.raid && (this.raid.toSpawn > 0 || this.enemies.some(e => e.raid));
      if (!raiding) S.nestHp = Math.min(mods.nestMaxHp, S.nestHp + (1.5 + mods.nestRegen) * dt);
    }

    /* --- kamera & efek layar --- */
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
    if (this.hurtFlash > 0) this.hurtFlash -= dt;
    this._updateCamera(dt);
  },

  _newDay() {
    const S = this.state;
    S.day++;
    const pop = S.colony.workers + S.colony.soldiers + S.colony.scouts;
    const meal = Math.max(1, Math.ceil(pop * 0.5));
    if (S.food >= meal) S.food -= meal;
    else S.food = 0;
    const ch = Game.chapter();
    if (!ch || !ch.weather) {
      if (S.weather === 'hujan' || S.weather === 'badai') S.weather = Math.random() < 0.6 ? 'cerah' : 'mendung';
      else S.weather = this._wpick({ cerah: 55, mendung: 25, hujan: 20 });
    } else {
      S.weather = ch.weather;
    }
    // laba-laba pergi saat fajar
    for (const e of this.enemies) if (e.type === 'spider') this.puff(e.x, e.y);
    this.enemies = this.enemies.filter(e => e.type !== 'spider');
    // pemulihan pemain
    if (this.player.down <= 0) this.player.hp = this.player.maxHp;
    Game.onNewDay(S.day, S.weather, meal);
    UI.banner(`🌅 Hari ke-${S.day} — ${DATA.weatherNames[S.weather]}`, 'info');
  },

  _updatePlayer(dt, mods, S) {
    const p = this.player;
    const N = World.NEST;
    if (p.atkCd > 0) p.atkCd -= dt;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.hitFlash > 0) p.hitFlash -= dt;
    if (p.biteAnim > 0) p.biteAnim -= dt;
    if (p.lunge > 0) p.lunge -= dt;
    if (this.fullMsgT > 0) this.fullMsgT -= dt;

    if (p.down > 0) {
      p.down -= dt;
      p.moving = false;
      if (p.down <= 0) {
        p.x = N.x + rand(-20, 20); p.y = N.y + 130;
        p.hp = p.maxHp; p.invuln = 1.6; p.angle = -Math.PI / 2;
        this.addFloat(p.x, p.y - 36, 'Bangun! 💪', '#b6ffb0', 1.1);
        Sound.play('heal');
      }
      return;
    }

    const ix = this.input.mx, iy = this.input.my;
    const mag = Math.sqrt(ix * ix + iy * iy);
    p.moving = mag > 0.12;
    if (p.moving) {
      const nx = ix / Math.max(1, mag), ny = iy / Math.max(1, mag);
      let spd = mods.speed * (1 - this.playerSlow());
      if (this.inPuddle(p.x, p.y)) spd *= 0.62;
      if (p.lunge > 0) spd *= 1.5;
      p.x = clamp(p.x + nx * spd * dt, 36, World.W - 36);
      p.y = clamp(p.y + ny * spd * dt, 36, World.H - 36);
      // rotasi halus ke arah gerak
      const target = Math.atan2(ny, nx);
      let diff = target - p.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.angle += diff * Math.min(1, dt * 16);
      p.phase += dt * (spd / 22);
    }

    // serangan
    if ((this.input.held || this._attackQueued) && p.atkCd <= 0) this.doAttack(mods);
    this._attackQueued = false;

    // ambil makanan otomatis
    this._pickup();
    if (p.carry.length >= mods.carryCap && this.fullMsgT <= 0) {
      for (const f of this.foods) {
        if (dist(p.x, p.y, f.x, f.y) < 34) {
          this.addFloat(p.x, p.y - 36, 'Angkutan penuh!', '#ffd9a0', 0.9);
          this.fullMsgT = 1.4;
          break;
        }
      }
    }

    // simpan ke sarang
    if (p.carry.length && dist(p.x, p.y, N.x, N.y) < DATA.config.depositRadius) this._deposit();
  },

  _updateAnts(dt, mods, S) {
    const N = World.NEST, C = DATA.config;
    const player = this.player;
    for (const a of this.ants) {
      if (a.lunge > 0) a.lunge -= dt;
      if (a.biteCd > 0) a.biteCd -= dt;
      if (a.type === 'soldier') {
        if (a.down > 0) {
          a.down -= dt;
          if (a.down <= 0) {
            a.hp = a.maxHp; a.x = N.x + rand(-30, 30); a.y = N.y + rand(20, 60); a.angle = -Math.PI / 2;
            this.addFloat(a.x, a.y - 26, '🛡️ siap!', '#c8ffbf', 0.9);
          }
          continue;
        }
        this._soldierAI(a, dt, mods);
      } else if (a.type === 'worker') {
        this._workerAI(a, dt, S);
      } else {
        this._scoutAI(a, dt);
      }
      // hindari tumpang tindih dengan pemain sedikit
      const dp = dist(a.x, a.y, player.x, player.y);
      if (dp < 16 && dp > 0.01) {
        const ang = Math.atan2(a.y - player.y, a.x - player.x);
        a.x += Math.cos(ang) * (16 - dp) * 0.5; a.y += Math.sin(ang) * (16 - dp) * 0.5;
      }
    }
  },

  _soldierAI(a, dt, mods) {
    const N = World.NEST, player = this.player;
    // cari musuh terdekat yang dekat sarang atau pemain
    let best = null, bestD = 1e9;
    for (const e of this.enemies) {
      if (e.spawnT > 0.2) continue;
      const dSelf = dist(a.x, a.y, e.x, e.y);
      const nearNest = dist(e.x, e.y, N.x, N.y) < 470;
      const nearPlayer = dist(e.x, e.y, player.x, player.y) < 430;
      if ((nearNest || nearPlayer || e.provoked) && dSelf < bestD) { best = e; bestD = dSelf; }
    }
    if (best) {
      a.target = best;
      const d = bestD;
      const reach = best.r + 20;
      if (d > reach) {
        this._moveToward(a, best.x, best.y, DATA.config.soldierSpeed * (a.lunge > 0 ? 1.5 : 1), dt);
      } else {
        a.moving = false;
        a.angle = Math.atan2(best.y - a.y, best.x - a.x);
        if (a.biteCd <= 0) {
          a.biteCd = 0.8; a.lunge = 0.16;
          const dmg = Math.round(DATA.config.soldierDmg * (1 + 0.15 * mods.posJagaLvl) * rand(0.9, 1.1));
          best.hp -= dmg; best.hitFlash = 0.12; best.stunned = Math.max(best.stunned, best.boss ? 0.03 : 0.12);
          best.provoked = true;
          this.addFloat(best.x, best.y - best.r - 8, `-${dmg}`, '#ffd9a0', 0.55);
          this.burst((a.x + best.x) / 2, (a.y + best.y) / 2, '#ffe7b0', 3, 50);
          if (best.hp <= 0) { this.killEnemy(best, 'soldier'); a.target = null; }
        }
      }
      return;
    }
    a.target = null;
    // patroli di sekitar sarang
    const dp = dist(a.x, a.y, a.tx, a.ty);
    if (dp < 14 || a.wait > 0) {
      a.moving = false;
      a.wait -= dt;
      if (a.wait <= 0) {
        const ang = rand(0, Math.PI * 2), r = rand(120, 270);
        a.tx = clamp(N.x + Math.cos(ang) * r, 60, World.W - 60);
        a.ty = clamp(N.y + Math.sin(ang) * r, 60, World.H - 60);
        a.wait = 0;
      }
    } else {
      this._moveToward(a, a.tx, a.ty, DATA.config.soldierSpeed * 0.55, dt);
    }
  },

  _workerAI(a, dt, S) {
    const N = World.NEST, C = DATA.config;
    if (a.state === 'wander') {
      if (a.carry) { a.state = 'return'; return; }
      a.scanT -= dt;
      if (a.scanT <= 0) {
        a.scanT = 0.45;
        let best = null, bestD = 1e9;
        for (const f of this.foods) {
          if (f.special) continue;
          if (f.claimedBy && f.claimedBy !== a) continue;
          const dn = dist(f.x, f.y, N.x, N.y);
          if (dn > C.workerSeekRadius) continue;
          const d = dist(a.x, a.y, f.x, f.y);
          if (d < bestD) { bestD = d; best = f; }
        }
        if (best) {
          best.claimedBy = a; a.target = best; a.state = 'seek';
        }
      }
      if (a.state === 'wander') {
        const dp = dist(a.x, a.y, a.tx, a.ty);
        if (dp < 14 || a.wait > 0) {
          a.moving = false; a.wait -= dt;
          if (a.wait <= 0) {
            const p = this._ringPoint(N.x, N.y, 40, 300);
            a.tx = p.x; a.ty = p.y;
            a.wait = rand(0.4, 1.8);
            if (dist(a.x, a.y, a.tx, a.ty) < 30) a.wait = 0.2;
          }
        } else {
          this._moveToward(a, a.tx, a.ty, C.workerSpeed * 0.6, dt);
          if (a.wait <= 0) a.wait = 0; // sudah berjalan
        }
      }
    } else if (a.state === 'seek') {
      const f = a.target;
      if (!f || this.foods.indexOf(f) < 0) {
        if (f) f.claimedBy = null;
        a.target = null; a.state = 'wander'; a.wait = 0; a.tx = a.x; a.ty = a.y;
        return;
      }
      const d = dist(a.x, a.y, f.x, f.y);
      if (d < 24) {
        this.foods.splice(this.foods.indexOf(f), 1);
        f.claimedBy = null;
        a.target = null; a.carry = f.id; a.state = 'return';
        this.burst(a.x, a.y, 'rgba(255,255,255,.7)', 2, 30);
      } else {
        this._moveToward(a, f.x, f.y, C.workerSpeed, dt);
      }
    } else if (a.state === 'return') {
      if (!a.carry) { a.state = 'wander'; return; }
      const d = dist(a.x, a.y, N.x, N.y);
      if (d < 62) {
        const id = a.carry; a.carry = null;
        const sum = Game.deliver([id]);
        const def = DATA.items[id];
        if (def.food) this.addFloat(N.x + rand(-20, 20), N.y - 46, `+${def.food} 🍞`, '#d8ffd0', 0.85);
        else if (def.leaf) this.addFloat(N.x + rand(-20, 20), N.y - 46, `+${def.leaf} 🍃`, '#d8ffd0', 0.85);
        this.burst(N.x, N.y - 8, '#c8f7a0', 3, 45);
        a.state = 'wander'; a.wait = 0.2; a.tx = a.x; a.ty = a.y;
        Game.checkObjectives();
      } else {
        this._moveToward(a, N.x, N.y, C.workerSpeed * (a.carry ? 0.86 : 1), dt);
      }
    }
  },

  _scoutAI(a, dt) {
    const N = World.NEST;
    if (a.carry) { a.carry = null; }
    const dp = dist(a.x, a.y, a.tx, a.ty);
    if (dp < 16 || a.wait > 0) {
      a.moving = false; a.wait -= dt;
      if (a.wait <= 0) {
        const p = this._ringPoint(N.x, N.y, 220, 760);
        a.tx = p.x; a.ty = p.y; a.wait = 0;
      }
    } else {
      this._moveToward(a, a.tx, a.ty, DATA.config.workerSpeed * 1.05, dt);
    }
  },

  _moveToward(a, tx, ty, speed, dt) {
    const dx = tx - a.x, dy = ty - a.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < 0.001) { a.moving = false; return; }
    const vx = dx / d * speed, vy = dy / d * speed;
    a.x = clamp(a.x + vx * dt, 34, World.W - 34);
    a.y = clamp(a.y + vy * dt, 34, World.H - 34);
    const target = Math.atan2(dy, dx);
    let diff = target - a.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    a.angle += diff * Math.min(1, dt * 14);
    a.phase += dt * (speed / 22);
    a.moving = true;
  },

  _enemyUpdate(e, dt, mods, S, ch) {
    const def = e.def, p = this.player, N = World.NEST;
    if (e.hitFlash > 0) e.hitFlash -= dt;
    if (e.atkCd > 0) e.atkCd -= dt;
    if (e.lunge > 0) e.lunge -= dt;
    if (e.stunned > 0) { e.stunned -= dt; e.moving = false; return; }

    // enrage Panglima Merah
    if (e.bossKey === 'redGeneral' && !e.enraged && e.hp <= e.maxHp * 0.5) {
      e.enraged = true;
      this.enrageT = 3.5;
      UI.banner('🔥 Panglima Merah mengamuk!', 'danger');
      Sound.play('horn');
      this.shake = 8;
    }
    if (e.enraged) {
      this.enrageT -= dt;
      if (this.enrageT <= 0) {
        this.enrageT = 13;
        for (let i = 0; i < 3; i++) {
          const q = this._ringPoint(e.x, e.y, 60, 120);
          const m = this.spawnEnemy('redAnt', clamp(q.x, 50, World.W - 50), clamp(q.y, 50, World.H - 50), { raid: true, minion: true });
          this.burst(m.x, m.y, '#e04a36', 6, 60);
        }
        UI.toast('Panglima memanggil bala bantuan!');
      }
    }

    const alive = p.down <= 0;
    const dNest = dist(e.x, e.y, N.x, N.y);
    const dPlayer = alive ? dist(e.x, e.y, p.x, p.y) : 1e9;
    let ant = null, antD = 1e9;
    for (const a of this.ants) {
      if (a.down > 0) continue;
      if (a.type === 'worker' && Math.random() > 0.02) { /* tetap bisa diserang */ }
      const dd = dist(e.x, e.y, a.x, a.y);
      if (dd < antD) { antD = dd; ant = a; }
    }
    const speedMul = e.enraged ? 1.18 : 1;
    const spd = def.speed * speedMul * (e.lunge > 0 ? 1.6 : 1);
    const toNest = e.raid || e.boss;

    if (toNest) {
      // musuh raid/boss: prioritas target terdekat yang mengganggu, lalu sarang
      const pClose = alive && dPlayer < 120;
      const aClose = ant && antD < 85;
      if (pClose && (!aClose || dPlayer <= antD + 26)) {
        if (dPlayer <= def.atkRange + 8) { e.moving = false; this._enemyHitPlayer(e, def); }
        else this._moveToward(e, p.x, p.y, spd, dt);
      } else if (aClose) {
        if (antD <= def.atkRange + 6) { e.moving = false; this._enemyHitAnt(e, ant, def); }
        else this._moveToward(e, ant.x, ant.y, spd, dt);
      } else {
        if (dNest <= 96 + e.r * 0.35) {
          e.moving = false;
          e.angle = Math.atan2(N.y - e.y, N.x - e.x);
          this._enemyHitNest(e, def);
        } else {
          this._moveToward(e, N.x, N.y, spd, dt);
        }
      }
      return;
    }

    // musuh liar
    const homeD = dist(e.x, e.y, e.homeX, e.homeY);
    if (!e.provoked && alive && dPlayer < def.aggro) e.provoked = true;
    if (e.provoked && homeD > 460) { e.provoked = false; e.returning = true; }
    if (e.provoked) {
      if (!alive) { e.provoked = false; e.returning = true; }
      else {
        let targetAnt = null;
        if (ant && ant.type === 'soldier' && antD < 62 && antD < dPlayer * 0.85) targetAnt = ant;
        if (targetAnt) {
          if (antD <= def.atkRange + 4) { e.moving = false; this._enemyHitAnt(e, targetAnt, def); }
          else this._moveToward(e, targetAnt.x, targetAnt.y, spd, dt);
        } else {
          if (dPlayer <= def.atkRange + 6) { e.moving = false; this._enemyHitPlayer(e, def); }
          else this._moveToward(e, p.x, p.y, spd, dt);
        }
        return;
      }
    }
    // kembali / berkeliaran di rumah
    e.returning = false;
    if (homeD > 40) {
      this._moveToward(e, e.homeX, e.homeY, def.speed * 0.55, dt);
    } else {
      e.wanderT -= dt;
      if (e.wanderT <= 0) {
        e.wanderT = rand(1.6, 3.6);
        e.tx = clamp(e.homeX + rand(-80, 80), 50, World.W - 50);
        e.ty = clamp(e.homeY + rand(-80, 80), 50, World.H - 50);
      }
      const d = dist(e.x, e.y, e.tx, e.ty);
      if (d > 12) this._moveToward(e, e.tx, e.ty, def.speed * 0.34, dt);
      else e.moving = false;
    }
  },

  _enemyHitPlayer(e, def) {
    if (e.atkCd > 0) return;
    e.atkCd = def.atkCd; e.lunge = 0.2;
    this.hurtPlayer(def.dmg, e.x, e.y);
  },

  _enemyHitAnt(e, ant, def) {
    if (e.atkCd > 0) return;
    e.atkCd = def.atkCd; e.lunge = 0.2;
    this.hurtAnt(ant, def.dmg);
  },

  _enemyHitNest(e, def) {
    if (e.atkCd > 0) return;
    e.atkCd = def.atkCd * 1.15; e.lunge = 0.22;
    const dmg = def.dmg * (e.boss ? 1.25 : 0.85);
    const hp = Game.damageNest(dmg);
    const N = World.NEST;
    const ang = Math.atan2(N.y - e.y, N.x - e.x);
    this.burst(N.x - Math.cos(ang) * 60, N.y - Math.sin(ang) * 46, '#d9b57f', 6, 70);
    this.addFloat(N.x + rand(-25, 25), N.y - 78, `-${Math.round(dmg)} 🛡️`, '#ffcf9a', 0.75);
    this.shake = Math.max(this.shake, 3);
    Sound.play('hit');
    if (hp <= 0) this.nestBreached();
  },

  _separateEnemies() {
    const arr = this.enemies;
    for (let i = 0; i < arr.length; i++) {
      const a = arr[i];
      for (let j = i + 1; j < arr.length; j++) {
        const b = arr[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const min = (a.r + b.r) * 0.8;
        const d2 = dx * dx + dy * dy;
        if (d2 > 0.01 && d2 < min * min) {
          const d = Math.sqrt(d2), push = (min - d) * 0.5;
          const nx = dx / d, ny = dy / d;
          if (!a.boss) { a.x -= nx * push; a.y -= ny * push; }
          if (!b.boss) { b.x += nx * push; b.y += ny * push; }
        }
      }
    }
  },

  _trySpawnWild(ch, S) {
    if (!ch && !S.freeMode) return;
    const chapterIdx = S.chapter;
    if (!S.freeMode && chapterIdx < 1) return; // bab 1 aman
    const wild = this.enemies.filter(e => !e.raid && !e.boss);
    const night = S.time >= 0.8 || S.time < 0.2;
    const maxWild = S.freeMode ? 6 : (chapterIdx >= 5 ? 5 : 4);
    if (wild.length >= maxWild) return;
    const farPoint = (minD) => {
      for (let k = 0; k < 8; k++) {
        const p = World.zonePoint(null);
        if (dist(p.x, p.y, World.NEST.x, World.NEST.y) > minD) return p;
      }
      return World.edgePoint();
    };
    const roll = Math.random();
    if (night) {
      if (chapterIdx >= 2 && wild.filter(e => e.type === 'spider').length < 2 && roll < 0.6) {
        const p = farPoint(300);
        this.spawnEnemy('spider', p.x, p.y, {});
      } else if (wild.filter(e => e.type === 'redAnt').length < 2 && roll < 0.85) {
        const p = farPoint(480);
        this.spawnEnemy('redAnt', p.x, p.y, {});
      }
      return;
    }
    // siang
    if (chapterIdx >= 2 && wild.filter(e => e.type === 'redAnt').length < 2 && roll < 0.55) {
      const p = farPoint(520);
      this.spawnEnemy('redAnt', p.x, p.y, {});
    } else if (chapterIdx >= 1 && wild.filter(e => e.type === 'beetle').length < 2 && roll < 0.72) {
      const p = World.zonePoint('log');
      const q = farPoint(280);
      this.spawnEnemy('beetle', q.x, q.y, {});
    }
  },

  _updateCamera(dt) {
    const p = this.player;
    const tx = p.down > 0 ? World.NEST.x : p.x;
    const ty = p.down > 0 ? World.NEST.y : p.y;
    const k = Math.min(1, dt * 5.5);
    this.cam.x += (tx - this.cam.x) * k;
    this.cam.y += (ty - this.cam.y) * k;
    const halfW = this.vw / 2, halfH = this.vh / 2;
    if (this.vw >= World.W) this.cam.x = World.W / 2;
    else this.cam.x = clamp(this.cam.x, halfW, World.W - halfW);
    if (this.vh >= World.H) this.cam.y = World.H / 2;
    else this.cam.y = clamp(this.cam.y, halfH, World.H - halfH);
  },

  /* dipanggil setelah upgrade / hatch / load */
  onModsChanged() {
    this.syncColony();
    const mods = Game.mods();
    if (this.state.nestHp > mods.nestMaxHp) this.state.nestHp = mods.nestMaxHp;
    if (this.player) this.player.maxHp = DATA.config.playerHp;
  }
};
