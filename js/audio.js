/* SKY STRIKE - Advanced Web Audio Synthesizer, 3D SFX & Multi-Track BGM */
(function () {
  'use strict';

  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  // Note helper constants
  var N = {
    C1: 24, Cs1: 25, D1: 26, Eb1: 27, E1: 28, F1: 29, Fs1: 30, G1: 31, Ab1: 32, A1: 33, Bb1: 34, B1: 35,
    C2: 36, Cs2: 37, D2: 38, Eb2: 39, E2: 40, F2: 41, Fs2: 42, G2: 43, Ab2: 44, A2: 45, Bb2: 46, B2: 47,
    C3: 48, Cs3: 49, D3: 50, Eb3: 51, E3: 52, F3: 53, Fs3: 54, G3: 55, Ab3: 56, A3: 57, Bb3: 58, B3: 59,
    C4: 60, Cs4: 61, D4: 62, Eb4: 63, E4: 64, F4: 65, Fs4: 66, G4: 67, Ab4: 68, A4: 69, Bb4: 70, B4: 71,
    C5: 72, Cs5: 73, D5: 74, Eb5: 75, E5: 76, F5: 77, Fs5: 78, G5: 79, Ab5: 80, A5: 81, Bb5: 82, B5: 83,
    C6: 84, Cs6: 85, D6: 86, Eb6: 87, E6: 88, F6: 89, Fs6: 90, G6: 91, Ab6: 92, A6: 93, Bb6: 94, B6: 95
  };

  /* ---------------- MUSICAL TRACKS (16th-note grid) ---------------- */
  // Helper to build 128-step (8 bar) tracks concisely
  // Lead items: [stepOffsetInBar, midiNote, lenSteps]
  function compileBars(barsCount, chords, bassFn, arpPattern, leadBars, drumFn) {
    var total = barsCount * 16;
    var bass = new Array(total);
    var arp = new Array(total);
    var pad = new Array(total);
    var lead = new Array(total);
    var drums = new Array(total);

    for (var b = 0; b < barsCount; b++) {
      var ch = chords[b];
      var base = b * 16;
      pad[base] = ch.pad;
      if (ch.padSplit) pad[base + 8] = ch.padSplit;

      for (var s = 0; s < 16; s++) {
        var idx = base + s;
        bass[idx] = bassFn(ch, s, b);
        if (arpPattern && arpPattern[s] >= 0) {
          arp[idx] = ch.arp[arpPattern[s] % ch.arp.length];
        }
        drums[idx] = drumFn(s, b);
      }

      var lb = leadBars[b];
      if (lb) {
        for (var i = 0; i < lb.length; i++) {
          var item = lb[i];
          lead[base + item[0]] = { note: item[1], dur: item[2] };
        }
      }
    }
    return { total: total, bass: bass, arp: arp, pad: pad, lead: lead, drums: drums };
  }

  // 1. MENU TRACK: "Skyline Briefing" (112 BPM, D minor, 4 bars)
  var TRACK_MENU = (function () {
    var chords = [
      { r: N.D2, pad: [N.D4, N.F4, N.A4, N.C5], arp: [N.D4, N.A4, N.C5, N.F5] },
      { r: N.Bb1, pad: [N.Bb3, N.D4, N.F4, N.A4], arp: [N.Bb3, N.F4, N.A4, N.D5] },
      { r: N.G1, pad: [N.G3, N.Bb3, N.D4, N.F4], arp: [N.G3, N.D4, N.F4, N.Bb4] },
      { r: N.A1, pad: [N.A3, N.Cs4, N.E4, N.G4], arp: [N.A3, N.E4, N.G4, N.Cs5] }
    ];
    var leadBars = [
      [[0, N.A5, 6], [6, N.F5, 2], [8, N.G5, 4], [12, N.A5, 4]],
      [[0, N.D6, 6], [6, N.C6, 2], [8, N.A5, 6], [14, N.G5, 2]],
      [[0, N.F5, 6], [6, N.G5, 2], [8, N.A5, 4], [12, N.Bb5, 4]],
      [[0, N.E5, 10], [10, N.G5, 2], [12, N.A5, 4]]
    ];
    return compileBars(4, chords,
      function (ch, s) { return (s % 2 === 0) ? ch.r : null; },
      [0, 1, 2, 3, 2, 1, 0, 3, 0, 1, 2, 3, 2, 3, 1, 2],
      leadBars,
      function (s) {
        if (s === 0 || s === 8) return 'K';
        if (s === 4 || s === 12) return 'h';
        if (s % 4 === 2) return 'h';
        return null;
      }
    );
  })();

  // 2. STAGE THEME A: "Blue Horizon" (136 BPM, E minor, 8 bars - Heroic Sky Action)
  var TRACK_STAGE_A = (function () {
    var chords = [
      { r: N.E2, pad: [N.E4, N.G4, N.B4], arp: [N.E4, N.B4, N.E5, N.G5] },
      { r: N.D2, pad: [N.D4, N.Fs4, N.A4], arp: [N.D4, N.A4, N.D5, N.Fs5] },
      { r: N.C2, pad: [N.C4, N.E4, N.G4], arp: [N.C4, N.G4, N.C5, N.E5] },
      { r: N.B1, pad: [N.B3, N.Eb4, N.Fs4], arp: [N.B3, N.Fs4, N.B4, N.Eb5] },
      { r: N.C2, pad: [N.C4, N.E4, N.G4], arp: [N.C4, N.G4, N.C5, N.E5] },
      { r: N.D2, pad: [N.D4, N.Fs4, N.A4], arp: [N.D4, N.A4, N.D5, N.Fs5] },
      { r: N.E2, pad: [N.E4, N.G4, N.B4], arp: [N.E4, N.B4, N.E5, N.G5] },
      { r: N.B1, pad: [N.B3, N.Fs4, N.A4], padSplit: [N.B3, N.Eb4, N.Fs4], arp: [N.B3, N.Fs4, N.A4, N.Eb5] }
    ];
    var leadBars = [
      [[0, N.B4, 3], [3, N.G4, 1], [4, N.A4, 2], [6, N.B4, 2], [8, N.E5, 4], [12, N.D5, 2], [14, N.B4, 2]],
      [[0, N.A4, 4], [4, N.Fs4, 2], [6, N.G4, 2], [8, N.A4, 4], [12, N.B4, 2], [14, N.A4, 2]],
      [[0, N.G4, 3], [3, N.E4, 1], [4, N.G4, 2], [6, N.A4, 2], [8, N.B4, 4], [12, N.C5, 2], [14, N.B4, 2]],
      [[0, N.Fs4, 6], [6, N.G4, 2], [8, N.A4, 4], [12, N.B4, 4]],
      [[0, N.C5, 3], [3, N.D5, 1], [4, N.E5, 2], [6, N.G5, 2], [8, N.Fs5, 4], [12, N.E5, 2], [14, N.D5, 2]],
      [[0, N.D5, 4], [4, N.A4, 2], [6, N.B4, 2], [8, N.C5, 4], [12, N.D5, 4]],
      [[0, N.E5, 4], [4, N.B4, 2], [6, N.G4, 2], [8, N.E5, 2], [10, N.Fs5, 2], [12, N.G5, 4]],
      [[0, N.Fs5, 4], [4, N.Eb5, 4], [8, N.B4, 4], [12, N.D5, 2], [14, N.B4, 2]]
    ];
    return compileBars(8, chords,
      function (ch, s) { return (s % 4 === 2 || s === 15) ? ch.r + 12 : ch.r; },
      [0, -1, 1, 2, 0, -1, 3, 2, 0, -1, 1, 2, 3, 2, 1, 0],
      leadBars,
      function (s, b) {
        if (s === 0 || s === 8) return 'K';
        if (s === 4 || s === 12) return 'S';
        if (b % 2 === 1 && s === 14) return 'S';
        if (s === 10) return 'K';
        if (s % 4 === 2) return 'o';
        return 'h';
      }
    );
  })();

  // 3. STAGE THEME B: "Neon Mirage" (142 BPM, A minor, 8 bars - Tactical Synthwave)
  var TRACK_STAGE_B = (function () {
    var chords = [
      { r: N.A1, pad: [N.A3, N.C4, N.E4], arp: [N.A4, N.C5, N.E5, N.A5] },
      { r: N.F1, pad: [N.F3, N.A3, N.C4], arp: [N.F4, N.A4, N.C5, N.F5] },
      { r: N.G1, pad: [N.G3, N.B3, N.D4], arp: [N.G4, N.B4, N.D5, N.G5] },
      { r: N.E1, pad: [N.E3, N.G3, N.B3], arp: [N.E4, N.G4, N.B4, N.E5] },
      { r: N.A1, pad: [N.A3, N.C4, N.E4], arp: [N.A4, N.C5, N.E5, N.A5] },
      { r: N.F1, pad: [N.F3, N.A3, N.C4], arp: [N.F4, N.A4, N.C5, N.F5] },
      { r: N.D2, pad: [N.D4, N.F4, N.A4], arp: [N.D4, N.F4, N.A4, N.D5] },
      { r: N.E1, pad: [N.E3, N.Ab3, N.B3], arp: [N.E4, N.Ab4, N.B4, N.E5] }
    ];
    var leadBars = [
      [[0, N.A5, 2], [2, N.E5, 2], [4, N.C5, 2], [6, N.E5, 2], [8, N.G5, 4], [12, N.E5, 4]],
      [[0, N.F5, 3], [3, N.E5, 1], [4, N.C5, 4], [8, N.A4, 4], [12, N.C5, 4]],
      [[0, N.D5, 2], [2, N.E5, 2], [4, N.G5, 4], [8, N.D5, 4], [12, N.B4, 4]],
      [[0, N.E5, 6], [6, N.D5, 2], [8, N.B4, 4], [12, N.G4, 4]],
      [[0, N.A4, 2], [2, N.C5, 2], [4, N.E5, 2], [6, N.A5, 2], [8, N.C6, 4], [12, N.B5, 2], [14, N.A5, 2]],
      [[0, N.F5, 4], [4, N.A5, 4], [8, N.G5, 4], [12, N.F5, 4]],
      [[0, N.D5, 3], [3, N.F5, 1], [4, N.A5, 4], [8, N.G5, 4], [12, N.F5, 4]],
      [[0, N.E5, 4], [4, N.Ab5, 4], [8, N.B5, 4], [12, N.E5, 4]]
    ];
    return compileBars(8, chords,
      function (ch, s) { return (s % 2 === 1) ? ch.r + 12 : ch.r; },
      [0, 1, 2, 3, 2, 1, 0, 2, 0, 1, 2, 3, 2, 3, 1, 2],
      leadBars,
      function (s, b) {
        if (s === 0 || s === 8 || (s === 11 && b % 2 === 1)) return 'K';
        if (s === 4 || s === 12) return 'S';
        if (s === 2 || s === 6 || s === 10 || s === 14) return 'o';
        return 'h';
      }
    );
  })();

  // 4. STAGE THEME C: "Crimson Tempest" (150 BPM, F# minor, 8 bars - Dramatic Climax)
  var TRACK_STAGE_C = (function () {
    var chords = [
      { r: N.Fs1, pad: [N.Fs3, N.A3, N.Cs4], arp: [N.Fs4, N.A4, N.Cs5, N.Fs5] },
      { r: N.D2, pad: [N.D4, N.Fs4, N.A4], arp: [N.D4, N.Fs4, N.A4, N.D5] },
      { r: N.E2, pad: [N.E4, N.Ab4, N.B4], arp: [N.E4, N.Ab4, N.B4, N.E5] },
      { r: N.Cs2, pad: [N.Cs4, N.F4, N.Ab4], arp: [N.Cs4, N.F4, N.Ab4, N.Cs5] },
      { r: N.Fs1, pad: [N.Fs3, N.A3, N.Cs4], arp: [N.Fs4, N.A4, N.Cs5, N.Fs5] },
      { r: N.D2, pad: [N.D4, N.Fs4, N.A4], arp: [N.D4, N.Fs4, N.A4, N.D5] },
      { r: N.B1, pad: [N.B3, N.D4, N.Fs4], arp: [N.B3, N.D4, N.Fs4, N.B4] },
      { r: N.Cs2, pad: [N.Cs4, N.F4, N.Ab4], arp: [N.Cs4, N.Ab4, N.B4, N.F5] }
    ];
    var leadBars = [
      [[0, N.Fs5, 2], [2, N.Fs5, 2], [4, N.A5, 2], [6, N.Ab5, 2], [8, N.Fs5, 4], [12, N.Cs5, 4]],
      [[0, N.D5, 2], [2, N.E5, 2], [4, N.Fs5, 4], [8, N.A5, 4], [12, N.Fs5, 4]],
      [[0, N.E5, 3], [3, N.Fs5, 1], [4, N.Ab5, 4], [8, N.B5, 4], [12, N.Ab5, 4]],
      [[0, N.F5, 6], [6, N.Cs5, 2], [8, N.Ab5, 4], [12, N.F5, 4]],
      [[0, N.Fs5, 2], [2, N.Ab5, 2], [4, N.A5, 4], [8, N.Cs6, 4], [12, N.B5, 2], [14, N.A5, 2]],
      [[0, N.A5, 4], [4, N.Fs5, 2], [6, N.D5, 2], [8, N.Fs5, 4], [12, N.A5, 4]],
      [[0, N.B5, 4], [4, N.Fs5, 2], [6, N.D5, 2], [8, N.B4, 4], [12, N.D5, 4]],
      [[0, N.Cs5, 4], [4, N.F5, 4], [8, N.Ab5, 4], [12, N.Cs6, 4]]
    ];
    return compileBars(8, chords,
      function (ch, s) { return (s % 4 === 3 || s % 4 === 2) ? ch.r + 12 : ch.r; },
      [0, 2, 1, 3, 0, 2, 1, 3, 0, 2, 1, 3, 2, 3, 1, 3],
      leadBars,
      function (s, b) {
        if (s === 0 || s === 6 || s === 8 || (b === 7 && s === 10)) return 'K';
        if (s === 4 || s === 12 || (b === 7 && s >= 14)) return 'S';
        if (s % 2 === 0) return 'h';
        return 'o';
      }
    );
  })();

  // 5. BOSS BATTLE: "Apex Threat" (156 BPM, C minor, 8 bars - High Intensity)
  var TRACK_BOSS = (function () {
    var chords = [
      { r: N.C2, pad: [N.C4, N.Eb4, N.G4], arp: [N.C4, N.G4, N.C5, N.Eb5] },
      { r: N.Ab1, pad: [N.Ab3, N.C4, N.Eb4], arp: [N.Ab3, N.Eb4, N.Ab4, N.C5] },
      { r: N.Bb1, pad: [N.Bb3, N.D4, N.F4], arp: [N.Bb3, N.F4, N.Bb4, N.D5] },
      { r: N.G1, pad: [N.G3, N.B3, N.D4], arp: [N.G3, N.D4, N.G4, N.B4] },
      { r: N.C2, pad: [N.C4, N.Eb4, N.G4], arp: [N.C4, N.G4, N.C5, N.G5] },
      { r: N.Ab1, pad: [N.Ab3, N.C4, N.Eb4], arp: [N.Ab3, N.Eb4, N.C5, N.Eb5] },
      { r: N.F1, pad: [N.F3, N.Ab3, N.C4], arp: [N.F4, N.Ab4, N.C5, N.F5] },
      { r: N.G1, pad: [N.G3, N.B3, N.D4], arp: [N.G4, N.B4, N.D5, N.G5] }
    ];
    var leadBars = [
      [[0, N.C5, 2], [2, N.C5, 2], [4, N.Eb5, 2], [6, N.G5, 2], [8, N.Fs5, 4], [12, N.G5, 4]],
      [[0, N.Ab5, 4], [4, N.G5, 2], [6, N.Eb5, 2], [8, N.C5, 4], [12, N.Eb5, 4]],
      [[0, N.F5, 2], [2, N.G5, 2], [4, N.Bb5, 4], [8, N.F5, 4], [12, N.D5, 4]],
      [[0, N.G5, 4], [4, N.D5, 2], [6, N.B4, 2], [8, N.G4, 4], [12, N.B4, 2], [14, N.D5, 2]],
      [[0, N.C5, 2], [2, N.Eb5, 2], [4, N.G5, 2], [6, N.C6, 2], [8, N.B5, 4], [12, N.G5, 4]],
      [[0, N.Ab5, 4], [4, N.Eb5, 2], [6, N.C5, 2], [8, N.Eb5, 4], [12, N.Ab5, 4]],
      [[0, N.F5, 2], [2, N.Ab5, 2], [4, N.C6, 4], [8, N.Bb5, 4], [12, N.Ab5, 4]],
      [[0, N.G5, 4], [4, N.B5, 4], [8, N.D6, 4], [12, N.G5, 4]]
    ];
    return compileBars(8, chords,
      function (ch, s) { return (s % 4 === 2) ? ch.r + 12 : (s % 2 === 1 ? ch.r + 7 : ch.r); },
      [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 2, 3, 1, 2],
      leadBars,
      function (s, b) {
        if (s === 0 || s === 3 || s === 8 || s === 10) return 'K';
        if (s === 4 || s === 12 || (b % 2 === 1 && s === 14)) return 'S';
        if (s % 4 === 2) return 'o';
        return 'h';
      }
    );
  })();

  var TRACKS = {
    menu: { bpm: 112, data: TRACK_MENU, vol: 0.72 },
    stageA: { bpm: 136, data: TRACK_STAGE_A, vol: 0.92 },
    stageB: { bpm: 142, data: TRACK_STAGE_B, vol: 0.92 },
    stageC: { bpm: 150, data: TRACK_STAGE_C, vol: 0.96 },
    boss: { bpm: 156, data: TRACK_BOSS, vol: 1.0 }
  };

  /* ---------------- AUDIO ENGINE ---------------- */
  var Sound = {
    ctx: null,
    master: null,
    compressor: null,
    sfxGain: null,
    bgmGain: null,
    bgmFilter: null,
    wetGain: null,
    delayL: null,
    delayR: null,
    reverbNode: null,
    engineGain: null,
    engineFilter: null,
    engineSrc: null,
    noiseBuf: null,

    enabled: true,
    musicEnabled: true,
    lowQuality: false,
    paused: false,
    mode: 'menu',
    stageIdx: 0,
    unlocked: false,

    // Lookahead scheduler state
    timer: null,
    step: 0,
    nextNoteTime: 0,
    lastShootTime: 0,
    lastHitTime: 0,

    init: function () {
      if (this.ctx) return;
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        var ctx = new AC();
        this.ctx = ctx;

        // Master output chain with Compressor
        this.compressor = ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -14;
        this.compressor.knee.value = 12;
        this.compressor.ratio.value = 6;
        this.compressor.attack.value = 0.003;
        this.compressor.release.value = 0.16;

        this.master = ctx.createGain();
        this.master.gain.value = this.enabled ? 0.65 : 0;
        this.compressor.connect(this.master);
        this.master.connect(ctx.destination);

        // SFX bus
        this.sfxGain = ctx.createGain();
        this.sfxGain.gain.value = 0.85;
        this.sfxGain.connect(this.compressor);

        // BGM bus with pause filter
        this.bgmFilter = ctx.createBiquadFilter();
        this.bgmFilter.type = 'lowpass';
        this.bgmFilter.frequency.value = 18000;
        this.bgmFilter.Q.value = 0.7;

        this.bgmGain = ctx.createGain();
        this.bgmGain.gain.value = this.musicEnabled ? 0.34 : 0;
        this.bgmFilter.connect(this.bgmGain);
        this.bgmGain.connect(this.compressor);

        // Stereo Delay + Light Convolution Reverb send
        this.wetGain = ctx.createGain();
        this.wetGain.gain.value = 0.24;

        var dL = ctx.createDelay(1.0);
        var dR = ctx.createDelay(1.0);
        dL.delayTime.value = 0.21;
        dR.delayTime.value = 0.32;
        var fbL = ctx.createGain(); fbL.gain.value = 0.24;
        var fbR = ctx.createGain(); fbR.gain.value = 0.22;
        var dFilter = ctx.createBiquadFilter();
        dFilter.type = 'lowpass';
        dFilter.frequency.value = 2600;

        var merger = ctx.createChannelMerger(2);
        this.wetGain.connect(dFilter);
        dFilter.connect(dL);
        dFilter.connect(dR);
        dL.connect(fbR); fbR.connect(dR);
        dR.connect(fbL); fbL.connect(dL);
        dL.connect(merger, 0, 0);
        dR.connect(merger, 0, 1);
        merger.connect(this.bgmFilter);

        // Short ambient convolver for SFX/BGM richness
        try {
          var irLen = Math.floor(ctx.sampleRate * 0.75);
          var irBuf = ctx.createBuffer(2, irLen, ctx.sampleRate);
          for (var ch = 0; ch < 2; ch++) {
            var d = irBuf.getChannelData(ch);
            for (var i = 0; i < irLen; i++) {
              var env = Math.pow(1 - i / irLen, 2.8);
              d[i] = (Math.random() * 2 - 1) * env * 0.45;
            }
          }
          var conv = ctx.createConvolver();
          conv.buffer = irBuf;
          var convGain = ctx.createGain();
          convGain.gain.value = 0.3;
          this.wetGain.connect(conv);
          conv.connect(convGain);
          convGain.connect(this.compressor);
          this.reverbNode = convGain;
        } catch (err) { /* ignore if convolver unsupported */ }

        // Shared 1.5s white noise buffer
        var nLen = Math.floor(ctx.sampleRate * 1.5);
        this.noiseBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
        var nd = this.noiseBuf.getChannelData(0);
        for (var k = 0; k < nLen; k++) nd[k] = Math.random() * 2 - 1;

        // Subtle continuous jet engine airflow loop
        this.initEngineLoop();

        this.unlocked = true;
        if (this.musicEnabled && this.enabled) this.startMusic();
      } catch (e) {
        this.ctx = null;
      }
    },

    initEngineLoop: function () {
      if (!this.ctx || !this.noiseBuf || this.engineSrc) return;
      var ctx = this.ctx;
      var src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;

      var f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 140;
      f.Q.value = 0.9;

      var g = ctx.createGain();
      g.gain.value = 0;

      src.connect(f);
      f.connect(g);
      g.connect(this.sfxGain);
      src.start();

      this.engineSrc = src;
      this.engineFilter = f;
      this.engineGain = g;
    },

    setEngine: function (intensity) {
      if (!this.ctx || !this.engineGain || !this.engineFilter) return;
      var t = this.ctx.currentTime;
      var active = this.enabled && !this.paused && intensity > 0;
      var targetVol = active ? Math.min(0.055, 0.022 + intensity * 0.025) : 0;
      var targetFreq = 120 + intensity * 140;
      this.engineGain.gain.setTargetAtTime(targetVol, t, 0.08);
      this.engineFilter.frequency.setTargetAtTime(targetFreq, t, 0.08);
    },

    resume: function () {
      this.init();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      if (this.musicEnabled && this.enabled && !this.timer) {
        this.startMusic();
      }
    },

    setEnabled: function (on) {
      this.enabled = !!on;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.enabled ? 0.65 : 0, this.ctx.currentTime, 0.03);
      }
      if (!this.enabled) {
        this.setEngine(0);
      } else if (this.musicEnabled && !this.timer) {
        this.resume();
      }
    },

    setMusic: function (on) {
      this.musicEnabled = !!on;
      if (this.bgmGain && this.ctx) {
        this.bgmGain.gain.setTargetAtTime(this.musicEnabled ? 0.34 : 0, this.ctx.currentTime, 0.04);
      }
      if (this.musicEnabled && this.enabled) {
        this.resume();
        this.startMusic();
      } else {
        this.stopMusic();
      }
    },

    setLowQuality: function (low) {
      this.lowQuality = !!low;
      if (this.reverbNode && this.ctx) {
        this.reverbNode.gain.setTargetAtTime(this.lowQuality ? 0 : 0.3, this.ctx.currentTime, 0.05);
      }
    },

    setPaused: function (paused) {
      this.paused = !!paused;
      if (!this.ctx || !this.bgmFilter || !this.bgmGain) return;
      var t = this.ctx.currentTime;
      this.bgmFilter.frequency.setTargetAtTime(this.paused ? 520 : 18000, t, 0.08);
      if (this.musicEnabled) {
        var target = this.mode === 'gameover' ? 0 : (this.mode === 'clear' ? 0.15 : (this.paused ? 0.16 : 0.34));
        this.bgmGain.gain.setTargetAtTime(target, t, 0.08);
      }
      if (this.paused) this.setEngine(0);
    },

    setMusicMode: function (mode, stageIdx) {
      var prev = this.getTrackKey();
      this.mode = mode || 'menu';
      if (typeof stageIdx === 'number') this.stageIdx = stageIdx;
      var next = this.getTrackKey();
      if (prev !== next) {
        this.step = 0;
        if (this.ctx) this.nextNoteTime = this.ctx.currentTime + 0.05;
      }
      var isQuiet = (this.mode === 'clear');
      var isOff = (this.mode === 'gameover');
      if (this.bgmGain && this.ctx) {
        var target = this.musicEnabled ? (isOff ? 0 : (isQuiet ? 0.15 : (this.paused ? 0.16 : 0.34))) : 0;
        this.bgmGain.gain.setTargetAtTime(target, this.ctx.currentTime, isOff ? 0.35 : 0.15);
      }
    },

    getTrackKey: function () {
      if (this.mode === 'boss') return 'boss';
      if (this.mode === 'menu' || this.mode === 'clear' || this.mode === 'gameover') return 'menu';
      // Stage theme selection by stage index (0..11)
      var s = this.stageIdx % 12;
      if (s === 0 || s === 2 || s === 4 || s === 7) return 'stageA';
      if (s === 1 || s === 3 || s === 5 || s === 9) return 'stageB';
      return 'stageC';
    },

    connectPan: function (node, panVal, dest) {
      var target = dest || this.sfxGain;
      if (panVal && this.ctx.createStereoPanner) {
        var pan = this.ctx.createStereoPanner();
        pan.pan.value = Math.max(-0.85, Math.min(0.85, panVal));
        node.connect(pan);
        pan.connect(target);
      } else {
        node.connect(target);
      }
    },

    // Compatible primitive tone helper + enhanced time scheduling
    tone: function (freq, dur, type, vol, delay, slideTo, dest, pan) {
      if (!this.ctx || !this.enabled) return;
      var t0 = this.ctx.currentTime + (delay || 0);
      this._playToneAt(t0, freq, dur, type, vol, slideTo, dest, pan);
    },

    _playToneAt: function (t0, freq, dur, type, vol, slideTo, dest, pan) {
      var ctx = this.ctx;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, slideTo), t0 + dur);
      }
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol || 0.1), t0 + Math.min(0.012, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      this.connectPan(g, pan, dest || this.sfxGain);
      osc.start(t0);
      osc.stop(t0 + dur + 0.025);
    },

    noise: function (dur, vol, cutoffStart, cutoffEnd, filterType, pan, wet) {
      if (!this.ctx || !this.enabled || !this.noiseBuf) return;
      var ctx = this.ctx;
      var t0 = ctx.currentTime;
      var src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;

      var f = ctx.createBiquadFilter();
      f.type = filterType || 'lowpass';
      f.frequency.setValueAtTime(cutoffStart || 1200, t0);
      if (cutoffEnd) {
        f.frequency.exponentialRampToValueAtTime(Math.max(40, cutoffEnd), t0 + dur);
      }

      var g = ctx.createGain();
      g.gain.setValueAtTime(Math.max(0.0002, vol || 0.2), t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      src.connect(f);
      f.connect(g);
      this.connectPan(g, pan, this.sfxGain);
      if (wet && this.wetGain && !this.lowQuality) {
        var wg = ctx.createGain();
        wg.gain.value = wet;
        g.connect(wg);
        wg.connect(this.wetGain);
      }
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    },

    /* ---------------- RICH SFX ---------------- */
    sfx: function (name, opts) {
      if (!this.ctx || !this.enabled) return;
      opts = opts || {};
      var ctx = this.ctx;
      var t = ctx.currentTime;
      var pan = opts.x ? Math.max(-0.8, Math.min(0.8, opts.x / 20)) : 0;

      switch (name) {
        case 'shoot': {
          // Rate-limit slightly so rapid spread doesn't stack identically
          if (t - this.lastShootTime < 0.032) return;
          this.lastShootTime = t;
          var jitter = 0.95 + Math.random() * 0.1;
          var baseF = (opts.rapid ? 1080 : 920) * jitter;
          // Crisp plasma/vulcan transient
          this._playToneAt(t, baseF, 0.065, 'sawtooth', 0.048, baseF * 0.34, this.sfxGain, pan);
          this._playToneAt(t, baseF * 1.45, 0.04, 'triangle', 0.032, baseF * 0.65, this.sfxGain, pan);
          if (opts.spread) {
            this._playToneAt(t, baseF * 0.72, 0.075, 'square', 0.024, baseF * 0.25, this.sfxGain, pan);
          }
          this.noise(0.03, 0.035, 3200, 900, 'bandpass', pan, 0);
          break;
        }
        case 'hit': {
          if (t - this.lastHitTime < 0.028) return;
          this.lastHitTime = t;
          var hf = 480 + Math.random() * 140;
          this._playToneAt(t, hf, 0.055, 'triangle', 0.08, 170, this.sfxGain, pan);
          this.noise(0.04, 0.06, 2600, 800, 'bandpass', pan, 0);
          break;
        }
        case 'boom': {
          var sz = opts.size || 1;
          // Sub punch + lowpass noise roar + crackle
          this._playToneAt(t, 105, 0.36 * sz, 'sine', 0.26, 26, this.sfxGain, pan);
          this._playToneAt(t, 78, 0.28 * sz, 'sawtooth', 0.11, 24, this.sfxGain, pan);
          this.noise(0.48 * sz, 0.32, 1800, 140, 'lowpass', pan, 0.22);
          this.noise(0.14, 0.14, 3400, 1100, 'bandpass', pan, 0);
          break;
        }
        case 'bigboom': {
          // Massive boss/train explosion
          this._playToneAt(t, 92, 0.95, 'sine', 0.36, 20, this.sfxGain, pan);
          this._playToneAt(t, 64, 0.85, 'sawtooth', 0.16, 22, this.sfxGain, pan);
          this._playToneAt(t + 0.12, 120, 0.65, 'triangle', 0.16, 25, this.sfxGain, pan * 0.5);
          this.noise(1.15, 0.45, 2200, 90, 'lowpass', pan, 0.45);
          this.noise(0.35, 0.22, 3600, 600, 'bandpass', pan, 0.3);
          break;
        }
        case 'damage': {
          // Player hit: heavy impact + metallic crunch + brief alert chirp
          this._playToneAt(t, 190, 0.38, 'sawtooth', 0.22, 42, this.sfxGain, 0);
          this._playToneAt(t, 98, 0.42, 'sine', 0.28, 30, this.sfxGain, 0);
          this.noise(0.32, 0.3, 2400, 220, 'lowpass', 0, 0.2);
          this._playToneAt(t + 0.05, 880, 0.08, 'square', 0.06, 440, this.sfxGain, 0);
          break;
        }
        case 'bomb': {
          // Charge flash -> massive shockwave
          this._playToneAt(t, 420, 0.12, 'sine', 0.12, 1900, this.sfxGain, 0);
          this._playToneAt(t + 0.06, 150, 0.95, 'sine', 0.38, 22, this.sfxGain, 0);
          this._playToneAt(t + 0.06, 110, 0.8, 'sawtooth', 0.14, 24, this.sfxGain, 0);
          this.noise(1.25, 0.48, 3400, 110, 'lowpass', 0, 0.5);
          break;
        }
        case 'power': {
          var kind = opts.kind || 'spread';
          var notes = kind === 'repair' ? [523.25, 659.25, 783.99, 1046.5]
            : (kind === 'bomb' ? [392, 587.33, 783.99, 1174.66]
            : [440, 554.37, 659.25, 880, 1108.73]);
          for (var i = 0; i < notes.length; i++) {
            var nt = t + i * 0.055;
            this._playToneAt(nt, notes[i], 0.22, 'triangle', 0.12, null, this.sfxGain, pan);
            this._playToneAt(nt, notes[i] * 2, 0.14, 'sine', 0.05, null, this.wetGain || this.sfxGain, pan);
          }
          break;
        }
        case 'ui': {
          this._playToneAt(t, 760, 0.055, 'sine', 0.075, 980, this.sfxGain, 0);
          this._playToneAt(t, 1520, 0.03, 'triangle', 0.03, null, this.sfxGain, 0);
          break;
        }
        case 'uiStart': {
          [523.25, 659.25, 783.99, 1046.5].forEach(function (f, idx) {
            Sound._playToneAt(t + idx * 0.045, f, 0.18, 'triangle', 0.09, null, Sound.sfxGain, 0);
          });
          break;
        }
        case 'warn': {
          // Dramatic dual-sweep tactical warning siren
          for (var w = 0; w < 2; w++) {
            var wt = t + w * 0.56;
            this._playToneAt(wt, 520, 0.25, 'sawtooth', 0.11, 880, this.sfxGain, -0.2);
            this._playToneAt(wt, 523, 0.25, 'square', 0.06, 884, this.wetGain || this.sfxGain, 0.2);
            this._playToneAt(wt + 0.26, 880, 0.26, 'sawtooth', 0.1, 460, this.sfxGain, 0.2);
          }
          break;
        }
        case 'clear': {
          // Lush synth-brass fanfare
          var fanfare = [
            { f: 523.25, d: 0.14, t: 0 },
            { f: 659.25, d: 0.14, t: 0.11 },
            { f: 783.99, d: 0.14, t: 0.22 },
            { f: 1046.5, d: 0.55, t: 0.34, chord: [523.25, 659.25, 783.99, 1046.5] }
          ];
          fanfare.forEach(function (item) {
            var ft = t + item.t;
            Sound._playToneAt(ft, item.f, item.d + 0.1, 'triangle', 0.14, null, Sound.sfxGain, 0);
            Sound._playToneAt(ft, item.f * 0.996, item.d + 0.1, 'sawtooth', 0.055, null, Sound.wetGain || Sound.sfxGain, 0);
            if (item.chord) {
              item.chord.forEach(function (cf, ci) {
                Sound._playToneAt(ft, cf, 0.85, 'triangle', 0.075, null, Sound.wetGain || Sound.sfxGain, (ci - 1.5) * 0.25);
              });
            }
          });
          break;
        }
        case 'gameover': {
          var go = [392, 349.23, 311.13, 261.63];
          go.forEach(function (f, idx) {
            Sound._playToneAt(t + idx * 0.2, f, 0.36, 'triangle', 0.1, f * 0.97, Sound.wetGain || Sound.sfxGain, 0);
          });
          break;
        }
      }
    },

    /* ---------------- MULTI-TRACK BGM SYNTH ---------------- */
    _schedKick: function (t, vol) {
      var ctx = this.ctx;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.085);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(g);
      g.connect(this.bgmFilter);
      osc.start(t);
      osc.stop(t + 0.24);
    },

    _schedSnare: function (t, vol) {
      var ctx = this.ctx;
      // Body tone
      var osc = ctx.createOscillator();
      var og = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(215, t);
      osc.frequency.exponentialRampToValueAtTime(115, t + 0.08);
      og.gain.setValueAtTime(vol * 0.75, t);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      osc.connect(og); og.connect(this.bgmFilter);
      osc.start(t); osc.stop(t + 0.11);

      // Filtered noise snap
      if (this.noiseBuf) {
        var src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        var f = ctx.createBiquadFilter();
        f.type = 'highpass';
        f.frequency.value = 1300;
        var ng = ctx.createGain();
        ng.gain.setValueAtTime(vol * 0.8, t);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
        src.connect(f); f.connect(ng); ng.connect(this.bgmFilter);
        if (this.wetGain && !this.lowQuality) {
          var wg = ctx.createGain(); wg.gain.value = 0.25;
          ng.connect(wg); wg.connect(this.wetGain);
        }
        src.start(t); src.stop(t + 0.17);
      }
    },

    _schedHat: function (t, open, vol) {
      if (!this.noiseBuf) return;
      var ctx = this.ctx;
      var dur = open ? 0.13 : 0.036;
      var src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      var f = ctx.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = 6800;
      var g = ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(this.bgmFilter);
      src.start(t); src.stop(t + dur + 0.015);
    },

    _schedBass: function (t, midi, dur, vol) {
      var ctx = this.ctx;
      var freq = midiToFreq(midi);
      var osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);

      var sub = ctx.createOscillator();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(freq, t);

      var f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(1600, t);
      f.frequency.exponentialRampToValueAtTime(220, t + dur);
      f.Q.value = 2.4;

      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(f); sub.connect(f); f.connect(g); g.connect(this.bgmFilter);
      osc.start(t); sub.start(t);
      osc.stop(t + dur + 0.02); sub.stop(t + dur + 0.02);
    },

    _schedLead: function (t, midi, dur, vol) {
      var ctx = this.ctx;
      var freq = midiToFreq(midi);
      var osc1 = ctx.createOscillator();
      var osc2 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'square';
      osc1.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 1.004, t);

      var f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(3400, t);
      f.frequency.exponentialRampToValueAtTime(1400, t + dur);

      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.016);
      g.gain.setValueAtTime(vol * 0.85, t + Math.max(0.02, dur * 0.7));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc1.connect(f); osc2.connect(f); f.connect(g);
      g.connect(this.bgmFilter);
      if (this.wetGain) {
        var wg = ctx.createGain(); wg.gain.value = 0.45;
        g.connect(wg); wg.connect(this.wetGain);
      }
      osc1.start(t); osc2.start(t);
      osc1.stop(t + dur + 0.03); osc2.stop(t + dur + 0.03);
    },

    _schedArp: function (t, midi, dur, vol, pan) {
      var ctx = this.ctx;
      var osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(midi), t);

      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(g);
      var out = g;
      if (pan && ctx.createStereoPanner) {
        var pNode = ctx.createStereoPanner();
        pNode.pan.value = Math.max(-0.85, Math.min(0.85, pan));
        g.connect(pNode);
        out = pNode;
      }
      out.connect(this.bgmFilter);
      if (this.wetGain) {
        var wg = ctx.createGain();
        wg.gain.value = 0.55;
        out.connect(wg);
        wg.connect(this.wetGain);
      }
      osc.start(t); osc.stop(t + dur + 0.02);
    },

    _schedPad: function (t, notes, dur, vol) {
      var ctx = this.ctx;
      var f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(1150, t);

      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.14);
      g.gain.setValueAtTime(vol * 0.85, t + Math.max(0.16, dur - 0.18));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      f.connect(g);
      g.connect(this.bgmFilter);
      if (this.wetGain) {
        var wg = ctx.createGain(); wg.gain.value = 0.35;
        g.connect(wg); wg.connect(this.wetGain);
      }

      for (var i = 0; i < notes.length; i++) {
        var osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(midiToFreq(notes[i]) * (i % 2 ? 0.998 : 1.002), t);
        osc.connect(f);
        osc.start(t);
        osc.stop(t + dur + 0.04);
      }
    },

    _scheduleStep: function (stepIdx, t) {
      var track = TRACKS[this.getTrackKey()] || TRACKS.menu;
      var td = track.data;
      var s = stepIdx % td.total;
      var stepSec = 60 / track.bpm / 4;
      var v = track.vol;

      // Drums
      var dr = td.drums[s];
      if (dr === 'K') this._schedKick(t, 0.55 * v);
      else if (dr === 'S') this._schedSnare(t, 0.34 * v);
      else if (dr === 'o') this._schedHat(t, true, 0.12 * v);
      else if (dr === 'h') this._schedHat(t, false, 0.085 * v);

      // Bass
      var bn = td.bass[s];
      if (bn) this._schedBass(t, bn, stepSec * 0.88, 0.32 * v);

      // Arp
      var an = td.arp[s];
      if (an) {
        var pan = ((s % 4) - 1.5) * 0.3;
        this._schedArp(t, an, stepSec * 1.15, 0.105 * v, pan);
      }

      // Pad
      var pn = td.pad[s];
      if (pn) {
        var padSteps = (this.getTrackKey() === 'stageA' && (s % 16 === 0) && Math.floor(s / 16) === 7) ? 8 : 16;
        this._schedPad(t, pn, stepSec * padSteps * 0.96, 0.068 * v);
      }

      // Lead (skip during quiet clear/gameover)
      var ln = td.lead[s];
      if (ln && this.mode !== 'clear' && this.mode !== 'gameover') {
        this._schedLead(t, ln.note, stepSec * ln.dur * 0.92, 0.16 * v);
      }
    },

    startMusic: function () {
      if (this.timer || !this.ctx || !this.musicEnabled || !this.enabled) return;
      var self = this;
      this.nextNoteTime = this.ctx.currentTime + 0.05;
      this.timer = setInterval(function () {
        if (!self.ctx || !self.musicEnabled || !self.enabled) return;
        if (self.ctx.state !== 'running') return;

        // Guard against large gaps (e.g. tab slept)
        if (self.nextNoteTime < self.ctx.currentTime - 0.15) {
          self.nextNoteTime = self.ctx.currentTime + 0.02;
        }
        var lookahead = self.ctx.currentTime + 0.14;
        while (self.nextNoteTime < lookahead) {
          var track = TRACKS[self.getTrackKey()] || TRACKS.menu;
          var stepSec = 60 / track.bpm / 4;
          self._scheduleStep(self.step, self.nextNoteTime);
          self.step++;
          self.nextNoteTime += stepSec;
        }
      }, 35);
    },

    stopMusic: function () {
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
    }
  };

  // Pause audio cleanly when tab is hidden
  document.addEventListener('visibilitychange', function () {
    if (!Sound.ctx) return;
    if (document.hidden) {
      if (Sound.ctx.state === 'running') Sound.ctx.suspend();
    } else {
      if (Sound.enabled && Sound.ctx.state === 'suspended') Sound.ctx.resume();
    }
  });

  window.Sound = Sound;
})();
