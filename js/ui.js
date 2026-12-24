/* ============================================================
   PERJUANGAN SEMUT — UI
   HUD, navigasi, panel Koloni/Misi/Menu, modal cerita, joystick.
   ============================================================ */

const UI = {
  panel: 'play',
  modalOpen: false,
  bannerT: null,
  toastT: null,
  hudT: 0,
  trackerT: 0,
  miniT: 0,
  _cache: {},
  _slides: null,
  joy: { active: false, id: null, ox: 0, oy: 0, max: 54 },
  keys: {},
  els: {},

  OBJ_ICON: {
    food: '🍞', leaves: '🍃', killsRed: '⚔️', pop: '🐜', upgrades: '⬆️',
    raids: '🛡️', obat: '🌿', embun: '💧', boss: '👑', time: '⏳'
  },
  UP_ICON: {},

  init() {
    const $ = id => document.getElementById(id);
    this.els = {
      app: $('app'), hudChapter: $('hud-chapter'), hudChIco: $('hud-ch-ico'), hudChNo: $('hud-ch-no'), hudChTitle: $('hud-ch-title'),
      hudWeather: $('hud-weather'), hudClock: $('hud-clock'),
      hudFood: $('hud-food'), hudFoodCap: $('hud-food-cap'), hudFoodChip: $('hud-food-chip'),
      hudLeaves: $('hud-leaves'), hudPop: $('hud-pop'), hudHp: $('hud-hp'), hudHpChip: $('hud-hp-chip'),
      hudNest: $('hud-nest'), hudNestChip: $('hud-nest-chip'),
      viewPlay: $('view-play'), viewPanel: $('view-panel'), panelContent: $('panel-content'),
      canvas: $('game-canvas'), minimap: $('minimap'), tracker: $('tracker'), banner: $('banner'),
      bossBar: $('boss-bar'), bossName: $('boss-name'), bossFill: $('boss-fill'),
      joystick: $('joystick'), joyKnob: $('joy-knob'), btnAttack: $('btn-attack'),
      desktopHint: $('desktop-hint'), modalRoot: $('modal-root'), toastRoot: $('toast-root'),
      navBtns: Array.from(document.querySelectorAll('.nav-btn')),
      badgeKoloni: $('badge-koloni'), badgePlay: $('badge-play')
    };
    DATA.upgrades.forEach(u => { this.UP_ICON[u.id] = u.emoji; });

    // navigasi bawah
    this.els.navBtns.forEach(btn => btn.addEventListener('click', () => {
      Sound.unlock(); Sound.play('click');
      this.setPanel(btn.dataset.nav);
    }));
    // klik judul bab di HUD
    this.els.hudChapter.addEventListener('click', () => { Sound.play('click'); this.setPanel('misi'); });
    // tracker -> misi
    this.els.tracker.addEventListener('click', () => { Sound.play('click'); this.setPanel('misi'); });
    this.els.tracker.addEventListener('pointerdown', e => e.stopPropagation());

    // panel (delegasi klik)
    this.els.panelContent.addEventListener('click', e => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const act = btn.dataset.action;
      if (act === 'hatch') {
        const res = Game.hatch(btn.dataset.type);
        if (res.ok) { Sound.play('hatch'); this.toast('🐜 ' + res.msg, 'good'); }
        else { Sound.play('error'); this.toast(res.msg, 'bad'); }
      } else if (act === 'upgrade') {
        const res = Game.buyUpgrade(btn.dataset.id);
        if (res.ok) { Sound.play('purchase'); this.toast('⬆️ ' + res.msg, 'good'); }
        else { Sound.play('error'); this.toast(res.msg, 'bad'); }
      } else if (act === 'toggle') {
        const key = btn.dataset.key;
        const S = Game.state;
        S.settings[key] = !S.settings[key];
        Game.applySettings();
        Sound.unlock();
        if (key === 'sfx' && S.settings.sfx) Sound.play('click');
        Game.save();
        this.renderPanel();
      } else if (act === 'play') {
        Sound.play('click'); this.setPanel('play');
      } else if (act === 'reset') {
        Sound.play('click'); this.showResetConfirm();
      }
    });

    // kendali sentuh / mouse pada area permainan
    const vp = this.els.viewPlay;
    vp.addEventListener('pointerdown', e => this._joyDown(e));
    vp.addEventListener('pointermove', e => this._joyMove(e));
    vp.addEventListener('pointerup', e => this._joyUp(e));
    vp.addEventListener('pointercancel', e => this._joyUp(e));
    vp.addEventListener('contextmenu', e => e.preventDefault());

    // tombol gigit
    const ab = this.els.btnAttack;
    ab.addEventListener('pointerdown', e => {
      e.stopPropagation(); e.preventDefault();
      Sound.unlock();
      if (this.panel !== 'play' || this.modalOpen) return;
      Engine.input.held = true;
      Engine.requestAttack();
      ab.classList.add('pressed');
      try { ab.setPointerCapture(e.pointerId); } catch (err) {}
    });
    const release = e => { Engine.input.held = false; ab.classList.remove('pressed'); };
    ab.addEventListener('pointerup', release);
    ab.addEventListener('pointercancel', release);
    ab.addEventListener('lostpointercapture', release);
    ab.addEventListener('click', e => { e.stopPropagation(); });
  },

  /* ================= JOYSTICK ================= */
  _joyDown(e) {
    if (this.panel !== 'play' || this.modalOpen) return;
    if (this.joy.active) return;
    if (e.target.closest && e.target.closest('button')) return;
    Sound.unlock();
    const rect = this.els.viewPlay.getBoundingClientRect();
    this.joy.active = true; this.joy.id = e.pointerId;
    this.joy.ox = e.clientX; this.joy.oy = e.clientY;
    const j = this.els.joystick;
    j.hidden = false;
    j.style.left = (e.clientX - rect.left) + 'px';
    j.style.top = (e.clientY - rect.top) + 'px';
    this._joyMove(e);
    try { this.els.viewPlay.setPointerCapture(e.pointerId); } catch (err) {}
    e.preventDefault();
  },
  _joyMove(e) {
    if (!this.joy.active || e.pointerId !== this.joy.id) return;
    let dx = e.clientX - this.joy.ox, dy = e.clientY - this.joy.oy;
    const mag = Math.sqrt(dx * dx + dy * dy), max = this.joy.max;
    if (mag > max) { dx = dx / mag * max; dy = dy / mag * max; }
    this.els.joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    const nx = dx / max, ny = dy / max;
    this._applyMove();
    if (!this.keys) return;
    Engine.input.mx = this._stickX(); Engine.input.my = this._stickY();
    e.preventDefault();
  },
  _joyUp(e) {
    if (!this.joy.active || (e && e.pointerId !== this.joy.id)) return;
    this.joy.active = false; this.joy.id = null;
    this.els.joystick.hidden = true;
    this.els.joyKnob.style.transform = 'translate(0,0)';
    Engine.input.mx = this._stickX(); Engine.input.my = this._stickY();
  },
  _applyMove() {},
  _stickX() {
    if (!this.joy.active) return 0;
    const t = this.els.joyKnob.style.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\)/);
    if (!t) return 0;
    return parseFloat(t[1]) / this.joy.max;
  },
  _stickY() {
    if (!this.joy.active) return 0;
    const t = this.els.joyKnob.style.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\)/);
    if (!t) return 0;
    return parseFloat(t[2]) / this.joy.max;
  },

  /* gabungkan keyboard + joystick -> Engine.input */
  updateMoveInput() {
    const k = this.keys;
    let kx = 0, ky = 0;
    if (k['KeyA'] || k['ArrowLeft']) kx -= 1;
    if (k['KeyD'] || k['ArrowRight']) kx += 1;
    if (k['KeyW'] || k['ArrowUp']) ky -= 1;
    if (k['KeyS'] || k['ArrowDown']) ky += 1;
    const active = this.panel === 'play' && !this.modalOpen;
    if (active && (kx || ky)) {
      const m = Math.sqrt(kx * kx + ky * ky);
      Engine.input.mx = kx / m; Engine.input.my = ky / m;
    } else if (this.joy.active) {
      Engine.input.mx = this._stickX(); Engine.input.my = this._stickY();
    } else {
      Engine.input.mx = 0; Engine.input.my = 0;
    }
  },

  keyDown(code) {
    if (code === 'Escape') {
      if (this.modalOpen) return;
      if (this.panel !== 'play') { this.setPanel('play'); Sound.play('click'); }
      return;
    }
    if (this.panel !== 'play' || this.modalOpen) return;
    if (code === 'Space' || code === 'KeyJ' || code === 'KeyK' || code === 'Enter') {
      Sound.unlock();
      if (!Engine.input.held || code === 'Space') Engine.requestAttack();
      Engine.input.held = true;
      return;
    }
    this.keys[code] = true;
  },
  keyUp(code) {
    if (code === 'Space' || code === 'KeyJ' || code === 'KeyK' || code === 'Enter') {
      Engine.input.held = false;
      return;
    }
    delete this.keys[code];
  },
  clearKeys() {
    this.keys = {};
    Engine.input.held = false;
    if (this.joy.active) this._joyUp({ pointerId: this.joy.id });
  },

  /* ================= PANEL ================= */
  setPanel(panel) {
    if (panel === this.panel) return;
    this.panel = panel;
    this.clearKeys();
    this.els.app.dataset.panel = panel;
    this.els.navBtns.forEach(b => b.classList.toggle('active', b.dataset.nav === panel));
    if (panel === 'play') {
      this.els.viewPlay.classList.add('active');
      this.els.viewPanel.classList.remove('active');
      requestAnimationFrame(() => Render.resize(Engine));
      this.updateHud(true);
    } else {
      this.els.viewPlay.classList.remove('active');
      this.els.viewPanel.classList.add('active');
      this.renderPanel();
      this.els.viewPanel.scrollTop = 0;
    }
    Sound.play('click');
    this.updateBadges();
  },

  renderPanel() {
    if (this.panel === 'koloni') this.els.panelContent.innerHTML = this.koloniHtml();
    else if (this.panel === 'misi') this.els.panelContent.innerHTML = this.misiHtml();
    else if (this.panel === 'menu') this.els.panelContent.innerHTML = this.menuHtml();
  },

  refresh() {
    this.updateHud(true);
    this.updateBadges();
    if (this.panel !== 'play') this.renderPanel();
  },

  costHtml(cost) {
    const p = [];
    if (cost.food) p.push(`🍞 ${cost.food}`);
    if (cost.leaves) p.push(`🍃 ${cost.leaves}`);
    return p.join(' &nbsp;·&nbsp; ');
  },

  koloniHtml() {
    const S = Game.state, m = Game.mods(), C = DATA.config;
    const u = S.upgrades;
    const foodPct = Math.min(100, Math.round(S.food / m.foodCap * 100));
    const hpPct = Math.min(100, Math.round(S.nestHp / m.nestMaxHp * 100));

    let h = `<div class="panel">
      <header class="panel-head">
        <div>
          <h2>🏰 Koloni Semut</h2>
          <p class="panel-sub">Sarang di bawah pohon jambu</p>
        </div>
        <div class="res-pills">
          <span class="pill pill-food">🍞 ${S.food}<small>/${m.foodCap}</small></span>
          <span class="pill pill-leaf">🍃 ${S.leaves}</span>
        </div>
      </header>

      <div class="card nest-card">
        <div class="nest-stats">
          <div><span class="k">Makanan Sarang</span><b class="v">🍞 ${S.food} <small>/ ${m.foodCap}</small></b></div>
          <div><span class="k">Jatah / hari</span><b class="v">🍽️ ${m.meal}</b></div>
          <div><span class="k">Ketahanan</span><b class="v">🛡️ ${Math.ceil(S.nestHp)} <small>/ ${m.nestMaxHp}</small></b></div>
        </div>
        <div class="bar bar-food"><i style="width:${foodPct}%"></i></div>
        <div class="bar bar-nest"><i style="width:${hpPct}%"></i></div>
        <p class="hint">Setiap fajar koloni menghabiskan <b>${m.meal} makanan</b>. Pekerja mengambil makanan di sekitar sarang secara otomatis, tentara menjaga sarang, pengintai mencari makanan langka.</p>
      </div>

      <h3 class="sec-title">🐜 Tetaskan Semut Baru <span class="sec-note">angkatan saat ini: ${m.pop}</span></h3>
      <div class="hatch-grid">`;

    for (const type of ['worker', 'soldier', 'scout']) {
      const a = DATA.ants[type], cost = Game.hatchCost(type), can = Game.canAfford(cost);
      const count = S.colony[type + 's'];
      h += `<div class="hatch-card">
        <div class="hatch-ico type-${type}">${a.emoji}</div>
        <div class="hatch-info">
          <b>${a.name} <span class="cnt">×${count}</span></b>
          <p>${a.desc}</p>
        </div>
        <button class="btn btn-hatch" data-action="hatch" data-type="${type}" ${can ? '' : 'disabled'}>
          <span>Tetaskan</span><small>${this.costHtml(cost)}</small>
        </button>
      </div>`;
    }

    h += `</div><h3 class="sec-title">⬆️ Peningkatan Sarang <span class="sec-note">${S.stats.upgradesBought} dibeli</span></h3><div class="up-list">`;

    for (const up of DATA.upgrades) {
      const lvl = u[up.id] || 0, max = up.max, maxed = lvl >= max;
      const cost = maxed ? null : up.costs[lvl];
      const can = cost && Game.canAfford(cost);
      let dots = '';
      for (let i = 0; i < max; i++) dots += `<i class="${i < lvl ? 'on' : ''}"></i>`;
      h += `<div class="up-card ${maxed ? 'maxed' : ''}">
        <div class="up-ico">${up.emoji}</div>
        <div class="up-info">
          <b>${up.name} <span class="dots">${dots}</span></b>
          <p>${up.desc}</p>
          <small class="up-eff">${lvl > 0 ? `Sekarang: <b>${up.effect(lvl)}</b>` : ''}${!maxed ? `${lvl > 0 ? ' → ' : ''}Berikutnya: <b>${up.effect(lvl + 1)}</b>` : ''}</small>
        </div>
        ${maxed
          ? '<span class="maxed-tag">MAX</span>'
          : `<button class="btn btn-buy" data-action="upgrade" data-id="${up.id}" ${can ? '' : 'disabled'}>${this.costHtml(cost)}</button>`}
      </div>`;
    }

    h += `</div>
      <div class="panel-foot">
        <button class="btn btn-primary btn-wide" data-action="play">⬅️ Kembali ke Halaman</button>
      </div>
    </div>`;
    return h;
  },

  _objList(ch, withBars) {
    let h = '<ul class="obj-list">';
    for (const o of ch.objectives) {
      const cur = Game.objValue(o), target = o.target;
      const done = cur >= target;
      const pct = Math.min(100, Math.round(cur / target * 100));
      h += `<li class="${done ? 'done' : ''}">
        <span class="obj-ico">${this.OBJ_ICON[o.type] || '🎯'}</span>
        <div class="obj-main">
          <div class="obj-row"><span class="obj-label">${o.label}</span><span class="obj-num">${done ? '✓ ' : ''}${cur}/${target}${o.type === 'time' ? ' dtk' : ''}</span></div>
          ${withBars ? `<div class="obj-bar"><i style="width:${pct}%"></i></div>` : ''}
        </div>
      </li>`;
    }
    return h + '</ul>';
  },

  misiHtml() {
    const S = Game.state;
    const ch = Game.chapter();
    let h = '<div class="panel">';
    if (ch) {
      const idx = S.chapter;
      const r = ch.reward || {};
      h += `<header class="panel-head">
          <div>
            <h2>📜 Buku Misi</h2>
            <p class="panel-sub">Bab ${idx + 1} dari ${DATA.chapters.length}</p>
          </div>
          <span class="pill pill-ch">${ch.icon} Bab ${idx + 1}</span>
        </header>
        <div class="card misi-current">
          <div class="misi-title"><span class="misi-ico">${ch.icon}</span><div><small>BAB ${idx + 1}</small><h3>${ch.title}</h3></div></div>
          <div class="misi-story">${ch.intro.map(p => `<p>${p}</p>`).join('')}</div>
          <h4 class="misi-sub">🎯 Tujuan</h4>
          ${this._objList(ch, true)}
          ${S.pendingRaid > 0 ? `<p class="misi-warn">⚠️ Serangan semut merah diperkirakan tiba dalam <b>${Math.ceil(S.pendingRaid)} detik</b>! Siapkan tentara dan pertahananmu.</p>` : ''}
          <div class="misi-reward">
            <span>🎁 Hadiah:</span>
            ${r.food ? `<span class="rw">🍞 +${r.food}</span>` : ''}
            ${r.leaves ? `<span class="rw">🍃 +${r.leaves}</span>` : ''}
          </div>
          <p class="misi-tip">💡 ${ch.tip}</p>
        </div>`;
    } else {
      h += `<header class="panel-head">
          <div><h2>📜 Buku Misi</h2><p class="panel-sub">Semua bab telah selesai</p></div>
          <span class="pill pill-ch">🌿 Mode Bebas</span>
        </header>
        <div class="card misi-current free-card">
          <div class="misi-title"><span class="misi-ico">🏆</span><div><small>TAMAT</small><h3>Mode Bebas</h3></div></div>
          <div class="misi-story">
            <p>Kamu telah menuntaskan seluruh perjuangan Kecil! Halaman kini damai berkat keberanianmu.</p>
            <p>Di <b>Mode Bebas</b> tidak ada target khusus: terus kumpulkan makanan, naikkan semua peningkatan hingga level maksimal, tetaskan pasukan, dan hadapi serangan semut merah yang masih sesekali datang.</p>
          </div>
          <p class="misi-tip">💡 Semua tujuan bab sebelumnya tetap bisa kamu lihat di daftar bawah.</p>
        </div>`;
    }

    // daftar bab
    h += '<h3 class="sec-title">🗺️ Daftar Bab</h3><div class="chapter-list">';
    DATA.chapters.forEach((c, i) => {
      let status = 'locked', label = '🔒';
      if (S.freeMode || i < S.chapter) { status = 'done'; label = '✓'; }
      else if (i === S.chapter) { status = 'current'; label = '▶'; }
      h += `<div class="chapter-row ${status}">
        <span class="chapter-no">${i + 1}</span>
        <span class="chapter-ico">${c.icon}</span>
        <span class="chapter-name">${c.title}</span>
        <span class="chapter-status">${label}</span>
      </div>`;
    });
    h += '</div>';

    // tips
    h += `<h3 class="sec-title">💡 Tips Halaman</h3><ul class="tips-list">`;
    DATA.tips.slice(0, 6).forEach(t => { h += `<li>${t}</li>`; });
    h += `</ul>
      <div class="panel-foot"><button class="btn btn-primary btn-wide" data-action="play">⬅️ Kembali ke Halaman</button></div>
    </div>`;
    return h;
  },

  menuHtml() {
    const S = Game.state, st = S.stats;
    const mins = Math.floor(st.playTime / 60), secs = Math.floor(st.playTime % 60);
    const sfx = S.settings.sfx !== false, mus = S.settings.music !== false;
    let h = `<div class="panel">
      <header class="panel-head">
        <div><h2>⚙️ Menu & Info</h2><p class="panel-sub">Perjuangan Semut</p></div>
        <span class="pill pill-ch">${S.freeMode ? '🌿 Mode Bebas' : `Bab ${S.chapter + 1}/${DATA.chapters.length}`}</span>
      </header>

      <div class="card story-card">
        <div class="story-card-top"><span class="big-ico">🐜</span><div><b>Perjuangan Semut</b><small>Petualangan semut kecil di halaman rumah</small></div></div>
        <p>Kamu adalah <b>Kecil</b>, semut pekerja pemberani dari koloni Ratu Sekar. Kumpulkan makanan, besarkan koloni, lindungi sarang dari Suku Semut Merah dan Kumbang Raja, lalu raih gelar <b>Pahlawan Halaman</b>!</p>
      </div>

      <div class="card stats-card">
        <h3 class="card-title">📊 Catatan Perjuangan</h3>
        <div class="stats-grid">
          <div><span>Hari dijalani</span><b>${st.daysPlayed}</b></div>
          <div><span>Total makanan</span><b>🍞 ${st.totalFood}</b></div>
          <div><span>Total daun</span><b>🍃 ${st.totalLeaves}</b></div>
          <div><span>Semut ditetaskan</span><b>🐜 ${st.hatched}</b></div>
          <div><span>Musuh dikalahkan</span><b>⚔️ ${st.kills}</b></div>
          <div><span>Semut merah</span><b>🔴 ${st.killsRed}</b></div>
          <div><span>Raksasa kalah</span><b>👑 ${st.bosses}</b></div>
          <div><span>Serangan digagalkan</span><b>🛡️ ${st.raidsSurvived}</b></div>
          <div><span>Waktu bermain</span><b>⏱️ ${mins}m ${secs}s</b></div>
        </div>
      </div>

      <div class="card set-card">
        <h3 class="card-title">🔊 Suara & Musik</h3>
        <div class="set-row">
          <div><b>Efek suara</b><small>Gigitan, ambil makanan, serangan</small></div>
          <button class="switch ${sfx ? 'on' : ''}" data-action="toggle" data-key="sfx" role="switch" aria-checked="${sfx}" aria-label="Efek suara"><i></i></button>
        </div>
        <div class="set-row">
          <div><b>Musik latar</b><small>Irama halaman yang ceria</small></div>
          <button class="switch ${mus ? 'on' : ''}" data-action="toggle" data-key="music" role="switch" aria-checked="${mus}" aria-label="Musik latar"><i></i></button>
        </div>
      </div>

      <h3 class="sec-title">📖 Cara Bermain</h3>
      <div class="help-list">`;

    DATA.help.forEach(x => {
      h += `<div class="help-item"><span class="help-ico">${x.icon}</span><div><b>${x.title}</b><p>${x.text}</p></div></div>`;
    });

    h += `</div>
      <div class="panel-foot col">
        <button class="btn btn-primary btn-wide" data-action="play">⬅️ Kembali ke Halaman</button>
        <button class="btn btn-danger btn-wide" data-action="reset">🗑️ Reset Permainan</button>
      </div>
      <p class="credit">Perjuangan Semut • game HTML/CSS/JS tanpa build step • tersimpan otomatis di browser ini${Game.lastSave ? ' • terakhir disimpan ' + new Date(Game.lastSave).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : ''}</p>
    </div>`;
    return h;
  },

  /* ================= HUD ================= */
  _set(key, el, val) {
    if (this._cache[key] === val) return;
    this._cache[key] = val;
    el.textContent = val;
  },

  updateHud(force) {
    const S = Game.state, E = Engine, p = E.player;
    if (!S || !p) return;
    const mods = Game.mods(), ch = Game.chapter();
    const e = this.els;
    if (ch) {
      this._set('chIco', e.hudChIco, ch.icon);
      this._set('chNo', e.hudChNo, `Bab ${S.chapter + 1}/${DATA.chapters.length}`);
      this._set('chTitle', e.hudChTitle, ch.title);
    } else {
      this._set('chIco', e.hudChIco, '🌿');
      this._set('chNo', e.hudChNo, 'Mode Bebas');
      this._set('chTitle', e.hudChTitle, 'Perjuangan telah usai');
    }
    this._set('weather', e.hudWeather, DATA.weatherIcons[S.weather] || '☀️');
    const tl = Game.timeLabel(S.time);
    this._set('clock', e.hudClock, `${tl.icon} ${tl.name}`);
    this._set('food', e.hudFood, String(Math.floor(S.food)));
    this._set('foodCap', e.hudFoodCap, `/${mods.foodCap}`);
    this._set('leaves', e.hudLeaves, String(S.leaves));
    this._set('pop', e.hudPop, String(mods.pop));
    this._set('hp', e.hudHp, String(Math.max(0, Math.ceil(p.hp))));
    this._set('nest', e.hudNest, String(Math.max(0, Math.ceil(S.nestHp))));

    e.hudFoodChip.classList.toggle('warn', S.food >= mods.foodCap);
    e.hudHpChip.classList.toggle('danger', p.hp < 35);
    const raiding = E.raid && E.raid.active;
    e.hudNestChip.classList.toggle('danger', raiding || S.nestHp < mods.nestMaxHp * 0.4);
    e.hudChapter.classList.toggle('raid', !!raiding);

    // tracker
    this.trackerT -= 0.1;
    if (force || this.trackerT <= 0) { this.trackerT = 0.3; this.updateTracker(); }

    // tombol gigit
    e.btnAttack.classList.toggle('cooling', p.atkCd > 0.03);

    // boss bar
    const boss = E.boss;
    if (boss && boss.spawnT <= 0) {
      e.bossBar.hidden = false;
      this._set('bossName', e.bossName, (boss.enraged ? '🔥 ' : '👑 ') + boss.def.name);
      const pct = Math.max(0, boss.hp / boss.maxHp * 100);
      e.bossFill.style.width = pct.toFixed(1) + '%';
      e.bossBar.classList.toggle('enraged', !!boss.enraged);
    } else if (!e.bossBar.hidden) {
      e.bossBar.hidden = true;
    }

    // petunjuk desktop
    const touch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
    e.desktopHint.classList.toggle('show', !touch && this.panel === 'play' && E.clock < 14);
  },

  updateTracker() {
    const S = Game.state, ch = Game.chapter(), E = Engine, el = this.els.tracker;
    let h = '';
    if (ch) {
      h += `<div class="trk-head"><span>${ch.icon}</span><b>${ch.title}</b></div><ul class="trk-list">`;
      for (const o of ch.objectives) {
        const cur = Game.objValue(o), done = cur >= o.target;
        h += `<li class="${done ? 'done' : ''}"><span class="trk-ico">${this.OBJ_ICON[o.type] || '🎯'}</span><span class="trk-txt">${o.label}</span><span class="trk-num">${done ? '✓' : cur + '/' + o.target}</span></li>`;
      }
      h += '</ul>';
      if (S.pendingRaid > 0) h += `<div class="trk-warn">⚠️ Serangan tiba dalam ${Math.ceil(S.pendingRaid)} dtk!</div>`;
      else if (E.raid && E.raid.active) h += `<div class="trk-warn live">⚔️ Semut merah menyerang sarang!</div>`;
    } else {
      h += `<div class="trk-head"><span>🌿</span><b>Mode Bebas</b></div><div class="trk-free">Kumpulkan makanan, besarkan koloni, dan pertahankan sarang!</div>`;
      if (E.raid && E.raid.active) h += `<div class="trk-warn live">⚔️ Semut merah menyerang sarang!</div>`;
    }
    if (this._cache.tracker !== h) { this._cache.tracker = h; el.innerHTML = h; }
  },

  updateBadges() {
    const S = Game.state, e = this.els;
    if (!S) return;
    let can = false;
    for (const up of DATA.upgrades) {
      const lvl = S.upgrades[up.id] || 0;
      if (lvl < up.max && Game.canAfford(up.costs[lvl])) { can = true; break; }
    }
    if (!can) {
      for (const t of Object.keys(DATA.ants)) if (Game.canAfford(Game.hatchCost(t))) { can = true; break; }
    }
    e.badgeKoloni.hidden = !(can && this.panel !== 'koloni');
    e.badgePlay.hidden = !(Engine.raid && Engine.raid.active && this.panel !== 'play');
  },

  tick(dt) {
    if (!Game.state) return;
    this.hudT += dt;
    if (this.hudT >= 0.1) {
      this.hudT = 0;
      this.updateHud(false);
      this.miniT++;
      if (this.panel === 'play' && this.miniT % 2 === 0) Render.minimap(Engine, this.els.minimap);
    }
    if (this.panel === 'play') this.updateMoveInput();
  },

  /* ================= BANNER & TOAST ================= */
  banner(text, tone) {
    const el = this.els.banner;
    if (!el) return;
    el.className = 'banner show ' + (tone || 'info');
    el.innerHTML = text;
    clearTimeout(this.bannerT);
    this.bannerT = setTimeout(() => { el.classList.remove('show'); }, 3000);
  },

  toast(text, tone) {
    const root = this.els.toastRoot;
    if (!root) return;
    root.innerHTML = `<div class="toast ${tone || ''}">${text}</div>`;
    clearTimeout(this.toastT);
    this.toastT = setTimeout(() => { root.innerHTML = ''; }, 2800);
  },

  /* ================= MODAL ================= */
  openModal(html) {
    this.modalOpen = true;
    this.clearKeys();
    this.els.modalRoot.innerHTML = `<div class="modal-backdrop">${html}</div>`;
    this.els.modalRoot.classList.add('open');
  },

  closeModal() {
    this.modalOpen = false;
    this.els.modalRoot.innerHTML = '';
    this.els.modalRoot.classList.remove('open');
    requestAnimationFrame(() => Render.resize(Engine));
  },

  /* slide cerita pembuka / penutup */
  _showSlides(kind, slides, onDone) {
    this._slides = { kind, slides, i: 0, onDone };
    this._renderSlide();
  },

  _renderSlide() {
    const st = this._slides;
    if (!st) return;
    const s = st.slides[st.i], last = st.i === st.slides.length - 1;
    const intro = st.kind === 'intro';
    const dots = st.slides.map((_, i) => `<i class="${i === st.i ? 'on' : ''}"></i>`).join('');
    this.openModal(`<div class="modal story-modal bg-${s.bg}">
      <div class="story-top">
        <span class="story-badge">${intro ? 'Pembuka' : 'Penutup'}</span>
        <button class="story-skip" data-story="skip">Lewati ⏭️</button>
      </div>
      <div class="story-art"><div class="story-glow"></div><span class="story-emoji">${s.emoji}</span></div>
      <p class="story-text">${s.text}</p>
      <div class="story-dots">${dots}</div>
      <div class="story-actions">
        <button class="btn btn-ghost" data-story="prev" ${st.i === 0 ? 'disabled' : ''}>← Kembali</button>
        <button class="btn btn-primary" data-story="next">${last ? (intro ? 'Mulai Bertualang 🐜' : 'Masuk Mode Bebas 🌿') : 'Lanjut →'}</button>
      </div>
    </div>`);
    this.els.modalRoot.querySelectorAll('[data-story]').forEach(b => {
      b.addEventListener('click', () => {
        const act = b.dataset.story;
        if (act === 'prev') { if (st.i > 0) { st.i--; Sound.play('click'); this._renderSlide(); } }
        else if (act === 'next') {
          if (last) { Sound.play('success'); const cb = st.onDone; this._slides = null; cb(); }
          else { st.i++; Sound.play('click'); this._renderSlide(); }
        } else if (act === 'skip') { Sound.play('click'); const cb = st.onDone; this._slides = null; cb(); }
      });
    });
  },

  showIntro() {
    this._showSlides('intro', DATA.story.intro, () => {
      const S = Game.state;
      S.flags.introSeen = true;
      Game.save();
      this.closeModal();
      this.setPanel('play');
      this.showChapterIntro(DATA.chapters[S.chapter] || DATA.chapters[0]);
    });
  },

  showEnding() {
    this.setPanel('play');
    this._showSlides('ending', DATA.story.ending, () => {
      this.closeModal();
      Game.startFreeMode();
      this.setPanel('play');
      this.toast('🌿 Mode Bebas terbuka! Halaman bebas dijelajahi.', 'good');
      Sound.play('victory');
    });
  },

  objPreviewHtml(ch) {
    return `<ul class="obj-preview">${ch.objectives.map(o => `<li><span>${this.OBJ_ICON[o.type] || '🎯'}</span>${o.label} <b>${o.target}${o.type === 'time' ? ' dtk' : ''}</b></li>`).join('')}</ul>`;
  },

  showChapterIntro(ch) {
    const idx = Game.state.chapter;
    const r = ch.reward || {};
    const rewardTxt = [r.food ? `🍞 +${r.food}` : '', r.leaves ? `🍃 +${r.leaves}` : ''].filter(Boolean).join(' &nbsp; ');
    this.openModal(`<div class="modal chapter-modal">
      <div class="ch-banner">
        <span class="ch-badge">BAB ${idx + 1} / ${DATA.chapters.length}</span>
        <span class="ch-big-ico">${ch.icon}</span>
        <h2>${ch.title}</h2>
      </div>
      <div class="ch-body">
        <div class="ch-story">${ch.intro.map(p => `<p>${p}</p>`).join('')}</div>
        <div class="ch-box">
          <h4>🎯 Tujuan Bab Ini</h4>
          ${this.objPreviewHtml(ch)}
        </div>
        ${rewardTxt ? `<div class="ch-reward"><span>🎁 Hadiah:</span> <b>${rewardTxt}</b></div>` : ''}
        <p class="ch-tip">💡 ${ch.tip}</p>
        <button class="btn btn-primary btn-wide btn-big" id="ch-start">Mulai Bertempur! 🐜</button>
      </div>
    </div>`);
    const btn = document.getElementById('ch-start');
    btn.addEventListener('click', () => {
      Sound.unlock(); Sound.play('success');
      this.closeModal();
      this.setPanel('play');
      this.updateBadges();
    });
    btn.focus({ preventScroll: true });
  },

  showChapterComplete(ch) {
    const r = ch.reward || {};
    const last = Game.state.chapter >= DATA.chapters.length - 1;
    const rewardHtml = [r.food ? `<span class="reward-chip">🍞 +${r.food}</span>` : '', r.leaves ? `<span class="reward-chip">🍃 +${r.leaves}</span>` : ''].join('');
    this.openModal(`<div class="modal complete-modal">
      <div class="complete-burst">🎉</div>
      <span class="ch-badge">BAB ${Game.state.chapter + 1} SELESAI</span>
      <h2>${ch.icon} ${ch.title}</h2>
      <p class="complete-outro">${ch.outro}</p>
      ${rewardHtml ? `<div class="complete-rewards"><span class="rw-label">Hadiah:</span>${rewardHtml}</div>` : ''}
      <button class="btn btn-primary btn-wide btn-big" id="ch-next">${last ? 'Lihat Akhir Cerita 🏆' : 'Lanjut ke Bab Berikutnya →'}</button>
    </div>`);
    const btn = document.getElementById('ch-next');
    btn.addEventListener('click', () => {
      Sound.play('success');
      Game.finishChapter();
    });
    btn.focus({ preventScroll: true });
  },

  showResetConfirm() {
    this.openModal(`<div class="modal confirm-modal">
      <div class="confirm-ico">🗑️</div>
      <h2>Reset Permainan?</h2>
      <p>Semua progres—bab, koloni, upgrade, dan makanan—akan dihapus permanen dan permainan dimulai dari awal.</p>
      <div class="confirm-actions">
        <button class="btn btn-ghost" id="cf-no">Batal</button>
        <button class="btn btn-danger" id="cf-yes">Ya, Reset</button>
      </div>
    </div>`);
    document.getElementById('cf-no').addEventListener('click', () => { Sound.play('click'); this.closeModal(); });
    document.getElementById('cf-yes').addEventListener('click', () => { Sound.play('error'); Game.reset(); });
  }
};
