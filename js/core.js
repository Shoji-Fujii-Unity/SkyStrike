/* SKY STRIKE - local save, audio, and unified input */
(function () {
  'use strict';

  /* ---------------- SAVE DATA ---------------- */
  var SAVE_KEY = 'skystrike.save.v1';
  var defaults = {
    hiScore: 0,
    maxStage: 1,
    totalKills: 0,
    cleared: [],
    settings: { lang: 'ja', sound: true, bgm: true, quality: 'auto' }
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  var Save = {
    data: clone(defaults),
    load: function () {
      try {
        var raw = localStorage.getItem(SAVE_KEY);
        if (raw) {
          var p = JSON.parse(raw);
          var d = clone(defaults);
          if (typeof p.hiScore === 'number') d.hiScore = p.hiScore;
          if (typeof p.maxStage === 'number') d.maxStage = Math.max(1, Math.min(12, p.maxStage));
          if (typeof p.totalKills === 'number') d.totalKills = p.totalKills;
          if (Array.isArray(p.cleared)) d.cleared = p.cleared.filter(function (n) { return typeof n === 'number'; });
          if (p.settings) {
            ['lang', 'sound', 'bgm', 'quality'].forEach(function (k) {
              if (p.settings[k] !== undefined) d.settings[k] = p.settings[k];
            });
          }
          this.data = d;
        }
      } catch (e) { this.data = clone(defaults); }
      return this.data;
    },
    save: function () {
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); } catch (e) { /* private mode */ }
    },
    reset: function () {
      this.data = clone(defaults);
      this.save();
    }
  };
  window.Save = Save;

  /* Sound is provided by js/audio.js; keep safe fallback if loaded standalone */
  if (!window.Sound) {
    window.Sound = {
      enabled: true, musicEnabled: true,
      init: function () {}, resume: function () {},
      setEnabled: function () {}, setMusic: function () {},
      setMusicMode: function () {}, setPaused: function () {},
      setEngine: function () {}, setLowQuality: function () {},
      sfx: function () {}, startMusic: function () {}, stopMusic: function () {}
    };
  }

  /* ---------------- INPUT: keyboard + mouse + gamepad + touch ---------------- */
  var keys = {};
  var mouseFire = false;
  var touch = { x: 0, y: 0, fire: false, bomb: false, active: false };
  var prevPadPause = false;
  var prevKeyPause = false;
  var pendingPause = false;

  var preventKeys = {
    ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1,
    Space: 1, ShiftLeft: 1, ShiftRight: 1
  };

  window.addEventListener('keydown', function (e) {
    if (preventKeys[e.code]) e.preventDefault();
    if (!keys[e.code] && (e.code === 'Escape' || e.code === 'KeyP')) pendingPause = true;
    keys[e.code] = true;
  });
  window.addEventListener('keyup', function (e) { keys[e.code] = false; });
  window.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button === 0 && e.target && e.target.id === 'scene-canvas') {
      mouseFire = true;
    }
  });
  window.addEventListener('pointerup', function (e) {
    if (e.pointerType === 'mouse' && e.button === 0) mouseFire = false;
  });
  window.addEventListener('pointercancel', function () { mouseFire = false; });
  window.addEventListener('blur', function () {
    keys = {}; mouseFire = false;
    touch.x = 0; touch.y = 0; touch.fire = false; touch.bomb = false;
  });

  function dead(v, t) { if (t === undefined) t = 0.2; return Math.abs(v) < t ? 0 : (v - Math.sign(v) * t) / (1 - t); }

  var Input = {
    isTouch: false,
    gamepadConnected: false,
    poll: function () {
      var x = 0, y = 0;
      if (keys.KeyA || keys.ArrowLeft) x -= 1;
      if (keys.KeyD || keys.ArrowRight) x += 1;
      if (keys.KeyW || keys.ArrowUp) y += 1;
      if (keys.KeyS || keys.ArrowDown) y -= 1;

      var fire = !!(keys.Space || keys.KeyZ || mouseFire);
      var bomb = !!(keys.ShiftLeft || keys.ShiftRight || keys.KeyB);
      var pauseKey = !!(keys.Escape || keys.KeyP);

      var pads = [];
      try { pads = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { pads = []; }
      var pad = null;
      for (var i = 0; i < pads.length; i++) { if (pads[i]) { pad = pads[i]; break; } }
      this.gamepadConnected = !!pad;
      var padPause = false;
      if (pad) {
        var ax = dead(pad.axes[0] || 0), ay = dead(pad.axes[1] || 0);
        if (pad.buttons[14] && pad.buttons[14].pressed) ax -= 1;
        if (pad.buttons[15] && pad.buttons[15].pressed) ax += 1;
        if (pad.buttons[12] && pad.buttons[12].pressed) ay += 1;
        if (pad.buttons[13] && pad.buttons[13].pressed) ay -= 1;
        if (Math.abs(ax) > Math.abs(x)) x = ax;
        if (Math.abs(ay) > Math.abs(y)) y = -ay;
        if (pad.buttons[0] && pad.buttons[0].pressed) fire = true;
        if ((pad.buttons[1] && pad.buttons[1].pressed) || (pad.buttons[2] && pad.buttons[2].pressed)) bomb = true;
        if (pad.buttons[9] && pad.buttons[9].pressed) padPause = true;
      }

      if (Math.abs(touch.x) > Math.abs(x)) x = touch.x;
      if (Math.abs(touch.y) > Math.abs(y)) y = touch.y;
      if (touch.fire) fire = true;
      if (touch.bomb) bomb = true;

      var pauseEdge = pendingPause;
      pendingPause = false;
      var pauseNow = pauseKey || padPause;
      if (pauseNow && !prevPadPause && !prevKeyPause) pauseEdge = true;
      prevPadPause = padPause;
      prevKeyPause = pauseKey;

      return { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)), fire: fire, bomb: bomb, pauseEdge: pauseEdge };
    },
    bindJoystick: function (zone, base, thumb) {
      var self = this;
      var id = null, cx = 0, cy = 0, radius = 48;
      function start(e) {
        if (id !== null) return;
        id = e.pointerId;
        var r = base.getBoundingClientRect();
        cx = r.left + r.width / 2; cy = r.top + r.height / 2;
        radius = r.width * 0.42;
        base.style.opacity = '0.9';
        try { zone.setPointerCapture(id); } catch (err) { }
        move(e);
      }
      function move(e) {
        if (e.pointerId !== id) return;
        var dx = e.clientX - cx, dy = e.clientY - cy;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d > radius) { dx = dx / d * radius; dy = dy / d * radius; d = radius; }
        thumb.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        touch.x = dx / radius; touch.y = -dy / radius;
        touch.active = true;
      }
      function end(e) {
        if (e.pointerId !== id) return;
        id = null; touch.x = 0; touch.y = 0; touch.active = false;
        thumb.style.transform = 'translate(0,0)';
        base.style.opacity = '0.55';
      }
      zone.addEventListener('pointerdown', start);
      zone.addEventListener('pointermove', move);
      zone.addEventListener('pointerup', end);
      zone.addEventListener('pointercancel', end);
      zone.addEventListener('lostpointercapture', end);
      self.isTouch = true;
    },
    bindHold: function (el, prop) {
      var self = this;
      function on(e) { e.preventDefault(); touch[prop] = true; el.classList.add('pressed'); Sound.resume(); }
      function off(e) { e.preventDefault(); touch[prop] = false; el.classList.remove('pressed'); }
      el.addEventListener('pointerdown', on);
      el.addEventListener('pointerup', off);
      el.addEventListener('pointercancel', off);
      el.addEventListener('pointerleave', off);
      self.isTouch = true;
    }
  };
  window.Input = Input;
})();
