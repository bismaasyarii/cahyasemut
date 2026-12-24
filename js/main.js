/* ============================================================
   PERJUANGAN SEMUT — MAIN
   Inisialisasi, game loop, papan ketik, autosave.
   ============================================================ */

(function () {
  let last = performance.now();

  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (Game.state && Engine.player && Engine.ctx) {
      const playing = UI.panel === 'play' && !UI.modalOpen && !document.hidden;
      if (playing) {
        UI.updateMoveInput();
        Engine.update(dt);
        Game.state.stats.playTime += dt;
      }
      UI.tick(dt);
      Render.draw(Engine);
    }
    requestAnimationFrame(loop);
  }

  function boot() {
    Game.init();
    Engine.init(document.getElementById('game-canvas'));
    UI.init();
    UI.updateHud(true);
    UI.updateBadges();
    Render.resize(Engine);
    Render.minimap(Engine, UI.els.minimap);
    Render.draw(Engine);

    /* ---- papan ketik ---- */
    window.addEventListener('keydown', e => {
      if (e.repeat && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); return; }
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.code)) {
        if (!UI.modalOpen || e.code === 'Enter' || e.code === 'Space') e.preventDefault();
      }
      if (UI.modalOpen) {
        if (e.code === 'Enter' || e.code === 'Space') {
          const btn = document.querySelector('#modal-root .btn-primary');
          if (btn && !e.repeat) { e.preventDefault(); btn.click(); }
        }
        return;
      }
      Sound.unlock();
      UI.keyDown(e.code);
    });
    window.addEventListener('keyup', e => UI.keyUp(e.code));
    window.addEventListener('blur', () => UI.clearKeys());

    /* ---- ukuran layar ---- */
    window.addEventListener('resize', () => {
      Render.resize(Engine);
      if (Engine.state) Render.draw(Engine);
    });
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => { Render.resize(Engine); });
      ro.observe(document.getElementById('viewport') || document.getElementById('view-play'));
    }

    /* ---- cerita pembuka / lanjutan ---- */
    if (!Game.state.flags.introSeen) {
      setTimeout(() => {
        if (!Game.state.flags.introSeen && !UI.modalOpen) UI.showIntro();
      }, 400);
    } else {
      setTimeout(() => {
        if (!UI.modalOpen) Game.checkObjectives();
      }, 500);
    }

    requestAnimationFrame(loop);

    /* ---- simpan otomatis ---- */
    setInterval(() => { if (Game.state) Game.save(); }, 15000);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && Game.state) { Game.save(); UI.clearKeys(); }
    });
    window.addEventListener('beforeunload', () => { if (Game.state) Game.save(); });
    window.addEventListener('pagehide', () => { if (typeof Sound !== 'undefined') Sound.stopMusic(); });
    document.addEventListener('pointerdown', () => { if (typeof Sound !== 'undefined') Sound.unlock(); }, { once: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
