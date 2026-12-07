/* SKY STRIKE - Procedural Textures, Sky Shader, Models & Visual Assets */
(function () {
  'use strict';

  var T = window.THREE;
  var DATA = window.DATA;

  var texCache = {};
  var matCache = {};
  var customGeos = {};

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------------- SHARED GEOMETRIES ---------------- */
  function makeWingShape(span, rootChord, tipChord, sweep) {
    var s = new T.Shape();
    s.moveTo(0, rootChord * 0.5);
    s.lineTo(span, rootChord * 0.5 - sweep);
    s.lineTo(span, rootChord * 0.5 - sweep - tipChord);
    s.lineTo(0, -rootChord * 0.5);
    s.lineTo(-span, rootChord * 0.5 - sweep - tipChord);
    s.lineTo(-span, rootChord * 0.5 - sweep);
    s.closePath();
    return s;
  }

  function makeExtrudedWing(span, rootChord, tipChord, sweep, thickness) {
    var shape = makeWingShape(span, rootChord, tipChord, sweep);
    var geo = new T.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, -thickness * 0.5, 0);
    geo.computeVertexNormals();
    return geo;
  }

  function makeFinShape(height, baseChord, tipChord, sweep) {
    var s = new T.Shape();
    s.moveTo(0, 0);
    s.lineTo(-baseChord, 0);
    s.lineTo(-baseChord + sweep + tipChord, height);
    s.lineTo(-baseChord + sweep, height);
    s.closePath();
    return s;
  }

  function makeExtrudedFin(height, baseChord, tipChord, sweep, thickness) {
    var shape = makeFinShape(height, baseChord, tipChord, sweep);
    var geo = new T.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
    geo.rotateY(-Math.PI / 2);
    geo.translate(thickness * 0.5, 0, baseChord * 0.5);
    geo.computeVertexNormals();
    return geo;
  }

  var GEOS = {
    box: new T.BoxGeometry(1, 1, 1),
    sphere: new T.SphereGeometry(0.5, 12, 10),
    sphereLow: new T.SphereGeometry(0.5, 8, 6),
    cyl: new T.CylinderGeometry(0.5, 0.5, 1, 12),
    cone: new T.ConeGeometry(0.5, 1, 12),
    octa: new T.OctahedronGeometry(0.5, 0),
    ring: new T.TorusGeometry(1, 0.055, 8, 36),
    ringThin: new T.TorusGeometry(1, 0.025, 6, 32),
    plane: new T.PlaneGeometry(1, 1),
    playerWing: makeExtrudedWing(4.4, 2.2, 0.75, 1.55, 0.12),
    playerCanard: makeExtrudedWing(1.55, 0.85, 0.25, 0.55, 0.08),
    playerTail: makeExtrudedWing(1.85, 0.95, 0.35, 0.65, 0.09),
    playerFin: makeExtrudedFin(1.15, 1.25, 0.42, 0.65, 0.08),
    fighterWing: makeExtrudedWing(2.35, 1.5, 0.4, 1.05, 0.09),
    bomberWing: makeExtrudedWing(3.9, 1.9, 0.85, 0.9, 0.16),
    bossWing: makeExtrudedWing(12.5, 4.8, 2.1, 2.8, 0.45)
  };
  customGeos = GEOS;

  /* ---------------- PROCEDURAL CANVAS TEXTURES ---------------- */
  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function getGlowTexture() {
    if (texCache.glow) return texCache.glow;
    var c = makeCanvas(128, 128);
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0.0, 'rgba(255,255,255,1)');
    g.addColorStop(0.18, 'rgba(255,255,255,0.85)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.28)');
    g.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    var t = new T.CanvasTexture(c);
    texCache.glow = t;
    return t;
  }

  function getSmokeTexture() {
    if (texCache.smoke) return texCache.smoke;
    var c = makeCanvas(128, 128);
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);
    var puffs = [
      [64, 64, 52, 0.55], [48, 56, 36, 0.45], [82, 58, 34, 0.45],
      [58, 80, 34, 0.4], [74, 46, 30, 0.4]
    ];
    for (var i = 0; i < puffs.length; i++) {
      var p = puffs[i];
      var g = ctx.createRadialGradient(p[0], p[1], 2, p[0], p[1], p[2]);
      g.addColorStop(0, 'rgba(255,255,255,' + p[3] + ')');
      g.addColorStop(0.55, 'rgba(240,248,255,' + (p[3] * 0.45) + ')');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p[0], p[1], p[2], 0, Math.PI * 2); ctx.fill();
    }
    var t = new T.CanvasTexture(c);
    texCache.smoke = t;
    return t;
  }

  function getShadowTexture() {
    if (texCache.shadow) return texCache.shadow;
    var c = makeCanvas(128, 128);
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(0,0,0,0.65)');
    g.addColorStop(0.5, 'rgba(0,0,0,0.3)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    var t = new T.CanvasTexture(c);
    texCache.shadow = t;
    return t;
  }

  function getReticleTexture() {
    if (texCache.reticle) return texCache.reticle;
    var c = makeCanvas(128, 128);
    var ctx = c.getContext('2d');
    ctx.strokeStyle = 'rgba(110, 235, 255, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(64, 64, 44, 0.25, Math.PI - 0.25); ctx.stroke();
    ctx.beginPath(); ctx.arc(64, 64, 44, Math.PI + 0.25, Math.PI * 2 - 0.25); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 210, 100, 0.9)';
    ctx.beginPath();
    ctx.moveTo(64, 44); ctx.lineTo(64, 54);
    ctx.moveTo(64, 74); ctx.lineTo(64, 84);
    ctx.moveTo(44, 64); ctx.lineTo(54, 64);
    ctx.moveTo(74, 64); ctx.lineTo(84, 64);
    ctx.stroke();
    ctx.fillStyle = 'rgba(120, 245, 255, 0.95)';
    ctx.beginPath(); ctx.arc(64, 64, 3, 0, Math.PI * 2); ctx.fill();
    var t = new T.CanvasTexture(c);
    texCache.reticle = t;
    return t;
  }

  function getLockTexture() {
    if (texCache.lock) return texCache.lock;
    var c = makeCanvas(128, 128);
    var ctx = c.getContext('2d');
    ctx.strokeStyle = '#ffaa3c';
    ctx.lineWidth = 5;
    var pad = 20, len = 26;
    // 4 corner brackets
    var corners = [[pad, pad, 1, 1], [128 - pad, pad, -1, 1], [pad, 128 - pad, 1, -1], [128 - pad, 128 - pad, -1, -1]];
    for (var i = 0; i < 4; i++) {
      var cn = corners[i];
      ctx.beginPath();
      ctx.moveTo(cn[0] + cn[2] * len, cn[1]);
      ctx.lineTo(cn[0], cn[1]);
      ctx.lineTo(cn[0], cn[1] + cn[3] * len);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 110, 60, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(64, 64, 18, 0, Math.PI * 2); ctx.stroke();
    var t = new T.CanvasTexture(c);
    texCache.lock = t;
    return t;
  }

  function hexStr(n) {
    return '#' + ('000000' + n.toString(16)).slice(-6);
  }

  function getGroundTexture(theme, baseHex) {
    var key = 'ground_' + theme;
    if (texCache[key]) return texCache[key];

    var c = makeCanvas(512, 512);
    var ctx = c.getContext('2d');
    ctx.fillStyle = hexStr(baseHex);
    ctx.fillRect(0, 0, 512, 512);

    // Deterministic pseudo-random for crisp tileable feel
    var seed = theme.charCodeAt(0) * 137 + theme.charCodeAt(1) * 31;
    function prng() {
      seed = (seed * 1664525 + 1013904223) & 0x7fffffff;
      return seed / 0x7fffffff;
    }

    if (theme === 'plains' || theme === 'jungle') {
      var patchCols = theme === 'jungle' ? ['#2e6138', '#3c7a45', '#4b8a50', '#244f2c'] : ['#5e934a', '#7ab05d', '#689d50', '#84b968'];
      for (var i = 0; i < 70; i++) {
        ctx.fillStyle = patchCols[i % patchCols.length];
        ctx.globalAlpha = 0.25 + prng() * 0.3;
        var w = 40 + prng() * 110, h = 40 + prng() * 110;
        ctx.fillRect(prng() * 512, prng() * 512, w, h);
      }
      ctx.globalAlpha = 0.28;
      ctx.strokeStyle = theme === 'jungle' ? '#2c788a' : '#4f8db8';
      ctx.lineWidth = theme === 'jungle' ? 14 : 10;
      ctx.beginPath();
      ctx.moveTo(220, 0);
      ctx.bezierCurveTo(280, 170, 160, 340, 220, 512);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (theme === 'desert' || theme === 'canyon') {
      var duneCols = theme === 'canyon' ? ['#914f31', '#bc724c', '#7c4028'] : ['#dcb674', '#c59753', '#ecc888'];
      for (var d = 0; d < 28; d++) {
        ctx.strokeStyle = duneCols[d % duneCols.length];
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 8 + prng() * 14;
        var yy = d * 19;
        ctx.beginPath();
        ctx.moveTo(0, yy);
        ctx.bezierCurveTo(170, yy + 14, 340, yy - 14, 512, yy);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (theme === 'coast' || theme === 'ice') {
      var g = ctx.createLinearGradient(0, 0, 512, 0);
      if (theme === 'ice') {
        g.addColorStop(0, '#5a99b5'); g.addColorStop(0.5, '#92cade'); g.addColorStop(1, '#5a99b5');
      } else {
        g.addColorStop(0, '#24668c'); g.addColorStop(0.5, '#3b95b3'); g.addColorStop(1, '#24668c');
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);
      for (var wv = 0; wv < 90; wv++) {
        ctx.strokeStyle = theme === 'ice' ? '#dff6fc' : '#9ee5f5';
        ctx.globalAlpha = 0.18 + prng() * 0.22;
        ctx.lineWidth = theme === 'ice' ? 4 : 2.5;
        var wx = prng() * 480, wy = prng() * 512;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + 24 + prng() * 40, wy + (theme === 'ice' ? (prng() - 0.5) * 18 : 0));
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (theme === 'city') {
      ctx.fillStyle = '#1b2234';
      ctx.fillRect(0, 0, 512, 512);
      // City grid streets
      ctx.strokeStyle = '#2d3b59';
      ctx.lineWidth = 10;
      for (var gx = 0; gx <= 512; gx += 64) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, 512); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, gx); ctx.lineTo(512, gx); ctx.stroke();
      }
      // Glowing neon avenues
      ctx.strokeStyle = 'rgba(70, 215, 255, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(192, 0); ctx.lineTo(192, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(320, 0); ctx.lineTo(320, 512); ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 110, 190, 0.45)';
      ctx.beginPath(); ctx.moveTo(0, 256); ctx.lineTo(512, 256); ctx.stroke();
      // Streetlights
      for (var sl = 0; sl < 90; sl++) {
        ctx.fillStyle = sl % 3 === 0 ? '#5be6ff' : (sl % 3 === 1 ? '#ffca58' : '#ff6eb4');
        ctx.fillRect(Math.floor(prng() * 8) * 64 + 6, prng() * 504, 3, 3);
      }
    } else if (theme === 'snow') {
      for (var sn = 0; sn < 60; sn++) {
        ctx.fillStyle = sn % 2 ? '#e8f3f8' : '#bdd6e4';
        ctx.globalAlpha = 0.4;
        ctx.beginPath();
        ctx.ellipse(prng() * 512, prng() * 512, 30 + prng() * 70, 12 + prng() * 30, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (theme === 'volcano') {
      ctx.fillStyle = '#2c2020';
      ctx.fillRect(0, 0, 512, 512);
      // Glowing magma fissures
      for (var lv = 0; lv < 22; lv++) {
        ctx.strokeStyle = lv % 3 === 0 ? '#ffaa33' : '#e04218';
        ctx.lineWidth = lv % 3 === 0 ? 2 : 5;
        ctx.globalAlpha = 0.65;
        var lx = prng() * 512, ly = 0;
        ctx.beginPath(); ctx.moveTo(lx, ly);
        for (var seg = 1; seg <= 6; seg++) {
          lx += (prng() - 0.5) * 70;
          ctx.lineTo(lx, seg * 86);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (theme === 'base') {
      ctx.fillStyle = '#535e66';
      ctx.fillRect(0, 0, 512, 512);
      // Concrete slabs
      ctx.strokeStyle = '#3f484f';
      ctx.lineWidth = 2;
      for (var bx = 0; bx <= 512; bx += 64) {
        ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx, 512); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, bx); ctx.lineTo(512, bx); ctx.stroke();
      }
      // Central runway strip
      ctx.fillStyle = '#384047';
      ctx.fillRect(200, 0, 112, 512);
      ctx.fillStyle = '#d4b44a';
      ctx.fillRect(204, 0, 4, 512);
      ctx.fillRect(304, 0, 4, 512);
      ctx.fillStyle = '#e8eef2';
      for (var dash = 12; dash < 512; dash += 48) {
        ctx.fillRect(253, dash, 6, 26);
      }
    } else if (theme === 'ruins' || theme === 'final') {
      var bgc = theme === 'final' ? '#422929' : '#43434a';
      ctx.fillStyle = bgc;
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = theme === 'final' ? '#7a2b2b' : '#2c2c32';
      ctx.lineWidth = 3;
      for (var rx = 0; rx < 45; rx++) {
        ctx.beginPath();
        var sx = prng() * 512, sy = prng() * 512;
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + (prng() - 0.5) * 110, sy + (prng() - 0.5) * 110);
        ctx.stroke();
      }
      if (theme === 'final') {
        ctx.strokeStyle = 'rgba(255, 90, 50, 0.55)';
        ctx.lineWidth = 2;
        ctx.strokeRect(170, 0, 172, 512);
      }
    }

    // Subtle universal surface grain
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (var gr = 0; gr < 400; gr++) {
      ctx.fillRect(prng() * 512, prng() * 512, 2, 2);
    }

    var tex = new T.CanvasTexture(c);
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(3, 2);
    texCache[key] = tex;
    return tex;
  }

  /* ---------------- MATERIALS ---------------- */
  function mat(color, emissive, opts) {
    opts = opts || {};
    var key = color + '_' + (emissive || 0) + '_' + (opts.transparent ? 1 : 0) + '_' + (opts.shininess || 0) + '_' + (opts.flat ? 1 : 0);
    if (!matCache[key]) {
      var cfg = {
        color: color,
        emissive: emissive || 0x000000,
        shininess: opts.shininess !== undefined ? opts.shininess : 38,
        specular: opts.specular !== undefined ? opts.specular : 0x334455
      };
      if (opts.transparent) {
        cfg.transparent = true;
        cfg.opacity = opts.opacity || 0.7;
        cfg.depthWrite = false;
      }
      if (opts.side) cfg.side = opts.side;
      matCache[key] = opts.flat ? new T.MeshLambertMaterial(cfg) : new T.MeshPhongMaterial(cfg);
    }
    return matCache[key];
  }

  function mesh(kind, material, sx, sy, sz, x, y, z) {
    var m = new T.Mesh(GEOS[kind], material);
    m.scale.set(sx, sy, sz);
    m.position.set(x || 0, y || 0, z || 0);
    return m;
  }

  var M = {
    white: mat(0xf2f6fa, 0x000000, { shininess: 65, specular: 0x667788 }),
    light: mat(0xd2dde6, 0x000000, { shininess: 50 }),
    gray: mat(0x8e9ba6, 0x000000, { shininess: 40 }),
    dark: mat(0x343d47, 0x000000, { shininess: 45 }),
    black: mat(0x1f252c, 0x000000, { shininess: 25 }),
    red: mat(0xd6453a, 0x1a0404, { shininess: 55 }),
    deepRed: mat(0x8c2525, 0x100202, { shininess: 35 }),
    blue: mat(0x3a70ba, 0x061028, { shininess: 60 }),
    cyan: mat(0x4fd2e8, 0x0c4252, { shininess: 75 }),
    green: mat(0x4ea353, 0x08260c, { shininess: 40 }),
    olive: mat(0x637242, 0x000000, { shininess: 20 }),
    sand: mat(0xcba96e, 0x000000, { shininess: 10 }),
    water: mat(0x3482a8, 0x061e2e, { shininess: 90, specular: 0x99ddff }),
    gold: mat(0xf5c442, 0x442a00, { shininess: 80 }),
    orange: mat(0xe87b35, 0x331200, { shininess: 60 }),
    purple: mat(0x7c5499, 0x180924, { shininess: 55 }),
    cockpit: mat(0x1e5c94, 0x0b2540, { shininess: 120, specular: 0xbbeeff }),
    pBullet: new T.MeshBasicMaterial({ color: 0xfff4a8 }),
    eBullet: new T.MeshBasicMaterial({ color: 0xffd2cc }),
    bigBullet: new T.MeshBasicMaterial({ color: 0xffe09e }),
    lava: new T.MeshPhongMaterial({ color: 0xe8501c, emissive: 0xb82400, shininess: 20 }),
    burnerCore: new T.MeshBasicMaterial({ color: 0xe6fbff, transparent: true, opacity: 0.92, blending: T.AdditiveBlending, depthWrite: false }),
    burnerOuter: new T.MeshBasicMaterial({ color: 0x3ab7ff, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false }),
    enemyBurner: new T.MeshBasicMaterial({ color: 0xff8833, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false }),
    rotorDisc: new T.MeshBasicMaterial({ color: 0x9ab0c0, transparent: true, opacity: 0.2, side: T.DoubleSide, depthWrite: false })
  };

  /* ---------------- SKY DOME SHADER ---------------- */
  function createSkyDome() {
    var geo = new T.SphereGeometry(540, 24, 16);
    var uniforms = {
      uTopColor: { value: new T.Color(0x2867a8) },
      uMidColor: { value: new T.Color(0x74b3e0) },
      uHorizonColor: { value: new T.Color(0xbce0f4) },
      uSunDir: { value: new T.Vector3(0.22, 0.2, -0.95).normalize() },
      uSunColor: { value: new T.Color(0xfff1c4) },
      uStarAmount: { value: 0.0 },
      uTime: { value: 0.0 }
    };
    var vert = [
      'varying vec3 vDir;',
      'void main() {',
      '  vDir = normalize(position);',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}'
    ].join('\n');
    var frag = [
      'uniform vec3 uTopColor;',
      'uniform vec3 uMidColor;',
      'uniform vec3 uHorizonColor;',
      'uniform vec3 uSunDir;',
      'uniform vec3 uSunColor;',
      'uniform float uStarAmount;',
      'uniform float uTime;',
      'varying vec3 vDir;',
      'float hash(vec3 p) {',
      '  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));',
      '  p *= 17.0;',
      '  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));',
      '}',
      'void main() {',
      '  vec3 d = normalize(vDir);',
      '  float h = clamp(d.y, 0.0, 1.0);',
      '  vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));',
      '  col = mix(col, uTopColor, smoothstep(0.24, 0.85, h));',
      '  float sunDot = max(dot(d, normalize(uSunDir)), 0.0001);',
      '  col += uSunColor * pow(sunDot, 10.0) * 0.38;',
      '  col += uSunColor * pow(sunDot, 90.0) * 0.55;',
      '  if (uStarAmount > 0.01 && h > 0.05) {',
      '    vec3 cell = floor(d * 180.0);',
      '    float n = hash(cell);',
      '    if (n > 0.992) {',
      '      float tw = 0.65 + 0.35 * sin(uTime * 3.0 + n * 100.0);',
      '      col += vec3(0.85, 0.92, 1.0) * uStarAmount * tw * smoothstep(0.05, 0.3, h);',
      '    }',
      '  }',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n');

    var shaderMat = new T.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: vert,
      fragmentShader: frag,
      side: T.BackSide,
      depthWrite: false
    });
    var skyMesh = new T.Mesh(geo, shaderMat);
    skyMesh.frustumCulled = false;
    return { mesh: skyMesh, uniforms: uniforms };
  }

  /* ---------------- STAGE ATMOSPHERE THEMES ---------------- */
  var THEMES = {
    plains:  { top: 0x266bb8, mid: 0x6cb4e8, horizon: 0xc4e5f7, fog: 0xadd8ee, sun: 0xfff3c8, glow: 0xffd078, stars: 0.0, dir: 0xfff5e0, dirInt: 1.05, amb: 'pollen', sunY: 66 },
    desert:  { top: 0x4b7cb8, mid: 0xc2b08a, horizon: 0xf2d49b, fog: 0xe4c68e, sun: 0xffe4a0, glow: 0xffb347, stars: 0.0, dir: 0xffeacc, dirInt: 1.15, amb: 'dust', sunY: 74 },
    coast:   { top: 0x1d70b8, mid: 0x5ec2e3, horizon: 0xc2eef7, fog: 0xa6e0ed, sun: 0xfff9db, glow: 0x99e8ff, stars: 0.0, dir: 0xffffff, dirInt: 1.1, amb: 'none', sunY: 68 },
    city:    { top: 0x070b1a, mid: 0x141d3c, horizon: 0x2b3263, fog: 0x1f254a, sun: 0xb9d0ff, glow: 0x6e8cff, stars: 0.95, dir: 0x8ea4e8, dirInt: 0.65, amb: 'neon', sunY: 42 },
    snow:    { top: 0x4f7ba3, mid: 0x90bad6, horizon: 0xd6eaf5, fog: 0xc2dde8, sun: 0xffffff, glow: 0xd2efff, stars: 0.0, dir: 0xf0f8ff, dirInt: 0.95, amb: 'snow', sunY: 54 },
    canyon:  { top: 0x483862, mid: 0xb56958, horizon: 0xf0aa70, fog: 0xd89368, sun: 0xffc67d, glow: 0xff7b47, stars: 0.12, dir: 0xffcaa3, dirInt: 1.08, amb: 'dust', sunY: 36 },
    volcano: { top: 0x1a0b0e, mid: 0x471d1c, horizon: 0x8a3420, fog: 0x5a251d, sun: 0xff9352, glow: 0xff451a, stars: 0.35, dir: 0xff9d78, dirInt: 0.8, amb: 'ember', sunY: 32 },
    jungle:  { top: 0x236668, mid: 0x5ca88e, horizon: 0xb9dfc8, fog: 0x9acdb1, sun: 0xfff6cf, glow: 0xb8f09c, stars: 0.0, dir: 0xf5ffe8, dirInt: 0.95, amb: 'pollen', sunY: 64 },
    ice:     { top: 0x2a6991, mid: 0x72bdd6, horizon: 0xd4f2fa, fog: 0xbce3ef, sun: 0xf5fcff, glow: 0x88e6ff, stars: 0.1, dir: 0xeaf9ff, dirInt: 1.05, amb: 'snow', sunY: 46 },
    base:    { top: 0x3b4d63, mid: 0x6f8498, horizon: 0xb1c1cc, fog: 0x9aaab6, sun: 0xffeac2, glow: 0xffb870, stars: 0.0, dir: 0xf4f2eb, dirInt: 1.0, amb: 'none', sunY: 52 },
    ruins:   { top: 0x1e202b, mid: 0x45444d, horizon: 0x786d6a, fog: 0x615a58, sun: 0xffcca3, glow: 0xd98055, stars: 0.4, dir: 0xe6d4c8, dirInt: 0.85, amb: 'dust', sunY: 34 },
    final:   { top: 0x180712, mid: 0x5c1d28, horizon: 0xc2543d, fog: 0x7a3430, sun: 0xff8052, glow: 0xff2b45, stars: 0.75, dir: 0xffa685, dirInt: 0.95, amb: 'ember', sunY: 28 }
  };

  /* ---------------- PLAYER & ENEMY MODELS ---------------- */
  function makeGlowSprite(color, scale) {
    var sm = new T.SpriteMaterial({
      map: getGlowTexture(),
      color: color,
      transparent: true,
      opacity: 0.9,
      blending: T.AdditiveBlending,
      depthWrite: false
    });
    var sp = new T.Sprite(sm);
    sp.scale.set(scale, scale, 1);
    return sp;
  }

  function buildPlayer() {
    var g = new T.Group();

    // Sleek main fuselage
    var fuse = mesh('cyl', M.white, 0.56, 3.8, 0.48, 0, 0, 0);
    fuse.rotation.x = -Math.PI / 2;
    g.add(fuse);

    var nose = mesh('cone', M.red, 0.56, 1.35, 0.48, 0, 0, -2.55);
    nose.rotation.x = -Math.PI / 2;
    g.add(nose);

    // Nose pitot tip
    var tip = mesh('cone', M.gold, 0.12, 0.45, 0.12, 0, 0, -3.35);
    tip.rotation.x = -Math.PI / 2;
    g.add(tip);

    // Glossy bubble canopy
    var canopy = mesh('sphere', M.cockpit, 0.62, 0.52, 1.55, 0, 0.3, -0.65);
    g.add(canopy);

    // Twin side air intakes
    [-0.48, 0.48].forEach(function (x) {
      g.add(mesh('box', M.light, 0.36, 0.34, 1.75, x, -0.06, -0.35));
      g.add(mesh('box', M.dark, 0.26, 0.24, 0.15, x, -0.06, -1.22));
    });

    // Forward canards
    var canard = new T.Mesh(GEOS.playerCanard, M.red);
    canard.position.set(0, 0.02, -1.45);
    g.add(canard);

    // Swept delta main wing
    var mainWing = new T.Mesh(GEOS.playerWing, M.light);
    mainWing.position.set(0, -0.05, 0.45);
    g.add(mainWing);

    // Wing accent stripes & wingtip weapon pods
    [-2.5, 2.5].forEach(function (x) {
      var st = mesh('box', M.red, 1.4, 0.14, 0.72, x, 0.0, 0.85);
      st.rotation.y = x < 0 ? 0.36 : -0.36;
      g.add(st);
    });
    [-4.35, 4.35].forEach(function (x) {
      var pod = mesh('cyl', M.dark, 0.16, 1.25, 0.16, x, -0.06, 0.95);
      pod.rotation.x = -Math.PI / 2;
      g.add(pod);
      var nav = makeGlowSprite(x < 0 ? 0xff4444 : 0x44ff88, 0.75);
      nav.position.set(x, 0.02, 0.95);
      g.add(nav);
    });

    // Horizontal tailplanes
    var tail = new T.Mesh(GEOS.playerTail, M.light);
    tail.position.set(0, 0.02, 1.85);
    g.add(tail);

    // Twin outward-canted vertical stabilizers
    [-0.62, 0.62].forEach(function (x) {
      var fin = new T.Mesh(GEOS.playerFin, M.red);
      fin.position.set(x, 0.14, 1.55);
      fin.rotation.z = x < 0 ? 0.26 : -0.26;
      g.add(fin);
    });

    // Twin engine nozzles + dynamic afterburners
    var burners = [];
    [-0.55, 0.55].forEach(function (x) {
      var eng = mesh('cyl', M.dark, 0.44, 1.15, 0.44, x, -0.08, 1.55);
      eng.rotation.x = -Math.PI / 2;
      g.add(eng);

      var bGroup = new T.Group();
      bGroup.position.set(x, -0.08, 2.15);

      var outer = mesh('cone', M.burnerOuter, 0.42, 1.8, 0.42, 0, 0, 0.9);
      outer.rotation.x = Math.PI / 2;
      bGroup.add(outer);

      var core = mesh('cone', M.burnerCore, 0.22, 1.15, 0.22, 0, 0, 0.55);
      core.rotation.x = Math.PI / 2;
      bGroup.add(core);

      var glow = makeGlowSprite(0x4fd2ff, 2.2);
      glow.position.set(0, 0, 0.2);
      bGroup.add(glow);

      g.add(bGroup);
      burners.push(bGroup);
    });

    return { group: g, burners: burners };
  }

  function rotor(g, x, y, z, len, color) {
    var r = new T.Group();
    r.add(mesh('box', color, len, 0.07, 0.2, 0, 0, 0));
    r.add(mesh('box', color, 0.2, 0.07, len, 0, 0, 0));
    var disc = new T.Mesh(GEOS.cyl, M.rotorDisc);
    disc.scale.set(len, 0.02, len);
    r.add(disc);
    r.position.set(x, y, z);
    r.userData.spin = true;
    g.add(r);
    return r;
  }

  function buildEnemyModel(type) {
    var g = new T.Group();
    var c = DATA.ENEMY[type].color;
    // Per-instance primary hull material so hit-flash only illuminates the struck enemy
    var m = new T.MeshPhongMaterial({ color: c, shininess: 48, specular: 0x334455 });
    var dk = mat(Math.max(0, c - 0x222222));
    g.userData.hullMat = m;
    g.userData.baseColor = c;

    switch (type) {
      case 'fighter': {
        var fNose = mesh('cone', m, 0.72, 2.6, 0.6, 0, 0, -0.7);
        fNose.rotation.x = -Math.PI / 2; g.add(fNose);
        var fWing = new T.Mesh(GEOS.fighterWing, dk);
        fWing.position.set(0, 0, 0.3); g.add(fWing);
        g.add(mesh('sphere', M.cockpit, 0.5, 0.42, 1.0, 0, 0.2, -0.4));
        var fFin = mesh('box', M.red, 0.1, 0.75, 0.7, 0, 0.4, 0.65); g.add(fFin);
        var fGlow = makeGlowSprite(0xff7733, 1.4); fGlow.position.set(0, 0, 0.85); g.add(fGlow);
        break;
      }
      case 'bomber': {
        var bBody = mesh('cyl', m, 1.05, 4.8, 0.95, 0, 0, 0);
        bBody.rotation.x = -Math.PI / 2; g.add(bBody);
        var bCap = mesh('cone', m, 1.05, 1.2, 0.95, 0, 0, -2.9);
        bCap.rotation.x = -Math.PI / 2; g.add(bCap);
        var bWing = new T.Mesh(GEOS.bomberWing, dk);
        bWing.position.set(0, 0.05, 0.2); g.add(bWing);
        g.add(mesh('sphere', M.cockpit, 0.9, 0.6, 1.2, 0, 0.45, -1.6));
        g.add(mesh('box', M.orange, 0.7, 0.7, 0.7, 0, 0.45, 0.6));
        [-2.0, 2.0].forEach(function (x) {
          var e = mesh('cyl', M.dark, 0.48, 1.6, 0.48, x, -0.1, 0.3); e.rotation.x = -Math.PI / 2; g.add(e);
          var eg = makeGlowSprite(0xff6622, 1.5); eg.position.set(x, -0.1, 1.2); g.add(eg);
        });
        break;
      }
      case 'heli': {
        g.add(mesh('box', m, 1.65, 1.35, 3.4, 0, 0, 0));
        g.add(mesh('sphere', M.cockpit, 1.5, 0.95, 1.5, 0, 0.15, -1.45));
        g.add(mesh('box', dk, 0.34, 0.36, 3.2, 0, 0.55, 2.15));
        g.add(mesh('box', dk, 3.4, 0.14, 0.75, 0, -0.15, -0.1));
        rotor(g, 0, 1.15, -0.2, 7.6, M.dark);
        var tRot = rotor(g, 0.25, 0.65, 3.4, 1.8, M.dark);
        tRot.rotation.z = Math.PI / 2;
        break;
      }
      case 'drone': {
        g.add(mesh('octa', m, 1.35, 0.85, 1.7, 0, 0, 0));
        g.add(mesh('box', dk, 3.3, 0.1, 0.36, 0, 0.1, 0));
        g.add(mesh('box', dk, 0.36, 0.1, 3.3, 0, 0.1, 0));
        var eye = makeGlowSprite(0xff3322, 1.5); eye.position.set(0, 0.05, -0.85); g.add(eye);
        break;
      }
      case 'tank': {
        g.add(mesh('box', m, 2.5, 0.95, 3.8, 0, 0.48, 0));
        g.add(mesh('box', dk, 1.75, 0.82, 2.0, 0, 1.18, -0.15));
        var barrel = mesh('cyl', M.dark, 0.24, 2.8, 0.24, 0, 1.25, -2.1); barrel.rotation.x = -Math.PI / 2; g.add(barrel);
        [-1.25, 1.25].forEach(function (x) {
          g.add(mesh('box', M.black, 0.52, 0.82, 3.9, x, 0.42, 0));
        });
        break;
      }
      case 'aa': {
        g.add(mesh('box', m, 2.4, 0.72, 2.4, 0, 0.36, 0));
        g.add(mesh('cyl', dk, 1.15, 0.82, 1.15, 0, 1.0, 0));
        [-0.36, 0.36].forEach(function (x) {
          var b = mesh('cyl', M.dark, 0.18, 2.3, 0.18, x, 1.55, -0.65); b.rotation.x = -Math.PI / 2.6; g.add(b);
        });
        break;
      }
      case 'truck': {
        g.add(mesh('box', m, 2.0, 0.95, 4.2, 0, 0.7, 0));
        g.add(mesh('box', M.cockpit, 1.8, 0.88, 1.2, 0, 1.35, -1.4));
        var launch = mesh('box', dk, 1.85, 0.82, 2.0, 0, 1.65, 0.7); launch.rotation.x = -0.45; g.add(launch);
        [-0.45, 0, 0.45].forEach(function (x) {
          var tube = mesh('cyl', M.red, 0.17, 2.1, 0.17, x, 2.12, 0.4); tube.rotation.x = -0.45; g.add(tube);
        });
        break;
      }
      case 'apc': {
        g.add(mesh('box', m, 2.3, 1.15, 3.6, 0, 0.75, 0));
        g.add(mesh('box', dk, 1.9, 0.58, 1.8, 0, 1.55, 0));
        for (var i = -1; i <= 1; i++) {
          for (var s = -1; s <= 1; s += 2) {
            var w = mesh('cyl', M.black, 0.44, 0.32, 0.44, s * 1.18, 0.4, i * 1.2); w.rotation.z = Math.PI / 2; g.add(w);
          }
        }
        break;
      }
      case 'boat': {
        g.add(mesh('box', m, 2.4, 0.9, 6.5, 0, 0.45, 0));
        var bow = mesh('cone', dk, 2.4, 2.0, 1.6, 0, 0.45, -3.5);
        bow.rotation.x = -Math.PI / 2; g.add(bow);
        g.add(mesh('box', M.white, 1.6, 1.5, 2.1, 0, 1.4, 0.4));
        g.add(mesh('box', M.dark, 0.12, 2.1, 0.12, 0, 2.7, 0.8));
        var wake = mesh('plane', mat(0xb8ecff, 0x226688, { transparent: true, opacity: 0.45 }), 3.2, 8.2, 1, 0, 0.08, 1.5);
        wake.rotation.x = -Math.PI / 2; g.add(wake);
        break;
      }
      case 'turret': {
        g.add(mesh('cyl', M.gray, 2.1, 0.7, 2.1, 0, 0.35, 0));
        g.add(mesh('box', m, 1.65, 1.15, 1.65, 0, 1.1, 0));
        [-0.4, 0.4].forEach(function (x) {
          var b = mesh('cyl', M.dark, 0.22, 2.7, 0.22, x, 1.5, -1.05); b.rotation.x = -Math.PI / 2; g.add(b);
        });
        var tEye = makeGlowSprite(0xff5533, 1.2); tEye.position.set(0, 1.75, -0.4); g.add(tEye);
        break;
      }
      case 'radar': {
        g.add(mesh('box', m, 2.2, 1.1, 4.0, 0, 0.75, 0));
        g.add(mesh('box', M.cockpit, 1.9, 0.9, 1.2, 0, 1.4, -1.4));
        g.add(mesh('cyl', M.gray, 0.16, 2.0, 0.16, 0, 2.3, 0.6));
        var dish = new T.Group();
        dish.position.set(0, 3.3, 0.6);
        dish.userData.spin = true;
        var dMesh = mesh('sphere', M.white, 2.7, 0.28, 2.7, 0, 0, 0);
        dMesh.rotation.x = -0.5;
        dish.add(dMesh);
        dish.add(makeGlowSprite(0x55e6ff, 1.2));
        g.add(dish);
        break;
      }
      case 'train': {
        g.add(mesh('box', dk, 2.7, 2.1, 6.2, 0, 1.15, -4.5));
        g.add(mesh('box', M.dark, 2.2, 1.2, 2.2, 0, 2.55, -5.0));
        var lamp = makeGlowSprite(0xffdd77, 2.4); lamp.position.set(0, 1.8, -7.7); g.add(lamp);
        for (var k = 0; k < 3; k++) {
          var z = k * 5.0;
          g.add(mesh('box', m, 2.55, 2.0, 4.6, 0, 1.1, z));
          g.add(mesh('box', M.white, 2.2, 0.14, 4.2, 0, 2.2, z));
          g.add(mesh('box', M.dark, 0.9, 0.7, 0.9, 0, 2.5, z));
        }
        break;
      }
      case 'balloon': {
        g.add(mesh('sphere', m, 3.1, 3.5, 3.1, 0, 0, 0));
        var bRing = mesh('ringThin', M.gold, 1.55, 1.55, 1.55, 0, 0.2, 0);
        bRing.rotation.x = Math.PI / 2; g.add(bRing);
        g.add(mesh('box', M.sand, 1.0, 0.8, 1.0, 0, -2.4, 0));
        g.add(mesh('box', dk, 0.06, 1.4, 0.06, -0.5, -1.5, 0));
        g.add(mesh('box', dk, 0.06, 1.4, 0.06, 0.5, -1.5, 0));
        break;
      }
    }
    return g;
  }

  function buildBossModel(id) {
    var g = new T.Group();
    var c = DATA.BOSS[id].color;
    var m = new T.MeshPhongMaterial({ color: c, shininess: 55, specular: 0x445566 });
    var dk = mat(Math.max(0, c - 0x1a1a1a));
    g.userData.hullMat = m;
    g.userData.baseColor = c;

    if (id === 'heavy') {
      var hb = mesh('cyl', m, 2.1, 13.5, 2.0, 0, 0, 0);
      hb.rotation.x = -Math.PI / 2; g.add(hb);
      var hNose = mesh('cone', m, 2.1, 3.0, 2.0, 0, 0, -8.2);
      hNose.rotation.x = -Math.PI / 2; g.add(hNose);
      var hWing = new T.Mesh(GEOS.bossWing, dk);
      hWing.position.set(0, 0, 0.5); g.add(hWing);
      g.add(mesh('box', M.cockpit, 3.2, 1.5, 3.6, 0, 1.35, -3.5));
      [-7.5, -3.2, 3.2, 7.5].forEach(function (x) {
        var e = mesh('cyl', M.dark, 1.1, 3.4, 1.1, x, -0.4, 1.3); e.rotation.x = -Math.PI / 2; g.add(e);
        g.add(mesh('sphere', M.red, 1.05, 1.05, 1.05, x, 0.8, 0.2));
        var eg = makeGlowSprite(0xff7722, 3.8); eg.position.set(x, -0.4, 3.2); g.add(eg);
      });
      g.add(mesh('sphere', M.gold, 2.1, 2.1, 2.1, 0, 1.1, 3.6));
      var coreG = makeGlowSprite(0xffcc44, 4.2); coreG.position.set(0, 1.1, 3.6); g.add(coreG);
    } else if (id === 'tank') {
      g.add(mesh('box', m, 9.4, 3.2, 14.5, 0, 1.7, 0));
      g.add(mesh('box', dk, 7.2, 3.2, 7.2, 0, 4.3, 0.5));
      // Twin massive forward barrels facing player (+z)
      [-1.1, 1.1].forEach(function (x) {
        var cannon = mesh('cyl', M.dark, 0.72, 9.0, 0.72, x, 4.6, 7.2);
        cannon.rotation.x = Math.PI / 2; g.add(cannon);
      });
      [-4.8, 4.8].forEach(function (x) {
        g.add(mesh('box', M.black, 2.3, 3.2, 14.5, x, 1.4, 0));
        for (var z = -5; z <= 5; z += 2.5) {
          var w = mesh('cyl', M.gray, 1.75, 0.62, 1.75, x, 1.4, z); w.rotation.z = Math.PI / 2; g.add(w);
        }
      });
      g.add(mesh('sphere', M.orange, 1.8, 1.8, 1.8, 0, 6.2, 0.5));
      var tg = makeGlowSprite(0xff6622, 4.0); tg.position.set(0, 6.2, 0.5); g.add(tg);
    } else if (id === 'heli') {
      g.add(mesh('box', m, 4.6, 3.4, 9.2, 0, 0, 0));
      g.add(mesh('sphere', M.cockpit, 3.6, 2.0, 3.6, 0, 0.4, 4.1));
      g.add(mesh('box', dk, 0.85, 0.85, 8.5, 0, 1.6, -5.2));
      rotor(g, 0, 3.2, 0.5, 20, M.dark);
      var tr = rotor(g, 0.5, 2.0, -8.5, 4.4, M.dark);
      tr.rotation.z = Math.PI / 2;
      [-3.3, 3.3].forEach(function (x) {
        g.add(mesh('box', M.olive, 1.8, 1.2, 4.2, x, -1.3, 0.2));
        [-0.5, 0, 0.5].forEach(function (j) {
          var r = mesh('cyl', M.red, 0.22, 2.1, 0.22, x + j * 0.8, -2.2, 0.6); r.rotation.x = Math.PI / 2; g.add(r);
        });
      });
      var hg = makeGlowSprite(0xff3322, 3.0); hg.position.set(0, -0.3, 5.4); g.add(hg);
    } else if (id === 'ship') {
      g.add(mesh('box', m, 7.2, 3.6, 26, 0, 1.2, 0));
      var sb = mesh('cone', dk, 7.2, 6.5, 5.2, 0, 1.2, 15.2);
      sb.rotation.x = Math.PI / 2; g.add(sb);
      g.add(mesh('box', M.white, 5.2, 5.0, 7.0, 0, 4.5, -2));
      g.add(mesh('box', M.light, 3.2, 3.0, 4.0, 0, 8.0, -2));
      g.add(mesh('cyl', M.dark, 0.24, 8.5, 0.24, 0, 12.0, -2));
      [-9, -3, 5].forEach(function (z) {
        g.add(mesh('box', dk, 5.5, 2.2, 3.4, 0, 3.8, z));
        [-1.5, 1.5].forEach(function (x) {
          var b = mesh('cyl', M.dark, 0.36, 5.2, 0.36, x, 5.1, z + 3.2); b.rotation.x = Math.PI / 2; g.add(b);
        });
      });
      var shipWake = mesh('plane', mat(0xb8ecff, 0x226688, { transparent: true, opacity: 0.45 }), 11, 34, 1, 0, 0.12, 0);
      shipWake.rotation.x = -Math.PI / 2; g.add(shipWake);
    } else if (id === 'fort') {
      g.add(mesh('sphere', m, 12, 11, 12, 0, 0, 0));
      g.add(mesh('box', dk, 20, 2.8, 20, 0, -4, 0));
      g.add(mesh('sphere', M.cyan, 4.4, 4.4, 4.4, 0, 1.2, 4.5));
      var fg = makeGlowSprite(0x55e8ff, 8.5); fg.position.set(0, 1.2, 5.6); g.add(fg);
      var ring = mesh('ring', M.gold, 15.5, 15.5, 15.5, 0, 0, 0);
      ring.rotation.x = Math.PI / 2; ring.userData.spinZ = true; g.add(ring);
      var ring2 = mesh('ringThin', M.cyan, 13.2, 13.2, 13.2, 0, -2, 0);
      ring2.rotation.x = Math.PI / 2.2; ring2.userData.spinZ = true; g.add(ring2);
      for (var a = 0; a < 8; a++) {
        var ang = a / 8 * Math.PI * 2;
        var px = Math.cos(ang) * 9.5, pz = Math.sin(ang) * 9.5;
        g.add(mesh('sphere', M.dark, 2.2, 2.2, 2.2, px, -1, pz));
        var gun = mesh('cyl', M.red, 0.42, 3.2, 0.42, px * 1.15, -1, pz * 1.15);
        gun.rotation.x = Math.PI / 2; g.add(gun);
      }
    } else {
      // Flagship OMEGA
      var oNose = mesh('cone', m, 3.8, 14, 3.5, 0, 0, -3);
      oNose.rotation.x = -Math.PI / 2; g.add(oNose);
      g.add(mesh('box', dk, 19, 1.5, 7.5, 0, 0, 0));
      var coreMat = mat(0xff4d88, 0xff0066);
      g.add(mesh('sphere', coreMat, 4.6, 4.6, 4.6, 0, 0.4, 2.2));
      var og = makeGlowSprite(0xff3388, 10.0); og.position.set(0, 0.4, 3.5); g.add(og);
      [-8.5, 8.5].forEach(function (x) {
        g.add(mesh('box', m, 3.2, 2.1, 7.2, x, 0, 1));
        g.add(mesh('sphere', M.red, 1.8, 1.8, 1.8, x, 1.8, 1));
        var w = mesh('box', dk, 4.8, 0.35, 5.5, x * 1.5, 1.5, 2); w.rotation.z = x < 0 ? 0.3 : -0.3; g.add(w);
        var oeg = makeGlowSprite(0xff66aa, 4.5); oeg.position.set(x, 0, 5.2); g.add(oeg);
      });
      rotor(g, 0, 4.6, 4.5, 13, M.gray);
    }
    return g;
  }

  /* ---------------- WINGTIP CONTRAILS ---------------- */
  function createContrail(segments, color) {
    var count = segments * 2;
    var positions = new Float32Array(count * 3);
    var indices = [];
    for (var i = 0; i < segments - 1; i++) {
      var a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
    var geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(positions, 3));
    geo.setIndex(indices);
    var material = new T.MeshBasicMaterial({
      color: color || 0xdff6ff,
      transparent: true,
      opacity: 0.34,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending
    });
    var m = new T.Mesh(geo, material);
    m.frustumCulled = false;

    var pts = [];
    for (var j = 0; j < segments; j++) pts.push({ x: 0, y: -100, z: 0 });

    return {
      mesh: m,
      push: function (x, y, z, worldSpeed, dt) {
        for (var k = segments - 1; k > 0; k--) {
          pts[k].x = pts[k - 1].x;
          pts[k].y = pts[k - 1].y;
          pts[k].z = pts[k - 1].z + worldSpeed * dt;
        }
        pts[0].x = x; pts[0].y = y; pts[0].z = z;
        var pos = geo.attributes.position.array;
        for (var p = 0; p < segments; p++) {
          var w = (1 - p / (segments - 1)) * 0.14;
          var idx = p * 6;
          pos[idx]     = pts[p].x - w; pos[idx + 1] = pts[p].y; pos[idx + 2] = pts[p].z;
          pos[idx + 3] = pts[p].x + w; pos[idx + 4] = pts[p].y; pos[idx + 5] = pts[p].z;
        }
        geo.attributes.position.needsUpdate = true;
      },
      reset: function (x, y, z) {
        for (var k = 0; k < segments; k++) { pts[k].x = x; pts[k].y = y; pts[k].z = z; }
      }
    };
  }

  window.Visuals = {
    GEOS: GEOS,
    M: M,
    THEMES: THEMES,
    mat: mat,
    mesh: mesh,
    getGlowTexture: getGlowTexture,
    getSmokeTexture: getSmokeTexture,
    getShadowTexture: getShadowTexture,
    getReticleTexture: getReticleTexture,
    getLockTexture: getLockTexture,
    getGroundTexture: getGroundTexture,
    makeGlowSprite: makeGlowSprite,
    createSkyDome: createSkyDome,
    createContrail: createContrail,
    buildPlayer: buildPlayer,
    buildEnemyModel: buildEnemyModel,
    buildBossModel: buildBossModel
  };
})();
