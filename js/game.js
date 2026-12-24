/* ============================================================
   PERJUANGAN SEMUT — GAME
   State, progresi bab, koloni, upgrade, simpan/muat.
   ============================================================ */

const Game = {
  state: null,
  lastSave: 0,

  defaultState() {
    const C = DATA.config;
    return {
      version: 1,
      chapter: 0,
      freeMode: false,
      chapterDone: false,
      food: C.startFood,
      leaves: C.startLeaves,
      colony: { workers: C.startWorkers, soldiers: C.startSoldiers, scouts: C.startScouts },
      upgrades: {},
      day: 1,
      time: C.startTime,
      weather: 'cerah',
      nestHp: C.nestHpBase,
      chapterProg: {},
      bank: { obat: 0, embun: 0 },
      raidCount: 0,
      pendingRaid: 0,
      bossSpawned: false,
      lastNightRaidDay: 0,
      stats: { totalFood: 0, totalLeaves: 0, kills: 0, killsRed: 0, hatched: 0, upgradesBought: 0, raidsSurvived: 0, daysPlayed: 1, playTime: 0, bosses: 0 },
      settings: { sfx: true, music: true },
      flags: { introSeen: false, ended: false }
    };
  },

  fresh() {
    const S = this.defaultState();
    return S;
  },

  init() {
    let S = null;
    try {
      const raw = localStorage.getItem(DATA.config.saveKey);
      if (raw) S = this._merge(JSON.parse(raw));
    } catch (e) { S = null; }
    if (!S) S = this.fresh();

    // perbaikan setelah muat
    if (typeof S.chapter !== 'number' || S.chapter < 0 || S.chapter > DATA.chapters.length - 1) S.chapter = 0;
    S.chapterDone = false;
    const ch = S.freeMode ? null : DATA.chapters[S.chapter];
    if (ch) {
      if (ch.boss && !((S.chapterProg.boss || 0) >= 1)) S.bossSpawned = false;
      if (ch.raidAfter && !((S.chapterProg.raids || 0) >= 1) && !(S.pendingRaid > 0)) S.pendingRaid = 8;
      if (ch.weather) S.weather = ch.weather;
    }
    S.nestHp = Math.max(1, Math.min(S.nestHp || DATA.config.nestHpBase, DATA.config.nestHpBase + (S.upgrades.posJaga || 0) * DATA.config.nestHpPerJaga));
    this.state = S;
    this.applySettings();
  },

  _merge(data) {
    const base = this.defaultState();
    const S = Object.assign(base, data);
    S.colony = Object.assign({ workers: 0, soldiers: 0, scouts: 0 }, data.colony || {});
    S.upgrades = Object.assign({}, data.upgrades || {});
    S.stats = Object.assign(this.defaultState().stats, data.stats || {});
    S.settings = Object.assign({ sfx: true, music: true }, data.settings || {});
    S.flags = Object.assign({ introSeen: false, ended: false }, data.flags || {});
    S.bank = Object.assign({ obat: 0, embun: 0 }, data.bank || {});
    S.chapterProg = data.chapterProg && typeof data.chapterProg === 'object' ? data.chapterProg : {};
    if (typeof S.pendingRaid !== 'number') S.pendingRaid = 0;
    return S;
  },

  save() {
    if (!this.state || this._resetting) return;
    try {
      const copy = Object.assign({}, this.state);
      delete copy.chapterDone;
      localStorage.setItem(DATA.config.saveKey, JSON.stringify(copy));
      this.lastSave = Date.now();
    } catch (e) { /* penyimpanan penuh / diblokir */ }
  },

  reset() {
    this._resetting = true;
    try { localStorage.removeItem(DATA.config.saveKey); } catch (e) {}
    location.reload();
  },

  applySettings() {
    if (typeof Sound === 'undefined' || !this.state) return;
    Sound.setSfx(this.state.settings.sfx !== false);
    Sound.setMusic(this.state.settings.music !== false);
  },

  /* ================= PERHITUNGAN ================= */
  mods() {
    const S = this.state, C = DATA.config, u = S.upgrades || {};
    const L = id => u[id] || 0;
    const gudang = L('gudang'), kamar = L('kamarRatu'), jaga = L('posJaga'), kaki = L('kakiCepat');
    const rahang = L('rahang'), kantong = L('kantong'), jamur = L('kebunJamur'), darurat = L('pintuDarurat');
    const pop = S.colony.workers + S.colony.soldiers + S.colony.scouts;
    return {
      foodCap: C.baseFoodCap + gudang * C.foodCapPerGudang,
      speed: C.playerSpeed * (1 + kaki * C.speedPerKaki),
      dmg: C.playerDmg * (1 + rahang * C.dmgPerRahang),
      carryCap: C.carryBase + kantong * C.carryPerKantong,
      hatchMul: Math.max(0.5, 1 - kamar * 0.1),
      nestMaxHp: C.nestHpBase + jaga * C.nestHpPerJaga,
      nestRegen: darurat * 2,
      respawnTime: Math.max(1.4, 3 - darurat * 0.35),
      fungusLvl: jamur,
      posJagaLvl: jaga,
      pop,
      meal: Math.max(1, Math.ceil(pop * 0.5)),
      gudangLvl: gudang
    };
  },

  chapter() {
    if (!this.state || this.state.freeMode) return null;
    return DATA.chapters[this.state.chapter] || null;
  },

  /* ================= AKSI EKONOMI ================= */
  canAfford(cost) {
    const S = this.state;
    return S.food >= (cost.food || 0) && S.leaves >= (cost.leaves || 0);
  },

  pay(cost) {
    const S = this.state;
    S.food -= (cost.food || 0);
    S.leaves -= (cost.leaves || 0);
  },

  hatchCost(type) {
    const base = DATA.ants[type].cost, mul = this.mods().hatchMul;
    return {
      food: Math.max(1, Math.ceil(base.food * mul)),
      leaves: base.leaves ? Math.max(1, Math.ceil(base.leaves * mul)) : 0
    };
  },

  hatch(type) {
    if (!DATA.ants[type]) return { ok: false, msg: 'Tidak dikenal.' };
    const cost = this.hatchCost(type);
    if (!this.canAfford(cost)) return { ok: false, msg: 'Makanan atau daun belum cukup.' };
    this.pay(cost);
    this.state.colony[type + 's']++;
    this.state.stats.hatched++;
    Engine.syncColony();
    Engine.onModsChanged();
    this.save();
    this.checkObjectives();
    if (typeof UI !== 'undefined') UI.refresh();
    return { ok: true, msg: `${DATA.ants[type].name} baru menetas!` };
  },

  upgradeCost(id) {
    const def = DATA.upgrades.find(u => u.id === id);
    if (!def) return null;
    const lvl = this.state.upgrades[id] || 0;
    if (lvl >= def.max) return null;
    return def.costs[lvl];
  },

  buyUpgrade(id) {
    const def = DATA.upgrades.find(u => u.id === id);
    if (!def) return { ok: false, msg: 'Upgrade tidak dikenal.' };
    const lvl = this.state.upgrades[id] || 0;
    if (lvl >= def.max) return { ok: false, msg: 'Sudah level maksimal.' };
    const cost = def.costs[lvl];
    if (!this.canAfford(cost)) return { ok: false, msg: 'Makanan atau daun belum cukup.' };
    this.pay(cost);
    this.state.upgrades[id] = lvl + 1;
    if (id === 'posJaga') this.state.nestHp += DATA.config.nestHpPerJaga;
    this.state.stats.upgradesBought++;
    this.state.chapterProg.upgrades = (this.state.chapterProg.upgrades || 0) + 1;
    Engine.onModsChanged();
    this.save();
    this.checkObjectives();
    if (typeof UI !== 'undefined') UI.refresh();
    return { ok: true, msg: `${def.name} kini level ${lvl + 1}!` };
  },

  /* ================= SETORAN ================= */
  deliver(ids) {
    const S = this.state, mods = this.mods();
    const sum = { food: 0, leaves: 0, obat: 0, embun: 0, wasted: 0 };
    const prog = S.chapterProg;
    for (const id of ids) {
      const def = DATA.items[id];
      if (!def) continue;
      if (def.food) {
        const space = Math.max(0, mods.foodCap - S.food);
        const add = Math.min(def.food, space);
        S.food += add; sum.food += add;
        sum.wasted += def.food - add;
        if (add > 0) { prog.food = (prog.food || 0) + add; S.stats.totalFood += add; }
        if (add < def.food) sum.wasted += 0;
      }
      if (def.leaf) {
        S.leaves += def.leaf; sum.leaves += def.leaf;
        prog.leaves = (prog.leaves || 0) + def.leaf;
        S.stats.totalLeaves += def.leaf;
      }
      if (def.special) {
        const key = def.special;
        S.bank[key] = (S.bank[key] || 0) + 1;
        sum[key] += 1;
        prog[key] = (prog[key] || 0) + 1;
      }
    }
    this.save();
    return sum;
  },

  rewardRaidBonus(amount) {
    const S = this.state, mods = this.mods();
    const add = Math.max(0, Math.min(amount, mods.foodCap - S.food));
    S.food += add;
    S.chapterProg.food = (S.chapterProg.food || 0) + add;
    S.stats.totalFood += add;
    return add;
  },

  onRaidSurvived() {
    const S = this.state;
    S.raidCount++;
    S.stats.raidsSurvived++;
    S.chapterProg.raids = (S.chapterProg.raids || 0) + 1;
    S.pendingRaid = 0;
    this.save();
    this.checkObjectives();
    if (typeof UI !== 'undefined') UI.refresh();
  },

  onRaidBreached() {
    const S = this.state, mods = this.mods();
    const lost = Math.min(S.food, Math.max(6, Math.floor(S.food * 0.3)));
    S.food -= lost;
    S.nestHp = mods.nestMaxHp * 0.5;
    S.pendingRaid = 0;
    this.save();
    return lost;
  },

  damageNest(dmg) {
    const S = this.state;
    S.nestHp = Math.max(0, S.nestHp - dmg);
    return S.nestHp;
  },

  registerKill(e) {
    const S = this.state, prog = S.chapterProg;
    S.stats.kills++;
    if (e.type === 'redAnt' || e.type === 'redGeneral') { S.stats.killsRed++; prog.killsRed = (prog.killsRed || 0) + 1; }
    if (e.def && e.def.boss) {
      S.stats.bosses++;
      prog.boss = (prog.boss || 0) + 1;
    }
    this.save();
    this.checkObjectives();
  },

  onBossSpawned() { this.save(); },
  onNewDay(day, weather, meal) {
    this.state.stats.daysPlayed = day;
    this.save();
  },

  /* ================= TUJUAN BAB ================= */
  objValue(o) {
    const S = this.state, p = S.chapterProg, mods = this.mods();
    switch (o.type) {
      case 'pop': return mods.pop;
      case 'food': return p.food || 0;
      case 'leaves': return p.leaves || 0;
      case 'killsRed': return p.killsRed || 0;
      case 'upgrades': return p.upgrades || 0;
      case 'raids': return p.raids || 0;
      case 'obat': return p.obat || 0;
      case 'embun': return p.embun || 0;
      case 'boss': return p.boss || 0;
      case 'time': return Math.floor(p.time || 0);
      default: return 0;
    }
  },

  objDone(o) { return this.objValue(o) >= o.target; },

  checkObjectives() {
    const S = this.state;
    if (!S || S.freeMode || S.chapterDone) return;
    const ch = DATA.chapters[S.chapter];
    if (!ch) return;
    for (const o of ch.objectives) if (!this.objDone(o)) return;
    S.chapterDone = true;
    if (typeof UI !== 'undefined' && UI.showChapterComplete) UI.showChapterComplete(ch);
  },

  /* ================= ALUR BAB ================= */
  startChapter(index) {
    const S = this.state;
    S.chapter = index;
    S.freeMode = false;
    S.chapterProg = {};
    S.chapterDone = false;
    S.bossSpawned = false;
    S.pendingRaid = 0;
    const ch = DATA.chapters[index];
    if (ch.weather) S.weather = ch.weather;
    S.nestHp = this.mods().nestMaxHp;
    if (typeof Engine !== 'undefined' && Engine.player) Engine.onChapterStart();
    this.save();
  },

  finishChapter() {
    const S = this.state;
    if (S.freeMode) return;
    const ch = DATA.chapters[S.chapter];
    const r = ch.reward || {};
    const mods = this.mods();
    if (r.food) S.food += Math.max(0, Math.min(r.food, mods.foodCap - S.food));
    if (r.leaves) S.leaves += r.leaves;
    S.chapterDone = false;
    if (S.chapter >= DATA.chapters.length - 1) {
      S.freeMode = true;
      S.flags.ended = true;
      S.chapterProg = {};
      S.pendingRaid = 0;
      S.bossSpawned = false;
      S.nestHp = mods.nestMaxHp;
      if (typeof Engine !== 'undefined' && Engine.player) {
        Engine.enemies = []; Engine.raid = null; Engine.boss = null;
        Engine.player.x = World.NEST.x + 10; Engine.player.y = World.NEST.y + 150;
        Engine.player.hp = Engine.player.maxHp; Engine.player.down = 0;
      }
      this.save();
      if (typeof UI !== 'undefined') UI.showEnding();
    } else {
      this.startChapter(S.chapter + 1);
      this.save();
      if (typeof UI !== 'undefined') UI.showChapterIntro(DATA.chapters[S.chapter]);
    }
  },

  startFreeMode() {
    const S = this.state;
    S.freeMode = true;
    if (typeof Engine !== 'undefined' && Engine.player) Engine.onChapterStart();
    S.time = 0.3; S.weather = 'cerah'; S.pendingRaid = 0;
    this.save();
    if (typeof UI !== 'undefined') UI.refresh();
  },

  /* ================= HITUNGAN WAKTU ================= */
  timeLabel(t) {
    if (t >= 0.22 && t < 0.42) return { name: 'Pagi', icon: '🌅' };
    if (t >= 0.42 && t < 0.62) return { name: 'Siang', icon: '☀️' };
    if (t >= 0.62 && t < 0.8) return { name: 'Sore', icon: '🌇' };
    return { name: 'Malam', icon: '🌙' };
  }
};
