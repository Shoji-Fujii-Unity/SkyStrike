/* SKY STRIKE - 3D Engine (Three.js + Visuals) */
(function () {
  'use strict';

  var T = window.THREE;
  var DATA = window.DATA;
  var S = window.Sound;
  var V = window.Visuals;

  var renderer, scene, camera, worldGroup, entityGroup, bulletGroup, fxGroup;
  var skyDome, sunGroup, sunCore, sunGlow1, sunGlow2, hemi, dir;
  var player, playerBurners = [], playerShadow, contrailL, contrailR;
  var reticleSprite, lockSprite, muzzleSprite;
  var muzzleLife = 0;

  var chunks = [], clouds = [], speedLines = [], ambients = [];
  var enemies = [], pBullets = [], eBullets = [], pickups = [], particles = [], shockwaves = [];
  var boss = null;
  var spawnQueue = [], pending = [];

  var quality = 'auto';
  var curTheme = null;
  var curThemeIdx = 0;
  var idle = true;
  var callbacks = {};
  var stats = {};
  var state = {};
  var shake = 0, flash = 0;
  var clockTime = 0;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function dist2(ax, ay, az, bx, by, bz) {
    var dx = ax - bx, dy = ay - by, dz = az - bz;
    return dx * dx + dy * dy + dz * dz;
  }

  function isLow() { return quality === 'low'; }
  function isHigh() { return quality === 'high'; }

  /* ---------------- WORLD & DECORATION ---------------- */
  var CHUNK_LEN = 90, CHUNK_COUNT = 9, CHUNK_W = 180;

  function clearProps(chunk) {
    for (var i = 0; i < chunk.props.length; i++) chunk.group.remove(chunk.props[i]);
    chunk.props.length = 0;
  }

  function makeSideLandmark(theme, side) {
    var s = rnd(0.85, 1.75);
    var obj;
    if (theme === 'city' || theme === 'ruins' || theme === 'final') {
      obj = new T.Group();
      var h = rnd(16, 44) * s;
      var w = rnd(7, 13);
      var bc = theme === 'city' ? 0x26314d : (theme === 'final' ? 0x522e2e : 0x45464c);
      obj.add(V.mesh('box', V.mat(bc), w, h, w, 0, h / 2, 0));
      if (theme === 'city') {
        var winCol = Math.random() < 0.5 ? 0x5be6ff : (Math.random() < 0.5 ? 0xffcb5c : 0xff62b8);
        var winMat = V.mat(winCol, winCol);
        for (var wy = 4; wy < h - 2; wy += 4.5) {
          obj.add(V.mesh('box', winMat, 0.25, 0.85, w * 0.72, side < 0 ? w * 0.51 : -w * 0.51, wy, 0));
        }
        obj.add(V.makeGlowSprite(winCol, 5)).position.set(0, h + 1.2, 0);
      } else if (theme === 'final') {
        var fMat = V.mat(0xff4a2b, 0xcc2200);
        obj.add(V.mesh('box', fMat, 0.4, h * 0.8, 1.2, side < 0 ? w * 0.51 : -w * 0.51, h * 0.45, 0));
      } else {
        obj.rotation.z = rnd(-0.12, 0.12);
      }
      return obj;
    }
    if (theme === 'coast' || theme === 'ice') {
      if (theme === 'ice') {
        var ih = rnd(12, 26) * s;
        return V.mesh('cone', V.mat(0xbceaf5, 0x103040), rnd(7, 13), ih, rnd(7, 13), 0, ih * 0.45, 0);
      }
      obj = new T.Group();
      obj.add(V.mesh('sphere', V.mat(0x6d7f59), 14 * s, 5 * s, 12 * s, 0, 0.6, 0));
      obj.add(V.mesh('cone', V.mat(0x47824f), 9 * s, 7 * s, 9 * s, 0, 3.2 * s, 0));
      return obj;
    }
    if (theme === 'base') {
      obj = new T.Group();
      obj.add(V.mesh('box', V.mat(0x616b73), 14 * s, 7 * s, 14 * s, 0, 3.5 * s, 0));
      obj.add(V.mesh('cyl', V.mat(0x88939c), 4 * s, 10 * s, 4 * s, 0, 5 * s, side < 0 ? 5 : -5));
      return obj;
    }
    // Mountain / canyon / volcano / desert / plains / snow / jungle
    var mh = rnd(14, 34) * s;
    var mw = rnd(12, 22) * s;
    var mc = theme === 'canyon' ? 0x9c5335
      : (theme === 'volcano' ? 0x3b2a29
      : (theme === 'desert' ? 0xc99c5d
      : (theme === 'snow' ? 0xc8dce8
      : (theme === 'jungle' ? 0x2e643a : 0x4f7852))));
    obj = new T.Group();
    obj.add(V.mesh('cone', V.mat(mc), mw, mh, mw, 0, mh * 0.45, 0));
    if (theme === 'snow' || theme === 'plains') {
      obj.add(V.mesh('cone', V.mat(0xeef6fa), mw * 0.45, mh * 0.35, mw * 0.45, 0, mh * 0.78, 0));
    } else if (theme === 'volcano' && Math.random() < 0.45) {
      var vg = V.makeGlowSprite(0xff5518, 12);
      vg.position.set(0, mh * 0.88, 0);
      obj.add(vg);
    }
    return obj;
  }

  function decorate(chunk) {
    clearProps(chunk);
    var theme = curTheme;
    var p = chunk.props;
    var n = isLow() ? 9 : 14;

    // Central ground props (keep low so gameplay lane stays readable)
    for (var i = 0; i < n; i++) {
      var x = rnd(-42, 42), z = rnd(-CHUNK_LEN / 2, CHUNK_LEN / 2);
      var s = rnd(0.7, 1.45);
      var t = Math.random();
      var obj;

      if (theme === 'plains' || theme === 'jungle' || theme === 'snow') {
        if (t < 0.65) {
          obj = new T.Group();
          obj.add(V.mesh('cyl', V.mat(0x6b4a32), 0.38 * s, 2 * s, 0.38 * s, 0, s, 0));
          obj.add(V.mesh('cone', V.mat(theme === 'snow' ? 0x9ec4b0 : (theme === 'jungle' ? 0x2a6638 : 0x3c8246)), 3 * s, 5.5 * s, 3 * s, 0, 4.2 * s, 0));
          obj.add(V.mesh('cone', V.mat(theme === 'snow' ? 0xdbeff5 : 0x4a9451), 2.1 * s, 4.2 * s, 2.1 * s, 0, 6.6 * s, 0));
        } else if (t < 0.86) {
          obj = V.mesh('sphere', V.mat(theme === 'snow' ? 0xe6f0f4 : 0x729f5b), 7.5 * s, 2.5 * s, 7.5 * s, 0, 0.4, 0);
        } else {
          obj = V.mesh('sphere', V.M.gray, 2.2 * s, 1.6 * s, 2.2 * s, 0, 0.5, 0);
        }
      } else if (theme === 'desert') {
        if (t < 0.55) obj = V.mesh('sphere', V.mat(0xd8b97c), 11 * s, 2.2 * s, 8 * s, 0, -0.2, 0);
        else if (t < 0.78) {
          obj = new T.Group();
          obj.add(V.mesh('cyl', V.mat(0x5b8445), 0.65 * s, 4.6 * s, 0.65 * s, 0, 2.3 * s, 0));
          obj.add(V.mesh('cyl', V.mat(0x5b8445), 0.42 * s, 1.8 * s, 0.42 * s, -0.9 * s, 3.4 * s, 0));
          obj.add(V.mesh('cyl', V.mat(0x5b8445), 0.42 * s, 1.8 * s, 0.42 * s, 0.9 * s, 2.6 * s, 0));
        } else obj = V.mesh('sphere', V.mat(0xa9855b), 2.4 * s, 1.8 * s, 2.4 * s, 0, 0.4, 0);
      } else if (theme === 'coast' || theme === 'ice') {
        if (t < 0.48) {
          obj = V.mesh('plane', V.mat(theme === 'ice' ? 0x99d9eb : 0x4ca9c7, 0x0a2533, { transparent: true, opacity: 0.45 }), 22 * s, 22 * s, 1, 0, 0.08, 0);
          obj.rotation.x = -Math.PI / 2;
        } else if (theme === 'ice' && t < 0.78) {
          obj = V.mesh('cone', V.mat(0xc8edf5), 2.4 * s, 7.5 * s, 2.4 * s, 0, 3.5 * s, 0);
        } else {
          obj = new T.Group();
          obj.add(V.mesh('sphere', V.mat(0x9a9572), 7.5 * s, 1.6 * s, 6.5 * s, 0, 0.15, 0));
          obj.add(V.mesh('cyl', V.mat(0x7a5b3a), 0.28 * s, 4.5 * s, 0.28 * s, 0, 2.6 * s, 0));
          obj.add(V.mesh('cone', V.mat(0x3f8a52), 3.6 * s, 2.0 * s, 3.6 * s, 0, 5.2 * s, 0));
        }
      } else if (theme === 'city' || theme === 'ruins' || theme === 'final' || theme === 'base') {
        if (Math.abs(x) < 16) x = x < 0 ? x - 16 : x + 16; // keep flight/runway corridor clear
        if (t < 0.68) {
          obj = new T.Group();
          var h = rnd(5, 18) * s;
          var bc = theme === 'city' ? 0x354261 : (theme === 'final' ? 0x6b4540 : 0x565960);
          obj.add(V.mesh('box', V.mat(bc), 6 * s, h, 6 * s, 0, h / 2, 0));
          if (theme === 'city') {
            var wc = Math.random() < 0.5 ? 0xffd86b : 0x5be6ff;
            var wm = V.mat(wc, wc);
            for (var wy = 2; wy < h - 1; wy += 3.2) {
              obj.add(V.mesh('box', wm, 0.2, 0.55, 4.2 * s, x > 0 ? -3.05 * s : 3.05 * s, wy, 0));
            }
          }
          if (theme === 'ruins') obj.rotation.z = rnd(-0.14, 0.14);
        } else if (theme === 'base') {
          obj = new T.Group();
          obj.add(V.mesh('box', V.mat(0x6e767d), 14 * s, 4 * s, 10 * s, 0, 2 * s, 0));
          var beacon = V.makeGlowSprite(0xffaa33, 2.6); beacon.position.set(0, 4.8 * s, 0); obj.add(beacon);
        } else {
          obj = V.mesh('box', V.mat(0x2f3338), 4.5 * s, 0.14, 20 * s, 0, 0.08, 0);
        }
      } else if (theme === 'canyon' || theme === 'volcano') {
        if (t < 0.35 && theme === 'volcano') {
          obj = new T.Group();
          var pool = V.mesh('plane', V.M.lava, 16 * s, 13 * s, 1, 0, 0.09, 0);
          pool.rotation.x = -Math.PI / 2; obj.add(pool);
          var lg = V.makeGlowSprite(0xff5518, 9 * s); lg.position.set(0, 1.2, 0); obj.add(lg);
        } else {
          obj = V.mesh('cone', V.mat(theme === 'canyon' ? 0xa35f3e : 0x54413e), (3.5 + Math.random() * 3.5) * s, (7 + Math.random() * 11) * s, (3.5 + Math.random() * 3.5) * s, 0, 4 * s, 0);
        }
      } else {
        obj = V.mesh('sphere', V.M.sand, 4 * s, 2 * s, 4 * s, 0, 0.4, 0);
      }

      obj.position.x += x;
      obj.position.z += z;
      chunk.group.add(obj);
      p.push(obj);
    }

    // Left & right horizon ridge/cityline landmarks
    var sideCount = isLow() ? 3 : 5;
    for (var si = 0; si < sideCount; si++) {
      [-1, 1].forEach(function (side) {
        var lm = makeSideLandmark(theme, side);
        lm.position.x = side * rnd(50, 82);
        lm.position.z = rnd(-CHUNK_LEN / 2, CHUNK_LEN / 2);
        chunk.group.add(lm);
        p.push(lm);
      });
    }
  }

  function makeCloudCluster(tintHex) {
    var cg = new T.Group();
    var smokeTex = V.getSmokeTexture();
    var count = isLow() ? 3 : 5;
    for (var k = 0; k < count; k++) {
      var sm = new T.SpriteMaterial({
        map: smokeTex,
        color: tintHex || 0xffffff,
        transparent: true,
        opacity: 0.42,
        depthWrite: false
      });
      var sp = new T.Sprite(sm);
      var s = rnd(12, 24);
      sp.scale.set(s * 1.45, s * 0.72, 1);
      sp.position.set(rnd(-7, 7), rnd(-1.5, 2.0), rnd(-6, 6));
      cg.add(sp);
    }
    return cg;
  }

  function initWorld() {
    worldGroup = new T.Group();
    scene.add(worldGroup);

    skyDome = V.createSkyDome();
    scene.add(skyDome.mesh);

    for (var i = 0; i < CHUNK_COUNT; i++) {
      var g = new T.Group();
      g.position.z = CHUNK_LEN - i * CHUNK_LEN;
      var ground = V.mesh('plane', V.mat(0x6fa356), CHUNK_W, CHUNK_LEN, 1, 0, 0, 0);
      ground.rotation.x = -Math.PI / 2;
      g.add(ground);
      worldGroup.add(g);
      chunks.push({ group: g, props: [], ground: ground });
    }

    for (var j = 0; j < 14; j++) {
      var cg = makeCloudCluster(0xffffff);
      cg.position.set(rnd(-68, 68), rnd(30, 48), -rnd(0, 620));
      worldGroup.add(cg);
      clouds.push(cg);
    }

    // Sun with double corona glow
    sunGroup = new T.Group();
    sunGroup.position.set(78, 62, -320);
    sunCore = V.mesh('sphere', new T.MeshBasicMaterial({ color: 0xfff5d6, fog: false }), 18, 18, 18, 0, 0, 0);
    sunGroup.add(sunCore);
    sunGlow1 = V.makeGlowSprite(0xffd078, 72);
    sunGlow1.material.fog = false;
    sunGroup.add(sunGlow1);
    sunGlow2 = V.makeGlowSprite(0xffa84c, 130);
    sunGlow2.material.opacity = 0.45;
    sunGlow2.material.fog = false;
    sunGroup.add(sunGlow2);
    scene.add(sunGroup);

    // Speed lines around camera corridor
    var slMat = new T.MeshBasicMaterial({
      color: 0xdff6ff, transparent: true, opacity: 0.25,
      blending: T.AdditiveBlending, depthWrite: false
    });
    for (var sl = 0; sl < 16; sl++) {
      var lm = V.mesh('box', slMat, 0.045, 0.045, rnd(4.5, 9), rnd(-24, 24), rnd(3, 25), -rnd(0, 140));
      worldGroup.add(lm);
      speedLines.push({ mesh: lm, speed: rnd(65, 110) });
    }

    // Ambient weather/atmosphere particles
    var glowTex = V.getGlowTexture();
    for (var ap = 0; ap < 42; ap++) {
      var am = new T.SpriteMaterial({
        map: glowTex, color: 0xffffff, transparent: true, opacity: 0.5,
        blending: T.AdditiveBlending, depthWrite: false
      });
      var asp = new T.Sprite(am);
      asp.position.set(rnd(-32, 32), rnd(2, 26), -rnd(0, 140));
      asp.scale.set(0.5, 0.5, 1);
      asp.visible = false;
      worldGroup.add(asp);
      ambients.push({ sp: asp, vx: 0, vy: 0, phase: Math.random() * 6.28 });
    }
  }

  function setTheme(idx) {
    curThemeIdx = clamp(idx, 0, 11);
    var st = DATA.STAGES[curThemeIdx];
    var th = V.THEMES[st.theme] || V.THEMES.plains;
    var themeChanged = (curTheme !== st.theme);
    curTheme = st.theme;

    scene.background = new T.Color(th.horizon);
    scene.fog = new T.Fog(th.fog, 75, 325);

    if (skyDome) {
      skyDome.uniforms.uTopColor.value.setHex(th.top);
      skyDome.uniforms.uMidColor.value.setHex(th.mid);
      skyDome.uniforms.uHorizonColor.value.setHex(th.horizon);
      skyDome.uniforms.uSunColor.value.setHex(th.glow);
      skyDome.uniforms.uStarAmount.value = th.stars;
      sunGroup.position.set(78, th.sunY, -320);
      skyDome.uniforms.uSunDir.value.copy(sunGroup.position).normalize();
    }

    sunCore.material.color.setHex(th.sun);
    sunGlow1.material.color.setHex(th.glow);
    sunGlow2.material.color.setHex(th.glow);

    var gTex = V.getGroundTexture(st.theme, st.ground);
    var groundMat = new T.MeshPhongMaterial({
      color: 0xffffff,
      map: gTex,
      shininess: (st.theme === 'coast' || st.theme === 'ice') ? 45 : 10,
      specular: (st.theme === 'coast' || st.theme === 'ice') ? 0x5588aa : 0x111111
    });
    if (st.theme === 'volcano') {
      groundMat.emissive.setHex(0x2a0800);
    }

    for (var i = 0; i < chunks.length; i++) {
      chunks[i].ground.material = groundMat;
      if (themeChanged || chunks[i].props.length === 0) decorate(chunks[i]);
    }

    var cloudCol = st.theme === 'city' ? 0x3b4875
      : (st.theme === 'volcano' ? 0x61443e
      : (st.theme === 'final' ? 0x704248
      : (st.theme === 'canyon' ? 0xf2c9a7 : 0xffffff)));
    for (var c = 0; c < clouds.length; c++) {
      var ch = clouds[c].children;
      for (var cc = 0; cc < ch.length; cc++) ch[cc].material.color.setHex(cloudCol);
    }

    hemi.color.setHex(th.sky || th.mid);
    hemi.groundColor.setHex(st.ground);
    dir.color.setHex(th.dir);
    dir.intensity = th.dirInt;

    // Configure ambient weather particles
    var ambMode = th.amb;
    var maxAmb = isLow() ? 10 : (isHigh() ? 42 : 26);
    for (var a = 0; a < ambients.length; a++) {
      var item = ambients[a];
      if (ambMode === 'none' || a >= maxAmb) {
        item.sp.visible = false;
        continue;
      }
      item.sp.visible = true;
      var matA = item.sp.material;
      if (ambMode === 'snow') {
        matA.color.setHex(0xeaf8ff); matA.opacity = 0.65;
        item.sp.scale.set(0.45, 0.45, 1);
        item.vx = rnd(-1.5, 1.5); item.vy = rnd(-4, -2);
      } else if (ambMode === 'ember') {
        matA.color.setHex(a % 2 ? 0xff7722 : 0xffcc44); matA.opacity = 0.85;
        item.sp.scale.set(0.55, 0.55, 1);
        item.vx = rnd(-1.8, 1.8); item.vy = rnd(2.5, 6.0);
      } else if (ambMode === 'neon') {
        matA.color.setHex(a % 3 === 0 ? 0x5be6ff : (a % 3 === 1 ? 0xff5ec4 : 0xffd15c));
        matA.opacity = 0.72;
        item.sp.scale.set(0.5, 0.5, 1);
        item.vx = 0; item.vy = rnd(0.8, 2.2);
      } else if (ambMode === 'dust') {
        matA.color.setHex(0xf2cb91); matA.opacity = 0.45;
        item.sp.scale.set(0.7, 0.4, 1);
        item.vx = rnd(2, 5); item.vy = rnd(-0.5, 0.5);
      } else {
        matA.color.setHex(0xdcf7b5); matA.opacity = 0.5;
        item.sp.scale.set(0.4, 0.4, 1);
        item.vx = rnd(-1, 1); item.vy = rnd(-0.6, 0.8);
      }
    }
  }

  /* ---------------- ENTITIES & FX ---------------- */
  function resetEntities() {
    for (var i = 0; i < enemies.length; i++) entityGroup.remove(enemies[i].mesh);
    enemies.length = 0;
    for (i = 0; i < pBullets.length; i++) bulletGroup.remove(pBullets[i].mesh);
    pBullets.length = 0;
    for (i = 0; i < eBullets.length; i++) bulletGroup.remove(eBullets[i].mesh);
    eBullets.length = 0;
    for (i = 0; i < pickups.length; i++) entityGroup.remove(pickups[i].mesh);
    pickups.length = 0;
    for (i = 0; i < particles.length; i++) {
      fxGroup.remove(particles[i].mesh);
      if (particles[i].kind !== 'debris' && particles[i].mesh.material) particles[i].mesh.material.dispose();
    }
    particles.length = 0;
    for (i = 0; i < shockwaves.length; i++) fxGroup.remove(shockwaves[i].mesh);
    shockwaves.length = 0;
    if (boss) { entityGroup.remove(boss.mesh); boss = null; }
    if (lockSprite) lockSprite.visible = false;
    spawnQueue.length = 0; pending.length = 0;
  }

  function spawnEnemy(type, x, y, z, opts) {
    opts = opts || {};
    var def = DATA.ENEMY[type];
    var meshObj = V.buildEnemyModel(type);
    meshObj.position.set(x, y, z);
    entityGroup.add(meshObj);
    var hpScale = 1 + state.stageLoop * 0.35;
    var e = {
      type: type, def: def, mesh: meshObj, x: x, y: y, z: z,
      hp: def.hp * hpScale, maxHp: def.hp * hpScale, radius: def.radius,
      vx: opts.vx || 0, vy: 0, fireTimer: rnd(0.5, 1.8), timer: 0,
      phase: Math.random() * 6.28, dead: false, hitTimer: 0, smokeCd: 0
    };
    meshObj.rotation.y = Math.PI;
    enemies.push(e);
    return e;
  }

  var bulletGlowMats = {};
  function bulletGlowSprite(hex, scale) {
    if (!bulletGlowMats[hex]) {
      bulletGlowMats[hex] = new T.SpriteMaterial({
        map: V.getGlowTexture(), color: hex, transparent: true,
        opacity: 0.88, blending: T.AdditiveBlending, depthWrite: false
      });
    }
    var sp = new T.Sprite(bulletGlowMats[hex]);
    sp.scale.set(scale, scale, 1);
    return sp;
  }

  function spawnBullet(x, y, z, vx, vy, vz, dmg, color, size, homing) {
    var s = size || (color === 'p' ? 0.22 : 0.3);
    var m;
    if (color === 'p') {
      m = new T.Group();
      var core = V.mesh('cyl', V.M.pBullet, s * 0.85, 2.5, s * 0.85, 0, 0, 0);
      core.rotation.x = -Math.PI / 2;
      m.add(core);
      var auraCol = (spreadTime > 0 || stats.weapon >= 3) ? 0xffae38 : (rapidTime > 0 ? 0x5be6ff : 0xffdf66);
      m.add(bulletGlowSprite(auraCol, s * 6.2));
      m.position.set(x, y, z);
    } else {
      m = new T.Group();
      var bMat = color === 'big' ? V.M.bigBullet : V.M.eBullet;
      m.add(V.mesh('sphereLow', bMat, s * 1.4, s * 1.4, s * 1.4, 0, 0, 0));
      var eCol = color === 'big' ? 0xff8822 : 0xff3b28;
      m.add(bulletGlowSprite(eCol, s * (color === 'big' ? 6.5 : 5.4)));
      m.position.set(x, y, z);
    }
    bulletGroup.add(m);
    var b = {
      mesh: m, x: x, y: y, z: z, vx: vx, vy: vy, vz: vz, dmg: dmg,
      life: 6, radius: s * 1.6, homing: homing || 0, trailCd: 0
    };
    if (color === 'p') pBullets.push(b); else eBullets.push(b);
    return b;
  }

  function aimedBullet(x, y, z, speed, dmg, color, size, homing, spreadX, spreadY) {
    var dx = player.position.x - x, dy = player.position.y - y, dz = player.position.z - z;
    var d = Math.max(1, Math.sqrt(dx * dx + dy * dy + dz * dz));
    var vx = dx / d * speed + (spreadX || 0), vy = dy / d * speed + (spreadY || 0), vz = dz / d * speed;
    return spawnBullet(x, y, z, vx, vy, vz, dmg, color, size, homing);
  }

  function addParticle(kind, x, y, z, vx, vy, vz, scale, life, colorHex, growth) {
    var maxCap = isLow() ? 90 : (isHigh() ? 240 : 160);
    if (particles.length >= maxCap) {
      var old = particles.shift();
      fxGroup.remove(old.mesh);
      if (old.kind !== 'debris' && old.mesh.material) old.mesh.material.dispose();
    }
    var m;
    if (kind === 'debris') {
      m = new T.Mesh(V.GEOS.box, V.mat(colorHex || 0x99a4b0));
      m.scale.set(scale, scale * 0.4, scale * 0.8);
    } else {
      var tex = kind === 'smoke' ? V.getSmokeTexture() : V.getGlowTexture();
      var sm = new T.SpriteMaterial({
        map: tex,
        color: colorHex || 0xffcc44,
        transparent: true,
        opacity: kind === 'smoke' ? 0.65 : 0.95,
        blending: kind === 'smoke' ? T.NormalBlending : T.AdditiveBlending,
        depthWrite: false
      });
      m = new T.Sprite(sm);
      m.scale.set(scale, scale, 1);
    }
    m.position.set(x, y, z);
    fxGroup.add(m);
    particles.push({
      mesh: m, kind: kind, vx: vx, vy: vy, vz: vz,
      life: life, max: life, baseScale: scale, growth: growth || 0,
      rx: rnd(-8, 8), ry: rnd(-8, 8)
    });
  }

  function burst(x, y, z, color, count, power) {
    power = power || 1;
    count = Math.round((count || 12) * (isLow() ? 0.6 : 1));
    var primary = color === 'gold' ? 0xffbb33 : (color === 'red' ? 0xff4422 : (color === 'cyan' ? 0x55e8ff : 0xffffff));

    // Bright flash core for substantial bursts
    if (count >= 8) {
      addParticle('glow', x, y, z, 0, 0, 0, 4.2 * power, 0.16, 0xfff6d6, 14 * power);
    }

    for (var i = 0; i < count; i++) {
      var spd = rnd(4, 15) * power;
      var ang1 = Math.random() * 6.28, ang2 = rnd(-1, 1);
      var vx = Math.cos(ang1) * Math.sqrt(1 - ang2 * ang2) * spd;
      var vy = ang2 * spd;
      var vz = Math.sin(ang1) * Math.sqrt(1 - ang2 * ang2) * spd;

      if (i % 4 === 0 && count >= 8) {
        addParticle('smoke', x + rnd(-0.6, 0.6), y + rnd(-0.6, 0.6), z, vx * 0.35, Math.abs(vy) * 0.4 + 2.5, vz * 0.35,
          rnd(1.5, 2.8) * power, rnd(0.55, 0.95), 0x3b3d42, 2.5 * power);
      } else if (i % 5 === 1 && count >= 10 && !isLow()) {
        addParticle('debris', x, y, z, vx * 1.15, vy * 1.15 + 3, vz * 1.15,
          rnd(0.28, 0.55) * power, rnd(0.45, 0.85), color === 'cyan' ? 0x8ae8ff : 0x6e7580, 0);
      } else {
        var col = i % 2 === 0 ? primary : 0xffee88;
        addParticle('glow', x + rnd(-0.5, 0.5), y + rnd(-0.5, 0.5), z + rnd(-0.5, 0.5),
          vx, vy, vz, rnd(1.0, 2.4) * power, rnd(0.28, 0.62), col, -1.5 * power);
      }
    }
  }

  function shockwave(x, y, z, color, maxScale) {
    var m = new T.Mesh(V.GEOS.ring, new T.MeshBasicMaterial({
      color: color, transparent: true, opacity: 0.92,
      blending: T.AdditiveBlending, depthWrite: false
    }));
    m.position.set(x, y, z);
    m.rotation.x = Math.PI / 2;
    fxGroup.add(m);
    shockwaves.push({ mesh: m, life: 0.72, max: 0.72, scale: maxScale || 28 });

    // Vertical/angled secondary shock ring for 3D punch
    var m2 = new T.Mesh(V.GEOS.ringThin, new T.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.7,
      blending: T.AdditiveBlending, depthWrite: false
    }));
    m2.position.set(x, y, z);
    fxGroup.add(m2);
    shockwaves.push({ mesh: m2, life: 0.52, max: 0.52, scale: (maxScale || 28) * 0.78 });
  }

  function spawnPickup(x, y, z) {
    var r = Math.random();
    var kind = r < 0.32 ? 'repair' : (r < 0.56 ? 'bomb' : (r < 0.8 ? 'spread' : 'rapid'));
    var colorMap = { repair: V.M.green, bomb: V.M.blue, spread: V.M.gold, rapid: V.M.cyan };
    var hexMap = { repair: 0x4eff7a, bomb: 0x4fb4ff, spread: 0xffd244, rapid: 0x44f0ff };

    var g = new T.Group();
    g.add(V.mesh('octa', colorMap[kind], 1.45, 1.85, 1.45, 0, 0, 0));
    var ring = V.mesh('ringThin', colorMap[kind], 1.35, 1.35, 1.35, 0, 0, 0);
    ring.rotation.x = Math.PI / 3;
    g.add(ring);
    g.add(V.makeGlowSprite(hexMap[kind], 4.2));
    g.position.set(x, y, z);
    entityGroup.add(g);
    pickups.push({ mesh: g, ring: ring, kind: kind, x: x, y: y, z: z, t: 0 });
  }

  /* ---------------- WAVES / BOSS ---------------- */
  function formationPos(count, i, formation, alt, groundUnit) {
    var x = 0, y = alt || (groundUnit ? 1.3 : 12);
    if (groundUnit) y = groundUnit === 'boat' ? 0.8 : 1.3;
    if (formation === 'vee') {
      var half = (count - 1) / 2;
      x = (i - half) * 3.6;
      y += Math.abs(i - half) * 0.9;
    } else if (formation === 'wave') {
      x = (i % 2 ? 1 : -1) * (2 + Math.floor(i / 2) * 3.4);
      y += Math.sin(i * 1.3) * 3;
    } else {
      x = count === 1 ? rnd(-6, 6) : (i - (count - 1) / 2) * (26 / Math.max(1, count - 1));
    }
    return { x: clamp(x, -15, 15), y: y };
  }

  function beginWave(idx) {
    var stage = DATA.STAGES[state.stage];
    var wave = stage.waves[idx];
    stats.wave = idx + 1;
    var delay = 0;
    for (var gi = 0; gi < wave.groups.length; gi++) {
      var gr = wave.groups[gi];
      var def = DATA.ENEMY[gr.type];
      var interval = gr.interval || (def.air ? 0.3 : 0.45);
      for (var i = 0; i < gr.count; i++) {
        var pos = formationPos(gr.count, i, gr.formation, gr.alt, def.air ? null : gr.type);
        spawnQueue.push({
          t: delay + i * interval,
          type: gr.type, x: pos.x, y: pos.y,
          z: -165 - (gr.formation === 'column' ? i * 8 : (gi % 2) * 12)
        });
      }
      delay += 0.5;
    }
    spawnQueue.sort(function (a, b) { return a.t - b.t; });
    state.phase = 'wave';
    state.phaseTimer = wave.delay;
  }

  function spawnBoss(id) {
    var def = DATA.BOSS[id];
    var isGround = id === 'tank' || id === 'ship';
    var y = isGround ? 3 : (id === 'fort' ? 15 : 13);
    var m = V.buildBossModel(id);
    m.position.set(0, y, -140);
    entityGroup.add(m);
    var hp = def.hp * (1 + state.stageLoop * 0.6);
    boss = {
      id: id, def: def, mesh: m, x: 0, y: y, z: -140, hp: hp, maxHp: hp,
      t: 0, fire: 1.5, fire2: 3.0, spawnDrone: 5, angle: 0, dead: false,
      hitTimer: 0, smokeCd: 0
    };
    stats.bossName = DATA.bossName(id);
    stats.bossHp = hp;
    stats.bossMax = hp;
    state.phase = 'boss';
    S.setMusicMode('boss', state.stage);
  }

  function bossAttack(dt) {
    if (!boss || boss.dead) return;
    var bx = boss.x, by = boss.y, bz = boss.z;
    boss.fire -= dt; boss.fire2 -= dt; boss.spawnDrone -= dt;
    var ratio = boss.hp / boss.maxHp;

    if (boss.id === 'heavy') {
      if (boss.fire <= 0) {
        boss.fire = 1.5;
        for (var i = -2; i <= 2; i++) aimedBullet(bx + i * 2.2, by - 1, bz + 3, 32, 1, 'big', 0.5, 0, i * 1.3, -2);
      }
      if (boss.fire2 <= 0) {
        boss.fire2 = 3.2;
        for (var j = -3; j <= 3; j++) aimedBullet(bx, by, bz + 4, 28, 1, 'red', 0.32, 0, j * 2.4, 0);
      }
    } else if (boss.id === 'tank') {
      if (boss.fire <= 0) {
        boss.fire = 1.9;
        aimedBullet(bx - 1.1, by + 5, bz + 8, 48, 2, 'big', 0.85, 0, 0, 0);
        aimedBullet(bx + 1.1, by + 5, bz + 8, 42, 2, 'big', 0.7, 0, -3, 0);
      }
      if (boss.fire2 <= 0) {
        boss.fire2 = 2.8;
        for (var k = -2; k <= 2; k++) aimedBullet(bx + k * 1.5, by + 3, bz + 2, 26, 1, 'red', 0.32, 0.5, k * 1.2, 0);
      }
    } else if (boss.id === 'heli') {
      if (boss.fire <= 0) {
        boss.fire = 0.85;
        for (var h = 0; h < 4; h++) aimedBullet(bx, by - 2, bz + 2, 42, 1, 'red', 0.28, 0, (h - 1.5) * 0.9, 0);
      }
      if (boss.fire2 <= 0) {
        boss.fire2 = 3.0;
        for (var m = -1; m <= 1; m++) aimedBullet(bx + m * 4, by - 2, bz + 2, 30, 1, 'big', 0.45, 0.7, 0, 0);
      }
    } else if (boss.id === 'ship') {
      if (boss.fire <= 0) {
        boss.fire = 2.2;
        for (var a = -5; a <= 5; a++) spawnBullet(bx + a * 2.0, by + 4, bz + 4, a * 1.6, -1, 30, 1, 'red', 0.32, 0);
      }
      if (boss.fire2 <= 0) {
        boss.fire2 = 3.4;
        for (var b = -2; b <= 2; b++) aimedBullet(bx + b * 2.5, by + 2, bz + 6, 27, 1, 'big', 0.5, 0.55, 0, 0);
      }
    } else if (boss.id === 'fort') {
      if (boss.fire <= 0) {
        boss.fire = 1.9;
        boss.angle += 0.42;
        for (var c = 0; c < 14; c++) {
          var ang = boss.angle + c / 14 * Math.PI * 2;
          spawnBullet(bx, by, bz + 3, Math.cos(ang) * 22, Math.sin(ang) * 14, 20, 1, 'red', 0.3, 0);
        }
      }
      if (boss.fire2 <= 0) {
        boss.fire2 = 4.2;
        for (var d = -1; d <= 1; d++) aimedBullet(bx + d * 8, by - 3, bz + 2, 34, 1, 'big', 0.55, 0.25, 0, 0);
      }
    } else {
      if (boss.spawnDrone <= 0) {
        boss.spawnDrone = 6.5;
        spawnEnemy('fighter', bx - 6, by + 2, bz + 2);
        spawnEnemy('fighter', bx + 6, by + 2, bz + 2);
      }
      if (ratio > 0.66) {
        if (boss.fire <= 0) {
          boss.fire = 1.5;
          for (var e = -4; e <= 4; e++) aimedBullet(bx, by, bz + 3, 30, 1, 'red', 0.33, 0, e * 1.7, 0);
        }
        if (boss.fire2 <= 0) {
          boss.fire2 = 3.0;
          for (var f = -2; f <= 2; f++) aimedBullet(bx + f * 2, by - 1, bz + 3, 28, 1, 'big', 0.5, 0.4, 0, 0);
        }
      } else if (ratio > 0.33) {
        if (boss.fire <= 0) {
          boss.fire = 1.25;
          boss.angle += 0.5;
          for (var g = 0; g < 16; g++) {
            var ag = boss.angle + g / 16 * Math.PI * 2;
            spawnBullet(bx, by, bz + 2, Math.cos(ag) * 24, Math.sin(ag) * 16, 21, 1, 'red', 0.32, 0);
          }
        }
        if (boss.fire2 <= 0) {
          boss.fire2 = 4.0;
          spawnEnemy('drone', bx, by - 2, bz + 5);
          spawnEnemy('drone', bx + 5, by - 2, bz + 5);
        }
      } else {
        if (boss.fire <= 0) {
          boss.fire = 0.7;
          for (var q = -3; q <= 3; q++) aimedBullet(bx + q, by, bz + 2, 38, 1, 'red', 0.28, 0, q * 0.5, 0);
        }
        if (boss.fire2 <= 0) {
          boss.fire2 = 2.0;
          aimedBullet(bx, by, bz + 4, 50, 2, 'big', 0.9, 0, 0, 0);
        }
      }
    }
  }

  /* ---------------- PLAYER / COMBAT ---------------- */
  var playerX = 0, playerY = 8, invuln = 0, fireCd = 0, rapidTime = 0, spreadTime = 0, bombCd = 0;
  var currentTarget = null;

  function findTarget() {
    var target = null, best = 1e9;
    for (var q = 0; q < enemies.length; q++) {
      var e0 = enemies[q];
      if (e0.dead || e0.z > player.position.z - 6) continue;
      var score0 = Math.abs(e0.x - playerX) + Math.abs(e0.y - playerY) * 0.5 + (player.position.z - e0.z) * 0.05;
      if (score0 < best) { best = score0; target = e0; }
    }
    if (boss && !boss.dead && boss.z < player.position.z - 6) target = boss;
    return target;
  }

  function playerFire() {
    var lvl = stats.weapon;
    var y = playerY;
    var z = player.position.z - 2.3;
    var target = findTarget();
    currentTarget = target;
    var ax = 0, ay = 0;
    if (target) {
      ax = clamp((target.x - playerX) * 1.5, -24, 24);
      ay = clamp((target.y - y) * 1.4, -14, 14);
    }
    var spreadOn = spreadTime > 0 || lvl >= 3;
    if (spreadOn) {
      var n = lvl >= 3 ? 4 : 3;
      for (var i = 0; i < n; i++) {
        var off = (i - (n - 1) / 2) * (lvl >= 3 ? 2.2 : 2.6);
        var vx = ax + (i - (n - 1) / 2) * (lvl >= 3 ? 7 : 10);
        spawnBullet(playerX + off, y - 0.1, z, vx, ay, -95, lvl >= 3 ? 1.1 : 1, 'p', 0.26, 0);
      }
    } else if (lvl === 2) {
      spawnBullet(playerX - 1.1, y - 0.1, z, ax - 1, ay, -95, 1, 'p', 0.28, 0);
      spawnBullet(playerX + 1.1, y - 0.1, z, ax + 1, ay, -95, 1, 'p', 0.28, 0);
      spawnBullet(playerX, y + 0.5, z, ax, ay, -95, 1, 'p', 0.28, 0);
    } else {
      spawnBullet(playerX - 0.95, y - 0.1, z, ax, ay, -95, 1, 'p', 0.3, 0);
      spawnBullet(playerX + 0.95, y - 0.1, z, ax, ay, -95, 1, 'p', 0.3, 0);
    }
    muzzleLife = 0.055;
    S.sfx('shoot', { x: playerX, rapid: rapidTime > 0, spread: spreadOn });
  }

  function damagePlayer() {
    if (invuln > 0 || state.phase === 'over' || state.phase === 'clear') return;
    stats.lives--;
    invuln = 2.4;
    stats.weapon = 1;
    rapidTime = 0; spreadTime = 0;
    flash = 1; shake = 1.2;
    S.sfx('damage');
    if (callbacks.onDamage) callbacks.onDamage(stats);
    burst(playerX, playerY, player.position.z, 'red', 20, 1.3);
    shockwave(playerX, playerY, player.position.z, 0xff4433, 12);
    if (stats.lives <= 0) {
      state.phase = 'over';
      burst(playerX, playerY, player.position.z, 'gold', 42, 2.3);
      shockwave(playerX, playerY, player.position.z, 0xffaa33, 28);
      S.sfx('bigboom');
      S.setEngine(0);
      S.setMusicMode('gameover');
      pending.push({ t: 1.6, fn: function () { S.sfx('gameover'); if (callbacks.onGameOver) callbacks.onGameOver(stats); } });
    }
  }

  function killEnemy(e) {
    if (e.dead) return;
    e.dead = true;
    stats.kills++;
    stats.score += Math.round(e.def.score * (1 + state.stageLoop * 0.25));
    var big = e.type === 'train' || e.type === 'bomber';
    burst(e.x, e.y, e.z, 'gold', e.type === 'train' ? 36 : (big ? 22 : 14), e.type === 'train' ? 1.9 : 1.15);
    if (big) shockwave(e.x, e.y, e.z, 0xffaa44, e.type === 'train' ? 24 : 15);
    if (e.type === 'balloon') {
      for (var i = 0; i < 5; i++) aimedBullet(e.x, e.y, e.z, 22 + i * 2, 1, 'red', 0.3, 0, (i - 2) * 2.5, 0);
    }
    if (Math.random() < 0.12) spawnPickup(e.x, e.y, e.z);
    S.sfx(e.type === 'train' ? 'bigboom' : 'boom', { x: e.x, size: big ? 1.25 : 1 });
    entityGroup.remove(e.mesh);
  }

  function killBoss() {
    if (!boss || boss.dead) return;
    boss.dead = true;
    stats.score += boss.def.score * (1 + state.stageLoop);
    S.sfx('bigboom', { x: boss.x });
    flash = 0.7;
    shockwave(boss.x, boss.y, boss.z, 0xffcc44, 52);

    // Clear remaining enemy bullets dramatically on boss kill
    for (var b = eBullets.length - 1; b >= 0; b--) {
      burst(eBullets[b].x, eBullets[b].y, eBullets[b].z, 'gold', 3, 0.5);
      bulletGroup.remove(eBullets[b].mesh);
      eBullets.splice(b, 1);
    }

    for (var i = 0; i < 8; i++) {
      pending.push({
        t: i * 0.17,
        fn: (function (n, bx, by, bz) {
          return function () {
            var ox = bx + rnd(-8, 8), oy = by + rnd(-4, 4), oz = bz + rnd(-6, 6);
            burst(ox, oy, oz, n % 2 ? 'red' : 'gold', 24, 2.1);
            if (n % 2 === 0) shockwave(ox, oy, oz, 0xff9933, 28);
            S.sfx('boom', { x: ox, size: 1.2 });
          };
        })(i, boss.x, boss.y, boss.z)
      });
    }
    pending.push({
      t: 1.15,
      fn: function () {
        if (boss) {
          burst(boss.x, boss.y, boss.z, 'gold', 40, 2.8);
          shockwave(boss.x, boss.y, boss.z, 0xffffff, 65);
          flash = 0.9;
          entityGroup.remove(boss.mesh);
          boss = null;
        }
      }
    });
    pending.push({
      t: 2.35,
      fn: function () {
        state.phase = 'clear';
        S.setEngine(0);
        S.setMusicMode('clear');
        if (callbacks.onClear) callbacks.onClear(stats);
      }
    });
    stats.bossHp = 0;
    shake = 1.8;
  }

  function useBomb() {
    if (idle || state.phase === 'over' || state.phase === 'clear' || bombCd > 0) return;
    if (stats.bombs <= 0) return;
    stats.bombs--;
    bombCd = 0.55;
    S.sfx('bomb');
    flash = 1.1; shake = 1.5;
    shockwave(playerX, playerY, player.position.z - 5, 0x7ae8ff, 78);
    burst(playerX, playerY, player.position.z - 6, 'cyan', 28, 2.0);
    for (var i = eBullets.length - 1; i >= 0; i--) {
      burst(eBullets[i].x, eBullets[i].y, eBullets[i].z, 'cyan', 3, 0.5);
      bulletGroup.remove(eBullets[i].mesh); eBullets.splice(i, 1);
    }
    for (var j = enemies.length - 1; j >= 0; j--) {
      var e = enemies[j];
      e.hp -= 7;
      e.hitTimer = 0.14;
      burst(e.x, e.y, e.z, 'cyan', 7, 0.9);
      if (e.hp <= 0) {
        killEnemy(e);
        enemies.splice(j, 1);
      }
    }
    if (boss && !boss.dead) {
      boss.hp -= 30;
      boss.hitTimer = 0.14;
      burst(boss.x, boss.y, boss.z, 'cyan', 16, 1.4);
      stats.bossHp = Math.max(0, boss.hp);
      if (boss.hp <= 0) killBoss();
    }
  }

  function applyPickup(p) {
    if (p.kind === 'repair') stats.lives = Math.min(6, stats.lives + 1);
    else if (p.kind === 'bomb') stats.bombs = Math.min(5, stats.bombs + 1);
    else if (p.kind === 'spread') { stats.weapon = Math.min(3, stats.weapon + 1); spreadTime = 20; }
    else { rapidTime = 18; }
    stats.score += 150;
    S.sfx('power', { x: p.x, kind: p.kind });
    burst(p.x, p.y, p.z, p.kind === 'repair' || p.kind === 'rapid' ? 'cyan' : 'gold', 14, 0.9);
    if (callbacks.onPickup) callbacks.onPickup(p.kind);
  }

  /* ---------------- UPDATE ---------------- */
  function updateWorld(dt, speed) {
    for (var i = 0; i < chunks.length; i++) {
      var c = chunks[i];
      c.group.position.z += speed * dt;
      if (c.group.position.z > CHUNK_LEN * 1.6) {
        c.group.position.z -= CHUNK_COUNT * CHUNK_LEN;
        decorate(c);
      }
    }
    for (var j = 0; j < clouds.length; j++) {
      clouds[j].position.z += speed * 0.45 * dt;
      if (clouds[j].position.z > 40) { clouds[j].position.z -= 620; clouds[j].position.x = rnd(-68, 68); }
    }

    // Speed lines
    var showSL = !isLow() && !idle;
    for (var sl = 0; sl < speedLines.length; sl++) {
      var sItem = speedLines[sl];
      sItem.mesh.visible = showSL;
      if (!showSL) continue;
      sItem.mesh.position.z += (speed + sItem.speed) * dt;
      if (sItem.mesh.position.z > 18) {
        sItem.mesh.position.z = -140;
        sItem.mesh.position.x = rnd(-25, 25);
        sItem.mesh.position.y = rnd(3, 24);
      }
    }

    // Ambient atmosphere particles
    for (var a = 0; a < ambients.length; a++) {
      var amb = ambients[a];
      if (!amb.sp.visible) continue;
      amb.sp.position.x += (amb.vx + Math.sin(clockTime * 1.5 + amb.phase) * 0.7) * dt;
      amb.sp.position.y += amb.vy * dt;
      amb.sp.position.z += speed * 0.85 * dt;
      if (amb.sp.position.z > 20 || amb.sp.position.y < 0.5 || amb.sp.position.y > 32) {
        amb.sp.position.z = -130;
        amb.sp.position.x = rnd(-32, 32);
        amb.sp.position.y = amb.vy > 0 ? rnd(1, 5) : rnd(12, 26);
      }
    }

    clockTime += dt;
    if (skyDome) skyDome.uniforms.uTime.value = clockTime;
  }

  function animatePlayer(dt, input) {
    var ix = input ? input.x : Math.sin(clockTime * 0.5) * 0.35;
    var iy = input ? input.y : Math.sin(clockTime * 0.35) * 0.15;
    playerX = clamp(playerX + ix * 19 * dt, -16, 16);
    playerY = clamp(playerY + iy * 13 * dt, 2.5, 23);
    player.position.x += (playerX - player.position.x) * Math.min(1, dt * 8);
    player.position.y += (playerY - player.position.y) * Math.min(1, dt * 8);
    player.position.z = 2;
    player.rotation.z += (-ix * 0.52 - player.rotation.z) * Math.min(1, dt * 6.5);
    player.rotation.x += (iy * 0.2 - player.rotation.x) * Math.min(1, dt * 6.5);
    player.visible = !(invuln > 0 && Math.floor(invuln * 12) % 2 === 0);

    // Dynamic afterburners
    var throttle = input ? (0.85 + Math.abs(iy) * 0.22 + (input.fire ? 0.15 : 0)) : 0.8;
    var flicker = 0.92 + Math.sin(clockTime * 48) * 0.08 + Math.random() * 0.08;
    for (var bi = 0; bi < playerBurners.length; bi++) {
      playerBurners[bi].scale.set(0.95, 0.95, throttle * flicker);
    }

    // Muzzle flash
    if (muzzleSprite) {
      if (muzzleLife > 0) {
        muzzleLife -= dt;
        muzzleSprite.visible = player.visible;
        var ms = 1.6 + (muzzleLife / 0.055) * 2.2;
        muzzleSprite.scale.set(ms, ms, 1);
      } else {
        muzzleSprite.visible = false;
      }
    }

    // Contact shadow on ground
    if (playerShadow) {
      playerShadow.position.set(player.position.x, 0.12, player.position.z);
      var shScale = 6.5 + player.position.y * 0.35;
      playerShadow.scale.set(shScale, shScale * 0.72, 1);
      playerShadow.material.opacity = clamp(0.62 - player.position.y * 0.018, 0.12, 0.58);
      playerShadow.visible = player.visible;
    }

    // Wingtip contrails
    var stage = DATA.STAGES[state.stage] || DATA.STAGES[0];
    var ws = idle ? 16 : stage.speed;
    if (contrailL && contrailR) {
      var showTrail = !isLow() && player.visible;
      contrailL.mesh.visible = showTrail;
      contrailR.mesh.visible = showTrail;
      if (showTrail) {
        var rCos = Math.cos(player.rotation.z), rSin = Math.sin(player.rotation.z);
        var wingSpan = 4.35;
        contrailL.push(
          player.position.x - wingSpan * rCos,
          player.position.y - wingSpan * rSin,
          player.position.z + 1.05,
          ws, dt
        );
        contrailR.push(
          player.position.x + wingSpan * rCos,
          player.position.y + wingSpan * rSin,
          player.position.z + 1.05,
          ws, dt
        );
      }
    }

    // Camera follow
    var cx = player.position.x * 0.5;
    var cy = 6.5 + player.position.y * 0.32;
    camera.position.x += (cx - camera.position.x) * Math.min(1, dt * 3.5);
    camera.position.y += (cy - camera.position.y) * Math.min(1, dt * 3.5);
    camera.lookAt(player.position.x * 0.25, player.position.y * 0.25 + 2.2, -22);
    if (shake > 0) {
      camera.position.x += rnd(-1, 1) * shake * 0.85;
      camera.position.y += rnd(-1, 1) * shake * 0.65;
      shake = Math.max(0, shake - dt * 2.5);
    }
    if (flash > 0) flash = Math.max(0, flash - dt * 1.8);
    if (skyDome) skyDome.mesh.position.copy(camera.position);

    // 3D reticle & target lock marker
    if (reticleSprite) {
      reticleSprite.visible = !idle && state.phase !== 'over' && state.phase !== 'clear';
      if (reticleSprite.visible) {
        reticleSprite.position.set(player.position.x * 0.9, player.position.y * 0.92 + 0.4, -34);
        reticleSprite.material.rotation += dt * 0.5;
      }
    }
    if (lockSprite) {
      var tgt = !idle ? findTarget() : null;
      if (tgt && state.phase !== 'over' && state.phase !== 'clear') {
        lockSprite.visible = true;
        lockSprite.position.set(tgt.x, tgt.y, tgt.z + 1.5);
        var ls = (tgt === boss ? 10 : 4.2) + Math.sin(clockTime * 12) * 0.35;
        lockSprite.scale.set(ls, ls, 1);
        lockSprite.material.rotation -= dt * 1.8;
      } else {
        lockSprite.visible = false;
      }
    }
  }

  function updateHitFlash(entity, dt) {
    if (!entity.mesh || !entity.mesh.userData.hullMat) return;
    if (entity.hitTimer > 0) {
      entity.hitTimer = Math.max(0, entity.hitTimer - dt);
      entity.mesh.userData.hullMat.emissive.setHex(entity.hitTimer > 0 ? 0xff7722 : 0x000000);
    }
  }

  function updateBullets(dt, worldSpeed) {
    var i, b;
    for (i = pBullets.length - 1; i >= 0; i--) {
      b = pBullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.life -= dt;
      b.mesh.position.set(b.x, b.y, b.z);
      if (b.life <= 0 || b.z < -210 || Math.abs(b.x) > 45 || b.y < 0) {
        bulletGroup.remove(b.mesh); pBullets.splice(i, 1); continue;
      }
      var hit = false;
      for (var j = 0; j < enemies.length; j++) {
        var e = enemies[j];
        var hitR = e.radius + b.radius + 0.9;
        if (Math.abs(b.z - e.z) < 5 && dist2(b.x, b.y, b.z, e.x, e.y, e.z) < hitR * hitR) {
          e.hp -= b.dmg; hit = true;
          e.hitTimer = 0.08;
          burst(b.x, b.y, b.z, 'gold', 5, 0.45);
          S.sfx('hit', { x: e.x });
          if (e.hp <= 0) killEnemy(e);
          break;
        }
      }
      if (!hit && boss && !boss.dead && Math.abs(b.z - boss.z) < 9 && dist2(b.x, b.y, b.z, boss.x, boss.y, boss.z) < 100) {
        boss.hp -= b.dmg;
        boss.hitTimer = 0.06;
        stats.bossHp = Math.max(0, boss.hp);
        hit = true;
        burst(b.x, b.y, b.z, 'gold', 6, 0.55);
        S.sfx('hit', { x: boss.x });
        if (boss.hp <= 0) killBoss();
      }
      if (hit) { bulletGroup.remove(b.mesh); pBullets.splice(i, 1); }
    }

    for (i = eBullets.length - 1; i >= 0; i--) {
      b = eBullets[i];
      if (b.homing > 0) {
        var dx = player.position.x - b.x, dy = player.position.y - b.y;
        var d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
        b.vx += dx / d * b.homing * 60 * dt;
        b.vy += dy / d * b.homing * 60 * dt;
        b.trailCd -= dt;
        if (b.trailCd <= 0 && !isLow()) {
          b.trailCd = 0.065;
          addParticle('smoke', b.x, b.y, b.z, 0, 0.3, 4, 0.7, 0.25, 0xdddddd, 1.2);
        }
      }
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt + worldSpeed * 0.06 * dt; b.life -= dt;
      b.mesh.position.set(b.x, b.y, b.z);
      if (b.life <= 0 || b.z > 35 || b.y < -2 || Math.abs(b.x) > 60) {
        bulletGroup.remove(b.mesh); eBullets.splice(i, 1); continue;
      }
      if (invuln <= 0 && Math.abs(b.z - player.position.z) < 2.5 &&
        dist2(b.x, b.y, b.z, player.position.x, player.position.y, player.position.z) < (b.radius + 0.85) * (b.radius + 0.85)) {
        bulletGroup.remove(b.mesh); eBullets.splice(i, 1);
        damagePlayer();
      }
    }
  }

  function updateEnemies(dt, worldSpeed) {
    for (var i = enemies.length - 1; i >= 0; i--) {
      var e = enemies[i];
      if (e.dead) { enemies.splice(i, 1); continue; }
      e.timer += dt;
      e.fireTimer -= dt;
      updateHitFlash(e, dt);

      // Smoke from damaged heavy units
      if (e.hp < e.maxHp * 0.45 && (e.type === 'train' || e.type === 'bomber' || e.type === 'heli')) {
        e.smokeCd -= dt;
        if (e.smokeCd <= 0) {
          e.smokeCd = 0.14;
          addParticle('smoke', e.x + rnd(-0.6, 0.6), e.y + 0.5, e.z, rnd(-1, 1), 2.5, 4, 1.3, 0.5, 0x2e2e33, 2.2);
        }
      }

      var baseSpeed = worldSpeed * 0.72 + e.def.speed;
      e.z += baseSpeed * dt;
      if (e.type === 'drone') {
        e.x += (playerX - e.x) * dt * 0.45;
        e.y += (playerY - e.y) * dt * 0.35;
      } else if (e.type === 'fighter' || e.type === 'bomber') {
        e.x += Math.sin(e.timer * 1.2 + e.phase) * dt * 4;
      } else if (e.type === 'apc') {
        e.x += Math.sin(e.timer * 2.4 + e.phase) * dt * 11;
      } else if (e.type === 'heli') {
        e.y += Math.sin(e.timer * 1.7) * dt * 2;
      } else if (e.type === 'balloon') {
        e.x += Math.sin(e.timer * 0.7 + e.phase) * dt * 2;
      }
      e.x = clamp(e.x, -24, 24);
      e.mesh.position.set(e.x, e.y, e.z);
      e.mesh.rotation.z = Math.sin(e.timer * 2 + e.phase) * 0.12;
      var parts = e.mesh.children;
      for (var k = 0; k < parts.length; k++) if (parts[k].userData.spin) parts[k].rotation.y += dt * 22;

      if (e.def.fire > 0 && e.fireTimer <= 0 && e.z > -95 && e.z < 22) {
        e.fireTimer = e.def.fire * rnd(0.85, 1.25);
        var et = e.type;
        if (et === 'fighter') aimedBullet(e.x, e.y, e.z + 1, 42, 1, 'red', 0.3, 0, 0, 0);
        else if (et === 'bomber') {
          for (var a = -1; a <= 1; a++) aimedBullet(e.x + a * 1.5, e.y - 0.5, e.z + 1, 34, 1, 'red', 0.35, 0, a * 1.4, 0);
        } else if (et === 'heli') {
          for (var b = -1; b <= 1; b++) aimedBullet(e.x + b, e.y - 1, e.z + 1, 38, 1, 'big', 0.36, 0.25, 0, 0);
        } else if (et === 'drone') aimedBullet(e.x, e.y, e.z + 1, 36, 1, 'red', 0.28, 0, 0, 0);
        else if (et === 'tank') aimedBullet(e.x, e.y + 1, e.z, 44, 1, 'big', 0.45, 0, 0, 0);
        else if (et === 'aa') {
          for (var c = -2; c <= 2; c++) aimedBullet(e.x, e.y + 1.4, e.z, 35, 1, 'red', 0.3, 0, c * 1.5, 0);
        } else if (et === 'truck' || et === 'boat') aimedBullet(e.x, e.y + 1.5, e.z, 32, 1, 'big', 0.42, 0.6, 0, 0);
        else if (et === 'turret') {
          for (var d = 0; d < 3; d++) aimedBullet(e.x, e.y + 1.4, e.z, 46, 1, 'red', 0.26, 0, d * 0.7, 0);
        } else if (et === 'train') {
          for (var f = -1; f <= 1; f++) aimedBullet(e.x, e.y + 2, e.z + f * 4, 36, 1, 'red', 0.3, 0, f * 1.1, 0);
        }
      }
      if (e.type === 'radar' && e.fireTimer <= -2 && e.z > -80 && e.z < 15) {
        e.fireTimer = 3.5;
        spawnEnemy('drone', e.x - 2, 9, e.z - 5);
        spawnEnemy('drone', e.x + 2, 11, e.z - 5);
      }

      if (e.z > 30) {
        entityGroup.remove(e.mesh);
        enemies.splice(i, 1);
        continue;
      }
      if (invuln <= 0 && e.z > player.position.z - 5 && e.z < player.position.z + 4 &&
        dist2(e.x, e.y, e.z, player.position.x, player.position.y, player.position.z) < (e.radius + 1) * (e.radius + 1)) {
        if (e.type !== 'train') {
          killEnemy(e);
          damagePlayer();
        } else damagePlayer();
      }
    }
  }

  function updateBoss(dt, worldSpeed) {
    if (!boss) return;
    boss.t += dt;
    updateHitFlash(boss, dt);

    if (!boss.dead) {
      if (boss.z < -52) boss.z += (worldSpeed * 0.8 + 12) * dt;
      else boss.z = -52 + Math.sin(boss.t * 0.5) * 5;
      boss.x = Math.sin(boss.t * (boss.id === 'heli' ? 0.9 : 0.42)) * (boss.id === 'omega' ? 11 : 8);
      boss.y += Math.sin(boss.t * 1.1) * dt * 0.9;

      if (boss.hp < boss.maxHp * 0.4) {
        boss.smokeCd -= dt;
        if (boss.smokeCd <= 0) {
          boss.smokeCd = 0.1;
          addParticle('smoke', boss.x + rnd(-5, 5), boss.y + rnd(0, 3), boss.z, rnd(-2, 2), 3, 4, 2.8, 0.7, 0x2a2a2f, 3.0);
        }
      }
    } else {
      boss.y -= dt * 2.5;
      boss.mesh.rotation.x += dt * 0.12;
    }

    boss.mesh.position.set(boss.x, boss.y, boss.z);
    boss.mesh.rotation.z = Math.sin(boss.t * 0.8) * 0.06;
    var parts = boss.mesh.children;
    for (var k = 0; k < parts.length; k++) {
      if (parts[k].userData.spin) parts[k].rotation.y += dt * 20;
      if (parts[k].userData.spinZ) parts[k].rotation.z += dt * 1.2;
    }
    bossAttack(dt);
    if (!boss.dead && invuln <= 0 && Math.abs(boss.z - player.position.z) < 5 &&
      dist2(boss.x, boss.y, boss.z, player.position.x, player.position.y, player.position.z) < 64) damagePlayer();
  }

  function updatePickups(dt, worldSpeed) {
    for (var i = pickups.length - 1; i >= 0; i--) {
      var p = pickups[i];
      p.t += dt;
      p.z += (worldSpeed * 0.55 + 6) * dt;
      p.mesh.position.set(p.x, p.y + Math.sin(p.t * 3.5) * 0.45, p.z);
      p.mesh.rotation.y += dt * 2.5;
      if (p.ring) p.ring.rotation.z += dt * 3.2;
      if (dist2(p.x, p.y, p.z, player.position.x, player.position.y, player.position.z) < 5.5) {
        applyPickup(p);
        entityGroup.remove(p.mesh); pickups.splice(i, 1);
      } else if (p.z > 30) { entityGroup.remove(p.mesh); pickups.splice(i, 1); }
    }
  }

  function updateFx(dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        fxGroup.remove(p.mesh);
        if (p.kind !== 'debris' && p.mesh.material) p.mesh.material.dispose();
        particles.splice(i, 1);
        continue;
      }
      var t = 1 - p.life / p.max;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.1, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      if (p.kind === 'debris') {
        p.vy -= 18 * dt;
        p.mesh.rotation.x += p.rx * dt;
        p.mesh.rotation.y += p.ry * dt;
        p.mesh.scale.setScalar(Math.max(0.05, p.baseScale * (1 - t * 0.6)));
      } else {
        var sc = Math.max(0.05, p.baseScale + p.growth * t);
        p.mesh.scale.set(sc, sc, 1);
        p.mesh.material.opacity = (p.kind === 'smoke' ? 0.62 : 0.95) * (1 - t);
      }
    }

    for (var j = shockwaves.length - 1; j >= 0; j--) {
      var w = shockwaves[j];
      w.life -= dt;
      var f = 1 - w.life / w.max;
      w.mesh.scale.setScalar(1 + f * w.scale);
      w.mesh.material.opacity = Math.max(0, 0.9 * (1 - f));
      if (w.life <= 0) { fxGroup.remove(w.mesh); w.mesh.material.dispose(); shockwaves.splice(j, 1); }
    }
    for (var k = pending.length - 1; k >= 0; k--) {
      pending[k].t -= dt;
      if (pending[k].t <= 0) { var fn = pending[k].fn; pending.splice(k, 1); fn(); }
    }
  }

  /* ---------------- PUBLIC API ---------------- */
  var Game = {
    init: function (canvas, cbs) {
      callbacks = cbs || {};
      renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      scene = new T.Scene();
      camera = new T.PerspectiveCamera(66, 1, 0.1, 800);
      camera.position.set(0, 7, 13);

      hemi = new T.HemisphereLight(0x9fd0ff, 0x4a6040, 0.85);
      scene.add(hemi);
      dir = new T.DirectionalLight(0xfff3dc, 1.05);
      dir.position.set(60, 90, -120);
      scene.add(dir);
      scene.add(new T.AmbientLight(0xffffff, 0.25));

      entityGroup = new T.Group(); scene.add(entityGroup);
      bulletGroup = new T.Group(); scene.add(bulletGroup);
      fxGroup = new T.Group(); scene.add(fxGroup);

      initWorld();

      var pBuild = V.buildPlayer();
      player = pBuild.group;
      playerBurners = pBuild.burners;
      player.position.set(0, 8, 2);
      entityGroup.add(player);

      // Muzzle flash sprite attached to player nose
      muzzleSprite = V.makeGlowSprite(0xffe070, 2.4);
      muzzleSprite.position.set(0, -0.05, -2.5);
      muzzleSprite.visible = false;
      player.add(muzzleSprite);

      // Ground contact shadow
      playerShadow = new T.Mesh(V.GEOS.plane, new T.MeshBasicMaterial({
        map: V.getShadowTexture(), transparent: true, opacity: 0.5, depthWrite: false
      }));
      playerShadow.rotation.x = -Math.PI / 2;
      scene.add(playerShadow);

      // Wingtip contrails
      contrailL = V.createContrail(18, 0xd8f3ff);
      contrailR = V.createContrail(18, 0xd8f3ff);
      scene.add(contrailL.mesh);
      scene.add(contrailR.mesh);

      // 3D aiming reticle & target lock bracket
      reticleSprite = new T.Sprite(new T.SpriteMaterial({
        map: V.getReticleTexture(), transparent: true, opacity: 0.55,
        blending: T.AdditiveBlending, depthWrite: false, depthTest: false
      }));
      reticleSprite.scale.set(4.5, 4.5, 1);
      scene.add(reticleSprite);

      lockSprite = new T.Sprite(new T.SpriteMaterial({
        map: V.getLockTexture(), transparent: true, opacity: 0.9,
        blending: T.AdditiveBlending, depthWrite: false, depthTest: false
      }));
      lockSprite.visible = false;
      scene.add(lockSprite);

      setTheme(0);
      this.resize(window.innerWidth, window.innerHeight);
      idle = true;
      return true;
    },

    setQuality: function (q) {
      quality = q;
      S.setLowQuality(q === 'low');
      if (curTheme !== null) {
        curTheme = null;
        setTheme(curThemeIdx);
      }
      this.resize(window.innerWidth, window.innerHeight);
    },

    resize: function (w, h) {
      if (!renderer) return;
      var pr = quality === 'low' ? 1 : (quality === 'high' ? Math.min(window.devicePixelRatio || 1, 2) : Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setPixelRatio(pr);
      renderer.setSize(Math.max(1, w), Math.max(1, h), false);
      camera.aspect = Math.max(1, w) / Math.max(1, h);
      camera.updateProjectionMatrix();
    },

    idleMode: function (on) {
      idle = !!on;
      if (idle) {
        resetEntities();
        setTheme(0);
        playerX = 0; playerY = 8; player.position.set(0, 8, 2);
        invuln = 0;
        if (contrailL) contrailL.reset(0, 8, 3);
        if (contrailR) contrailR.reset(0, 8, 3);
        S.setEngine(0);
        S.setMusicMode('menu');
      }
    },

    start: function (stageIdx) {
      resetEntities();
      state.stage = clamp(stageIdx, 0, DATA.STAGES.length - 1);
      state.stageLoop = Math.floor(state.stage / 6);
      setTheme(state.stage);
      stats = {
        score: 0, kills: 0, stage: state.stage + 1, wave: 0,
        lives: 3, bombs: 2, weapon: 1,
        spreadTime: 0, rapidTime: 0,
        bossName: DATA.bossName(DATA.STAGES[state.stage].boss),
        bossHp: 0, bossMax: 0, time: 0, phase: 'intro'
      };
      playerX = 0; playerY = 8; player.position.set(0, 8, 2);
      if (contrailL) contrailL.reset(-4.35, 8, 3);
      if (contrailR) contrailR.reset(4.35, 8, 3);
      invuln = 0; fireCd = 0; rapidTime = 0; spreadTime = 0; bombCd = 0; muzzleLife = 0;
      spawnQueue.length = 0; pending.length = 0;
      state.phase = 'intro';
      state.phaseTimer = 1.8;
      state.waveIdx = 0;
      idle = false;
      S.setMusicMode('stage', state.stage);
    },

    update: function (dt, input) {
      if (!renderer) return;
      dt = Math.min(0.05, dt);
      var stage = DATA.STAGES[state.stage] || DATA.STAGES[0];
      var ws = stage.speed;
      if (idle) {
        updateWorld(dt, 16);
        animatePlayer(dt, null);
        updateFx(dt);
        return;
      }

      if (state.phase === 'over' || state.phase === 'clear') {
        updateWorld(dt, ws);
        animatePlayer(dt, { x: 0, y: 0, fire: false });
        updateFx(dt);
        stats.phase = state.phase;
        return;
      }

      stats.time += dt;
      invuln = Math.max(0, invuln - dt);
      fireCd -= dt; bombCd -= dt;
      rapidTime = Math.max(0, rapidTime - dt);
      spreadTime = Math.max(0, spreadTime - dt);
      stats.spreadTime = spreadTime;
      stats.rapidTime = rapidTime;

      var moveMag = input ? Math.min(1, Math.hypot(input.x, input.y)) : 0;
      S.setEngine(state.phase === 'over' || state.phase === 'clear' ? 0 : 0.35 + moveMag * 0.65);

      updateWorld(dt, ws);
      animatePlayer(dt, input);

      if (input.fire && fireCd <= 0) { fireCd = rapidTime > 0 ? 0.075 : 0.125; playerFire(); }
      if (input.bomb && bombCd <= 0) useBomb();

      if (state.phase === 'intro') {
        state.phaseTimer -= dt;
        if (state.phaseTimer <= 0) beginWave(0);
      } else if (state.phase === 'wave') {
        state.phaseTimer -= dt;
        for (var i = spawnQueue.length - 1; i >= 0; i--) {
          spawnQueue[i].t -= dt;
          if (spawnQueue[i].t <= 0) {
            var s = spawnQueue[i];
            spawnEnemy(s.type, s.x, s.y, s.z);
            spawnQueue.splice(i, 1);
          }
        }
        if (spawnQueue.length === 0 && enemies.length === 0 && state.phaseTimer <= -1.2) {
          state.waveIdx++;
          if (state.waveIdx < stage.waves.length) beginWave(state.waveIdx);
          else {
            state.phase = 'warning';
            state.phaseTimer = 2.2;
            S.sfx('warn');
            if (callbacks.onBossWarning) callbacks.onBossWarning(stats);
          }
        }
      } else if (state.phase === 'warning') {
        state.phaseTimer -= dt;
        if (state.phaseTimer <= 0) spawnBoss(stage.boss);
      }

      updateBullets(dt, ws);
      updateEnemies(dt, ws);
      updateBoss(dt, ws);
      updatePickups(dt, ws);
      updateFx(dt);
      stats.bossHp = boss ? Math.max(0, boss.hp) : (stats.bossHp && state.phase !== 'clear' ? stats.bossHp : 0);
      stats.phase = state.phase;
    },

    render: function () { if (renderer) renderer.render(scene, camera); },
    hud: function () { return stats; },
    flash: function () { return flash; },
    phase: function () { return state.phase; },
    useBomb: useBomb,
    isIdle: function () { return idle; }
  };
  window.Game = Game;
})();
