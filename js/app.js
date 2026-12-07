/* SKY STRIKE - menus, HUD, feedback effects and save integration */
(function () {
  'use strict';

  var canvas = document.getElementById('scene-canvas');
  var screens = ['screen-title', 'screen-stages', 'screen-settings', 'screen-howto', 'screen-pause', 'screen-result'];
  var hud = document.getElementById('hud');
  var touchUI = document.getElementById('touch-ui');
  var banner = document.getElementById('banner');
  var toastEl = document.getElementById('toast');
  var flashEl = document.getElementById('flash');
  var dmgVignette = document.getElementById('damage-vignette');
  var rotateEl = document.getElementById('rotate-hint');
  var appState = 'menu';
  var currentStage = 0;
  var bannerTimer = null;
  var toastTimer = null;
  var dmgTimer = null;
  var lastHud = 0;
  var lastTime = 0;
  var lastScore = -1;
  var isTouch = false;

  function $(id) { return document.getElementById(id); }
  function fmtTime(sec) {
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function hexCss(num, alpha) {
    var r = (num >> 16) & 255, g = (num >> 8) & 255, b = num & 255;
    return alpha !== undefined ? ('rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')') : ('rgb(' + r + ',' + g + ',' + b + ')');
  }

  function showScreen(id) {
    screens.forEach(function (s) { $(s).classList.toggle('hidden', s !== id); });
    var playing = (id === null);
    hud.classList.toggle('hidden', !playing);
    touchUI.classList.toggle('hidden', !(playing && isTouch));
  }

  function showBanner(key, cls, duration) {
    banner.textContent = I18N.t(key);
    banner.className = cls || '';
    banner.classList.remove('hidden');
    if (bannerTimer) clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () { banner.classList.add('hidden'); }, duration || 1600);
  }

  function showToast(kind) {
    var keyMap = { repair: 'powerRepair', bomb: 'powerBomb', spread: 'powerSpread', rapid: 'powerRapid' };
    var text = I18N.t(keyMap[kind] || 'powerSpread');
    toastEl.textContent = text;
    toastEl.className = kind || '';
    // Restart animation cleanly
    void toastEl.offsetWidth;
    toastEl.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.add('hidden'); }, 1250);
  }

  function triggerDamageFlash(livesLeft) {
    dmgVignette.style.opacity = '0.9';
    if (dmgTimer) clearTimeout(dmgTimer);
    dmgTimer = setTimeout(function () { dmgVignette.style.opacity = '0'; }, 180);
    dmgVignette.classList.toggle('low-hp', livesLeft === 1);
  }

  function refreshSaveLabels() {
    $('title-hiscore').textContent = Save.data.hiScore.toLocaleString();
    $('set-hiscore').textContent = Save.data.hiScore.toLocaleString();
    $('set-stage').textContent = Save.data.maxStage;
    $('set-kills').textContent = Save.data.totalKills.toLocaleString();
  }

  function refreshSettings() {
    var st = Save.data.settings;
    I18N.set(st.lang);
    var langs = document.querySelectorAll('#lang-buttons button');
    for (var i = 0; i < langs.length; i++) langs[i].classList.toggle('active', langs[i].getAttribute('data-lang') === st.lang);
    var qs = document.querySelectorAll('[data-quality]');
    for (i = 0; i < qs.length; i++) qs[i].classList.toggle('active', qs[i].getAttribute('data-quality') === st.quality);
    $('btn-sound').textContent = I18N.t('sound') + ': ' + (st.sound ? I18N.t('soundOn') : I18N.t('soundOff'));
    $('btn-music').textContent = I18N.t('bgm') + ': ' + (st.sound && st.bgm ? I18N.t('soundOn') : I18N.t('soundOff'));
    $('btn-lang-title').textContent = I18N.langs[st.lang] || st.lang;
    $('btn-sound').classList.toggle('active', st.sound);
    $('btn-music').classList.toggle('active', st.sound && st.bgm);
    refreshSaveLabels();
    buildStageGrid();
    I18N.apply();
  }

  function buildStageGrid() {
    var grid = $('stage-grid');
    grid.innerHTML = '';
    for (var i = 0; i < DATA.STAGES.length; i++) {
      var stg = DATA.STAGES[i];
      var unlocked = (i + 1) <= Save.data.maxStage;
      var cleared = Save.data.cleared.indexOf(i + 1) >= 0;
      var b = document.createElement('button');
      b.className = 'stage-card' + (unlocked ? '' : ' locked') + (cleared ? ' cleared' : '');
      b.style.setProperty('--stg-accent', hexCss(stg.sky));
      b.style.setProperty('--stg-tint', hexCss(stg.ground, 0.28));
      b.innerHTML = '<span class="num">' + (i + 1) + '</span>' +
        '<span class="name">' + DATA.stageName(i, I18N.current) + '</span>' +
        '<span class="meta">' + (unlocked ? DATA.bossName(stg.boss) : I18N.t('locked')) + '</span>';
      (function (idx) {
        b.addEventListener('click', function () {
          if ((idx + 1) > Save.data.maxStage) return;
          Sound.sfx('uiStart');
          startGame(idx);
        });
      })(i);
      grid.appendChild(b);
    }
  }

  function gotoMenu() {
    appState = 'menu';
    Sound.setPaused(false);
    dmgVignette.classList.remove('low-hp');
    dmgVignette.style.opacity = '0';
    Game.idleMode(true);
    showScreen('screen-title');
    refreshSaveLabels();
  }

  function gotoStageSelect() {
    appState = 'menu';
    Sound.setPaused(false);
    dmgVignette.classList.remove('low-hp');
    dmgVignette.style.opacity = '0';
    Game.idleMode(true);
    buildStageGrid();
    showScreen('screen-stages');
  }

  function startGame(idx) {
    currentStage = Math.max(0, Math.min(DATA.STAGES.length - 1, idx));
    Sound.resume();
    Sound.setPaused(false);
    lastScore = -1;
    dmgVignette.classList.remove('low-hp');
    dmgVignette.style.opacity = '0';
    toastEl.classList.add('hidden');
    Game.start(currentStage);
    appState = 'playing';
    showScreen(null);
    updateHud();
    showBanner('ready', '', 1300);
  }

  function togglePause() {
    if (appState === 'playing') {
      appState = 'paused';
      Sound.setPaused(true);
      showScreen('screen-pause');
    } else if (appState === 'paused') {
      appState = 'playing';
      Sound.setPaused(false);
      showScreen(null);
    }
  }

  function rankFor(stats) {
    var v = stats.score / 1000 + stats.kills * 0.35 + stats.lives * 2;
    if (v > 75) return 'S';
    if (v > 45) return 'A';
    if (v > 25) return 'B';
    return 'C';
  }

  function showResult(stats, cleared) {
    appState = 'result';
    Sound.setPaused(false);
    dmgVignette.classList.remove('low-hp');
    dmgVignette.style.opacity = '0';
    showScreen('screen-result');
    $('result-title').textContent = I18N.t(cleared ? (currentStage === DATA.STAGES.length - 1 ? 'allClear' : 'stageClear') : 'gameOver');
    $('result-score').textContent = stats.score.toLocaleString();
    $('result-kills').textContent = stats.kills;
    $('result-time').textContent = fmtTime(stats.time);
    $('result-rank').textContent = cleared ? rankFor(stats) : '—';
    var extra = [];
    if (stats.score > Save.data.hiScore) extra.push(I18N.t('newRecord'));
    if (cleared && currentStage + 1 === Save.data.maxStage - 1 && currentStage < DATA.STAGES.length - 1) extra.push(I18N.t('unlocked'));

    Save.data.totalKills += stats.kills;
    if (stats.score > Save.data.hiScore) Save.data.hiScore = stats.score;
    if (cleared) {
      var n = currentStage + 1;
      if (Save.data.cleared.indexOf(n) < 0) Save.data.cleared.push(n);
      if (currentStage + 2 > Save.data.maxStage) Save.data.maxStage = Math.min(DATA.STAGES.length, currentStage + 2);
    }
    Save.save();
    refreshSaveLabels();
    $('result-extra').textContent = extra.join('  ·  ');
    $('btn-next').classList.toggle('hidden', !cleared || currentStage >= DATA.STAGES.length - 1);
    $('btn-next').textContent = I18N.t('nextStage');
    $('btn-result-retry').textContent = I18N.t('retry');
    $('btn-result-menu').textContent = I18N.t('menu');
  }

  function renderPips(el, count, max) {
    var html = '';
    for (var i = 0; i < max; i++) {
      html += '<span class="pip' + (i < count ? ' on' : '') + '"></span>';
    }
    el.innerHTML = html;
  }

  function updateHud() {
    var s = Game.hud();
    $('hud-stage').textContent = s.stage;
    $('hud-stage-name').textContent = DATA.stageName(s.stage - 1, I18N.current);

    var scoreEl = $('hud-score');
    if (s.score !== lastScore) {
      scoreEl.textContent = s.score.toLocaleString();
      if (lastScore >= 0 && s.score > lastScore) {
        scoreEl.classList.add('pop');
        setTimeout(function () { scoreEl.classList.remove('pop'); }, 110);
      }
      lastScore = s.score;
    }

    $('hud-wave').textContent = s.wave;
    $('hud-kills').textContent = s.kills;
    $('hud-lives').textContent = s.lives;
    $('hud-bombs').textContent = s.bombs;
    $('hud-weapon').textContent = s.weapon;
    $('hud-time').textContent = fmtTime(s.time);

    var lifePips = $('hud-lives-pips');
    lifePips.classList.toggle('low', s.lives <= 1);
    renderPips(lifePips, s.lives, Math.max(3, s.lives));
    renderPips($('hud-bombs-pips'), s.bombs, Math.max(3, s.bombs));
    dmgVignette.classList.toggle('low-hp', s.lives === 1 && appState === 'playing');

    var hasSpread = s.spreadTime > 0;
    var hasRapid = s.rapidTime > 0;
    $('hud-buffs').classList.toggle('hidden', !hasSpread && !hasRapid);
    $('buff-spread').classList.toggle('hidden', !hasSpread);
    $('buff-rapid').classList.toggle('hidden', !hasRapid);
    if (hasSpread) $('buff-spread-fill').style.width = clampPct(s.spreadTime / 20 * 100) + '%';
    if (hasRapid) $('buff-rapid-fill').style.width = clampPct(s.rapidTime / 18 * 100) + '%';

    var showBoss = s.bossMax > 0 && (Game.phase() === 'boss' || s.bossHp > 0);
    $('boss-bar').classList.toggle('hidden', !showBoss);
    if (showBoss) {
      $('boss-name').textContent = s.bossName;
      $('boss-fill').style.width = clampPct(s.bossHp / s.bossMax * 100) + '%';
    }
  }

  function clampPct(v) { return Math.max(0, Math.min(100, v)); }

  function bindUI() {
    $('btn-start').addEventListener('click', function () {
      Sound.sfx('uiStart');
      startGame(Save.data.maxStage - 1);
    });
    $('btn-stages').addEventListener('click', function () { Sound.sfx('ui'); gotoStageSelect(); });
    $('btn-howto').addEventListener('click', function () { Sound.sfx('ui'); showScreen('screen-howto'); });
    $('btn-settings').addEventListener('click', function () { Sound.sfx('ui'); showScreen('screen-settings'); });
    $('btn-lang-title').addEventListener('click', function () {
      var keys = Object.keys(I18N.langs);
      var i = keys.indexOf(Save.data.settings.lang);
      Save.data.settings.lang = keys[(i + 1) % keys.length];
      Save.save();
      Sound.sfx('ui');
      refreshSettings();
    });
    var backs = document.querySelectorAll('[data-back]');
    for (var i = 0; i < backs.length; i++) {
      backs[i].addEventListener('click', function () {
        Sound.sfx('ui');
        showScreen(this.getAttribute('data-back'));
      });
    }
    $('btn-pause').addEventListener('click', function () { Sound.sfx('ui'); togglePause(); });
    $('btn-resume').addEventListener('click', function () { Sound.sfx('ui'); togglePause(); });
    $('btn-pause-restart').addEventListener('click', function () { Sound.sfx('uiStart'); startGame(currentStage); });
    $('btn-pause-quit').addEventListener('click', function () { Sound.sfx('ui'); gotoMenu(); });
    $('btn-next').addEventListener('click', function () { Sound.sfx('uiStart'); startGame(currentStage + 1); });
    $('btn-result-retry').addEventListener('click', function () { Sound.sfx('uiStart'); startGame(currentStage); });
    $('btn-result-stages').addEventListener('click', function () { Sound.sfx('ui'); gotoStageSelect(); });
    $('btn-result-menu').addEventListener('click', function () { Sound.sfx('ui'); gotoMenu(); });

    var langs = document.querySelectorAll('#lang-buttons button');
    for (i = 0; i < langs.length; i++) {
      langs[i].addEventListener('click', function () {
        Save.data.settings.lang = this.getAttribute('data-lang');
        Save.save(); Sound.sfx('ui'); refreshSettings();
      });
    }
    $('btn-sound').addEventListener('click', function () {
      var st = Save.data.settings;
      st.sound = !st.sound;
      Sound.setEnabled(st.sound);
      if (st.sound) Sound.resume();
      Save.save(); refreshSettings();
    });
    $('btn-music').addEventListener('click', function () {
      var st = Save.data.settings;
      if (!st.sound) { st.sound = true; Sound.setEnabled(true); }
      st.bgm = !st.bgm;
      Sound.setMusic(st.bgm);
      Save.save(); refreshSettings();
    });
    var qs = document.querySelectorAll('[data-quality]');
    for (i = 0; i < qs.length; i++) {
      qs[i].addEventListener('click', function () {
        Save.data.settings.quality = this.getAttribute('data-quality');
        Game.setQuality(Save.data.settings.quality);
        Sound.sfx('ui');
        Save.save(); refreshSettings();
      });
    }
    $('btn-reset').addEventListener('click', function () {
      $('reset-confirm').classList.remove('hidden');
      Sound.sfx('ui');
    });
    $('btn-reset-no').addEventListener('click', function () { $('reset-confirm').classList.add('hidden'); });
    $('btn-reset-yes').addEventListener('click', function () {
      Save.reset();
      Sound.setEnabled(Save.data.settings.sound);
      Sound.setMusic(Save.data.settings.bgm);
      Game.setQuality(Save.data.settings.quality);
      $('reset-confirm').classList.add('hidden');
      refreshSettings();
    });

    Input.bindJoystick($('joystick-zone'), $('joystick-base'), $('joystick-thumb'));
    Input.bindHold($('touch-fire'), 'fire');
    Input.bindHold($('touch-bomb'), 'bomb');
    window.addEventListener('resize', function () { Game.resize(window.innerWidth, window.innerHeight); checkOrientation(); });
  }

  function checkOrientation() {
    if (!isTouch) { rotateEl.classList.add('hidden'); return; }
    var portrait = window.matchMedia('(orientation: portrait)').matches;
    rotateEl.classList.toggle('hidden', !portrait);
  }

  function frame(t) {
    var dt = Math.min(0.05, (t - lastTime) / 1000 || 0);
    lastTime = t;
    var inp = Input.poll();
    if (inp.pauseEdge && (appState === 'playing' || appState === 'paused')) togglePause();
    if (appState === 'playing') {
      Game.update(dt, inp);
      if (t - lastHud > 85) { lastHud = t; updateHud(); }
      flashEl.style.opacity = String(Math.min(0.75, Game.flash() * 0.55));
    } else if (appState === 'menu') {
      Game.update(dt, { x: 0, y: 0, fire: false, bomb: false, pauseEdge: false });
      flashEl.style.opacity = '0';
    }
    Game.render();
    requestAnimationFrame(frame);
  }

  function boot() {
    Save.load();
    var st = Save.data.settings;
    I18N.set(st.lang);
    Sound.enabled = st.sound;
    Sound.musicEnabled = st.bgm;
    Game.init(canvas, {
      onClear: function (stats) { Sound.sfx('clear'); showResult(stats, true); },
      onGameOver: function (stats) { showResult(stats, false); },
      onBossWarning: function () { showBanner('bossWarning', 'warn', 2200); },
      onPickup: function (kind) { showToast(kind); },
      onDamage: function (stats) { triggerDamageFlash(stats.lives); }
    });
    Game.setQuality(st.quality);
    isTouch = window.matchMedia('(pointer: coarse)').matches || ('ontouchstart' in window);
    if (isTouch) document.body.classList.add('touch');
    bindUI();
    refreshSettings();
    Game.idleMode(true);
    showScreen('screen-title');
    checkOrientation();
    if (window.matchMedia) {
      var mq = window.matchMedia('(orientation: portrait)');
      if (mq.addEventListener) mq.addEventListener('change', checkOrientation);
    }
    document.addEventListener('pointerdown', function once() {
      Sound.resume();
      document.removeEventListener('pointerdown', once);
    });
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
