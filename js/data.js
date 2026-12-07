/* SKY STRIKE - enemy, boss and stage definitions */
(function () {
  'use strict';

  function G(type, count, opts) {
    var o = { type: type, count: count };
    if (opts) for (var k in opts) o[k] = opts[k];
    return o;
  }
  function W(delay, groups) { return { delay: delay, groups: groups }; }

  var ENEMY = {
    fighter: { hp: 3, speed: 22, score: 100, radius: 1.35, air: true, color: 0xb9c6d4, fire: 1.7 },
    bomber:  { hp: 8, speed: 14, score: 240, radius: 2.0,  air: true, color: 0x8d7350, fire: 2.3 },
    heli:    { hp: 6, speed: 11, score: 260, radius: 1.6,  air: true, color: 0x5c7360, fire: 1.8 },
    drone:   { hp: 2, speed: 27, score: 90,  radius: 0.95, air: true, color: 0x45506a, fire: 2.6 },
    tank:    { hp: 6, speed: 9,  score: 200, radius: 1.8,  air: false, color: 0x6c7a45, fire: 2.0 },
    aa:      { hp: 4, speed: 5,  score: 170, radius: 1.4,  air: false, color: 0x53634a, fire: 1.9 },
    truck:   { hp: 5, speed: 11, score: 210, radius: 1.7,  air: false, color: 0x7a8250, fire: 2.7 },
    apc:     { hp: 3, speed: 17, score: 130, radius: 1.3,  air: false, color: 0x64706b, fire: 0 },
    boat:    { hp: 7, speed: 10, score: 260, radius: 2.0,  air: false, color: 0x405a72, fire: 2.4 },
    turret:  { hp: 5, speed: 0,  score: 160, radius: 1.4,  air: false, color: 0x777d82, fire: 1.5 },
    radar:   { hp: 6, speed: 7,  score: 280, radius: 1.6,  air: false, color: 0xa8b4bd, fire: 0 },
    train:   { hp: 18, speed: 13, score: 700, radius: 2.6, air: false, color: 0x7d3b3b, fire: 1.6 },
    balloon: { hp: 3, speed: 6,  score: 130, radius: 1.5,  air: true, color: 0xd45b5b, fire: 0 }
  };

  var BOSS = {
    heavy: { hp: 170, score: 5000, color: 0x50565e, name: 'boss_heavy' },
    tank:  { hp: 210, score: 6000, color: 0x6b4b36, name: 'boss_tank' },
    heli:  { hp: 160, score: 6200, color: 0x3f5c4a, name: 'boss_heli' },
    ship:  { hp: 240, score: 7500, color: 0x3f5870, name: 'boss_ship' },
    fort:  { hp: 280, score: 8500, color: 0x6c5b83, name: 'boss_fort' },
    omega: { hp: 340, score: 12000, color: 0x7c3450, name: 'boss_omega' }
  };

  function stage(num, names, theme, sky, fog, ground, speed, boss, waves) {
    return {
      num: num, names: names, theme: theme, sky: sky, fog: fog, ground: ground,
      speed: speed * (1 + (num - 1) * 0.018), boss: boss, waves: waves
    };
  }

  var STAGES = [
    stage(1, { ja: '緑の平原', en: 'Verdant Plains', zh: '翠绿平原', es: 'Llanuras Verdes', ko: '푸른 평원' },
      'plains', 0x86bfe8, 0xa8d0e6, 0x6fa356, 34, 'heavy', [
        W(1.4, [G('fighter', 5, { formation: 'vee' })]),
        W(1.6, [G('fighter', 4, { formation: 'line', alt: 13 }), G('drone', 4, { formation: 'wave', alt: 9 })]),
        W(1.8, [G('aa', 3), G('tank', 2)]),
        W(1.8, [G('bomber', 2, { alt: 15 }), G('fighter', 4, { formation: 'vee' })])
      ]),
    stage(2, { ja: '砂漠の砂丘', en: 'Desert Dunes', zh: '沙漠沙丘', es: 'Dunas del Desierto', ko: '사막 모래언덕' },
      'desert', 0xe8c98f, 0xdfc494, 0xd1a765, 37, 'tank', [
        W(1.4, [G('apc', 4), G('fighter', 3, { alt: 11 })]),
        W(1.6, [G('tank', 4), G('aa', 2)]),
        W(1.7, [G('fighter', 6, { formation: 'wave' }), G('balloon', 2, { alt: 17 })]),
        W(1.8, [G('truck', 3), G('bomber', 2, { alt: 14 })])
      ]),
    stage(3, { ja: '海岸戦線', en: 'Coastal Frontier', zh: '海岸战线', es: 'Frente Costero', ko: '해안 전선' },
      'coast', 0x8fd0e2, 0xa9d9e4, 0x4f9f9c, 39, 'ship', [
        W(1.4, [G('boat', 3), G('fighter', 4, { formation: 'vee' })]),
        W(1.7, [G('drone', 6, { formation: 'wave' }), G('boat', 2)]),
        W(1.8, [G('heli', 3, { alt: 12 }), G('aa', 3)]),
        W(1.8, [G('bomber', 3, { alt: 15 }), G('boat', 2)])
      ]),
    stage(4, { ja: 'ネオンシティ', en: 'Neon City', zh: '霓虹都市', es: 'Ciudad Neón', ko: '네온 시티' },
      'city', 0x202a4a, 0x2b3559, 0x2c3346, 40, 'heli', [
        W(1.3, [G('fighter', 6, { formation: 'vee' }), G('drone', 4)]),
        W(1.6, [G('turret', 4), G('heli', 2, { alt: 12 })]),
        W(1.7, [G('apc', 5), G('fighter', 4, { formation: 'line' })]),
        W(1.8, [G('radar', 2), G('bomber', 3, { alt: 16 })])
      ]),
    stage(5, { ja: '白銀の雪原', en: 'Silver Snowfield', zh: '银白雪原', es: 'Campo de Nieve', ko: '은빛 설원' },
      'snow', 0xa8c8dd, 0xbcd6e5, 0xd8e6ec, 42, 'fort', [
        W(1.4, [G('tank', 4), G('fighter', 4, { formation: 'vee' })]),
        W(1.6, [G('truck', 3), G('drone', 5, { formation: 'wave' })]),
        W(1.7, [G('aa', 4), G('heli', 3, { alt: 11 })]),
        W(1.8, [G('balloon', 3, { alt: 17 }), G('bomber', 3, { alt: 14 })])
      ]),
    stage(6, { ja: '峡谷突破', en: 'Canyon Run', zh: '峡谷突破', es: 'Paso del Cañón', ko: '협곡 돌파' },
      'canyon', 0xe4a878, 0xd69a72, 0xa9603d, 43, 'heavy', [
        W(1.3, [G('apc', 5), G('turret', 3)]),
        W(1.6, [G('fighter', 7, { formation: 'wave' }), G('balloon', 2)]),
        W(1.7, [G('tank', 5), G('truck', 2)]),
        W(1.8, [G('bomber', 4, { alt: 15 }), G('aa', 3)])
      ]),
    stage(7, { ja: '火山帯', en: 'Volcanic Belt', zh: '火山地带', es: 'Cinturón Volcánico', ko: '화산 지대' },
      'volcano', 0x50363a, 0x5d4142, 0x4b3630, 45, 'tank', [
        W(1.3, [G('turret', 5), G('drone', 5)]),
        W(1.6, [G('train', 1), G('fighter', 4, { formation: 'vee' })]),
        W(1.7, [G('heli', 4, { alt: 12 }), G('aa', 3)]),
        W(1.8, [G('bomber', 4, { alt: 16 }), G('truck', 3)])
      ]),
    stage(8, { ja: '密林の上空', en: 'Jungle Canopy', zh: '丛林上空', es: 'Selva Tropical', ko: '정글 상공' },
      'jungle', 0x8fc2a8, 0xa7cdb6, 0x3f7747, 46, 'heli', [
        W(1.3, [G('drone', 8, { formation: 'wave' }), G('balloon', 2)]),
        W(1.6, [G('radar', 2), G('apc', 4)]),
        W(1.7, [G('fighter', 6, { formation: 'vee' }), G('turret', 3)]),
        W(1.8, [G('heli', 4, { alt: 11 }), G('bomber', 3)])
      ]),
    stage(9, { ja: '極氷の島', en: 'Polar Ice Cap', zh: '极冰之岛', es: 'Casquete Polar', ko: '극지 빙하' },
      'ice', 0xaedbe8, 0xc3e2ec, 0xb9d9e2, 47, 'ship', [
        W(1.3, [G('boat', 4), G('fighter', 5, { formation: 'vee' })]),
        W(1.6, [G('train', 1), G('drone', 5)]),
        W(1.7, [G('tank', 5), G('heli', 3)]),
        W(1.8, [G('bomber', 4), G('truck', 3)])
      ]),
    stage(10, { ja: '軍事基地', en: 'Military Base', zh: '军事基地', es: 'Base Militar', ko: '군사 기지' },
      'base', 0x9aa9b6, 0xaab8c2, 0x69747b, 49, 'fort', [
        W(1.2, [G('aa', 5), G('turret', 4)]),
        W(1.5, [G('train', 1), G('fighter', 6, { formation: 'wave' })]),
        W(1.6, [G('tank', 6), G('truck', 4)]),
        W(1.7, [G('radar', 3), G('heli', 4)]),
        W(1.8, [G('bomber', 5), G('drone', 6)])
      ]),
    stage(11, { ja: '廃墟都市', en: 'Ruined Metropolis', zh: '废墟都市', es: 'Metrópolis en Ruinas', ko: '폐허 도시' },
      'ruins', 0x5b5b64, 0x6b6b72, 0x55545a, 50, 'omega', [
        W(1.2, [G('fighter', 8, { formation: 'wave' }), G('turret', 4)]),
        W(1.5, [G('train', 1), G('apc', 5)]),
        W(1.6, [G('heli', 5), G('aa', 4)]),
        W(1.7, [G('radar', 3), G('truck', 4)]),
        W(1.8, [G('bomber', 5), G('drone', 7)])
      ]),
    stage(12, { ja: '最終決戦', en: 'Final Showdown', zh: '最终决战', es: 'Enfrentamiento Final', ko: '최종 결전' },
      'final', 0xd2765a, 0xa45f52, 0x644744, 52, 'omega', [
        W(1.2, [G('fighter', 6, { formation: 'vee' }), G('tank', 4)]),
        W(1.4, [G('train', 1), G('heli', 4)]),
        W(1.5, [G('boat', 3), G('bomber', 4)]),
        W(1.6, [G('radar', 3), G('drone', 8)]),
        W(1.7, [G('turret', 5), G('truck', 4)]),
        W(1.8, [G('bomber', 6), G('fighter', 6)])
      ])
  ];

  window.DATA = {
    ENEMY: ENEMY,
    BOSS: BOSS,
    STAGES: STAGES,
    stageName: function (i, lang) {
      var s = STAGES[Math.max(0, Math.min(STAGES.length - 1, i))];
      return (s.names[lang] || s.names.en) + ' / ' + s.names.en;
    },
    enemyName: function (type, lang) {
      var k = 'enemy_' + type;
      var t = window.I18N ? window.I18N.t(k) : type;
      return t;
    },
    bossName: function (id) {
      return window.I18N ? window.I18N.t('boss_' + id) : id;
    }
  };
})();
