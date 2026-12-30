/* The exercise bank and the ready-made sets.
   Rule: names and wording follow the source. If a source is a named set, add it to READY_SETS too,
   with the source's order, sets and reps. New ready sets appear in the app by themselves.
   who and scene: a person and a colour set from character.js. One pass through steps = one repetition.
   parts: an exercise done in turns (right hand, then left hand). Each part gets the full number of reps. */

const CROSSED = { L: { e: [132, 252], h: [211, 210], a: -34 }, R: { e: [268, 252], h: [189, 210], a: -146 } };
const PRESS = [{ pose: 'press', move: 500, hold: 2000 }, { pose: 'rest', move: 500, hold: 300 }];
const STRETCH = [{ pose: 'stretch', move: 1100, hold: 2200 }, { pose: 'start', move: 1000, hold: 200 }];

// Lying on the back (head at the left before mirroring) and on hands and knees (head at the right).
const BACK = { spine: [[230, 322], [172, 324], [116, 323], [92, 321]], head: { tilt: 11 },
  L: { e: [186, 338], h: [258, 341], a: 0 }, R: { e: [190, 332], h: [264, 335], a: 0 } };
const BENT = { legL: { k: [296, 224], f: [332, 338], t: [369, 344] }, legR: { k: [306, 222], f: [344, 334], t: [380, 341] } };
const FOURS = { spine: [[120, 214], [178, 207], [236, 197], [262, 189]], head: { tilt: 20 },
  L: { e: [248, 268], h: [240, 339], a: 0 }, R: { e: [262, 264], h: [260, 333], a: 0 },
  legL: { k: [118, 331], f: [-6, 338], t: [-42, 344] }, legR: { k: [132, 326], f: [8, 333], t: [-28, 339] } };
const SECS = n => ({ sets: 1, mode: 'secs', amount: n });

window.BANK = [
  {
    id: 'neck-half-circle', who: 'mina', scene: 'night',
    name: 'نیم‌دایره با چانه، از شانه تا شانه',
    area: 'گردن', view: 'front', cover: 'left', flipL: true, flipR: false,
    how: ['دست‌ها را روی سینه بگذارید.', 'چانه را به سمت شانه ببرید.', 'یک نیم‌دایره به سمت شانه مقابل بکشید.'],
    poses: {
      left: { ...CROSSED, head: { yaw: -1, pitch: .5, tilt: -9 } },
      down: { ...CROSSED, head: { yaw: 0, pitch: 1.1, tilt: 0 } },
      right: { ...CROSSED, head: { yaw: 1, pitch: .5, tilt: 9 } }
    },
    steps: [
      { pose: 'down', move: 900, hold: 0 }, { pose: 'right', move: 900, hold: 700 },
      { pose: 'down', move: 900, hold: 0 }, { pose: 'left', move: 900, hold: 700 }
    ]
  },
  {
    id: 'neck-side-press', who: 'omid', scene: 'sea',
    name: 'فشار سر و دست به هم، از پهلو',
    area: 'گردن', view: 'front', cover: 'press',
    how: ['دست را کنار سر بگذارید.', 'سر و دست را در جهت مخالف به هم فشار دهید.', 'در هر دو جهت انجام دهید.'],
    poses: {
      rest: { L: { e: [84, 160], h: [149, 125], a: -68 } },
      press: { L: { e: [86, 159], h: [151, 125], a: -68 }, head: { tilt: -3 }, force: 1 }
    },
    arrows: [{ x: 134, y: 88, deg: 0 }, { x: 240, y: 98, deg: 180 }],
    parts: [{ label: 'دست راست', steps: PRESS }, { label: 'دست چپ', steps: PRESS, mirror: true }]
  },
  {
    id: 'neck-back-front-press', who: 'mina', scene: 'honey',
    name: 'فشار سر و دست به هم، از پشت و روبه‌رو',
    area: 'گردن', view: 'side', cover: 'back', flipL: true,
    how: ['دست‌ها را پشت سر بگذارید و سر و دست را به هم فشار دهید.', 'همین کار را در خلاف جهت، از روبه‌رو، انجام دهید.'],
    poses: {
      backRest: { L: { e: [236, 146], h: [178, 125], a: -140 } },
      back: { L: { e: [236, 146], h: [178, 125], a: -140 }, head: { dx: -3 }, force: 1 },
      frontRest: { L: { e: [260, 186], h: [239, 121], a: -118 } },
      front: { L: { e: [260, 186], h: [239, 121], a: -118 }, head: { dx: 3 }, force: 1 }
    },
    parts: [
      { label: 'از پشت', arrows: [{ x: 132, y: 97, deg: 0 }, { x: 244, y: 93, deg: 180 }],
        steps: [{ pose: 'back', move: 500, hold: 2000 }, { pose: 'backRest', move: 500, hold: 300 }] },
      { label: 'از روبه‌رو', arrows: [{ x: 274, y: 90, deg: 180 }, { x: 140, y: 97, deg: 0 }],
        steps: [{ pose: 'front', move: 500, hold: 2000 }, { pose: 'frontRest', move: 500, hold: 300 }] }
    ]
  },
  {
    id: 'neck-side-stretch', who: 'mina', scene: 'sea',
    name: 'کشش سر به سمت مقابل با دست باز',
    area: 'گردن', view: 'front', cover: 'stretch',
    how: ['با یک دست، سر را به سمت مقابل بکشید.', 'دست دیگر را باز کنید، انگشت‌ها به سمت پایین.', 'نگه دارید.'],
    poses: {
      start: { L: { e: [110, 112], h: [166, 60], a: 12 }, R: { e: [314, 186], h: [366, 190], a: 62 } },
      stretch: { L: { e: [92, 128], h: [138, 74], a: 2 }, R: { e: [314, 182], h: [368, 184], a: 84 }, head: { tilt: -30 } }
    },
    parts: [{ label: 'دست راست', steps: STRETCH }, { label: 'دست چپ', steps: STRETCH, mirror: true }]
  },
  {
    id: 'neck-chin-tuck', who: 'bahram', scene: 'sage',
    name: 'عقب و جلو بردن گردن با انگشت روی چانه',
    area: 'گردن', view: 'side', cover: 'front', point: true,
    how: ['انگشت را روی چانه بگذارید.', 'شانه بالا نیاید و پشت صاف باشد.', 'گردن را عقب ببرید و قفل کنید، بعد جلو بیاورید.'],
    poses: {
      front: { L: { e: [214, 256], h: [235, 189], a: -98 }, head: { dx: 13 } },
      back: { L: { e: [214, 256], h: [235, 189], a: -98 }, head: { dx: -12 }, force: 1 }
    },
    arrows: [{ x: 246, y: 96, deg: 180, steady: true }],
    steps: [{ pose: 'back', move: 900, hold: 1300 }, { pose: 'front', move: 900, hold: 500 }]
  },

  /* Source: «حرکات کششی برای کاهش استرس و انعطاف پذیری بدن». English names are on its screen (en).
     The step times add up to the repeat time measured in the video. */
  {
    id: 'pelvic-tilt', who: 'kaveh', scene: 'night', name: 'چرخش لگن', en: 'Pelvic Tilt', area: 'کمر و شکم', dose: SECS(30),
    view: 'side', fit: [.86, 185, 283], mirror: true, cover: 'press',
    how: ['به پشت بخوابید، زانوها خم و کف پاها روی زمین.', 'گودی کمر را آرام به زمین فشار دهید تا لگن کمی بچرخد.', 'رها کنید و تکرار کنید.'],
    poses: {
      rest: { ...BACK, ...BENT, spine: [[230, 325], [172, 313], [116, 323], [92, 321]] },
      press: { ...BACK, ...BENT, spine: [[232, 312], [172, 327], [116, 323], [92, 321]], force: 1 }
    },
    arrows: [{ x: 172, y: 284, deg: 90 }],
    steps: [{ pose: 'press', move: 900, hold: 1000 }, { pose: 'rest', move: 900, hold: 1000 }]
  },
  {
    id: 'butterfly', who: 'zari', scene: 'clay', name: 'پروانه', en: 'Butterfly', area: 'کمر و شکم', dose: SECS(30),
    view: 'top', fit: [.9, 252, 90], cover: 'open',
    how: ['به پشت بخوابید و زانوها را خم کنید.', 'زانوها را آرام به دو طرف باز کنید، کف پاها به هم.', 'زانوها را دوباره به هم نزدیک کنید.'],
    poses: {
      closed: { L: { e: [110, 240], h: [70, 300], a: 118 }, R: { e: [290, 240], h: [330, 300], a: 62 }, legL: { k: [181, 370], f: [184, 410], t: [184, 440] }, legR: { k: [219, 370], f: [216, 410], t: [216, 440] } },
      open: { L: { e: [110, 240], h: [70, 300], a: 118 }, R: { e: [290, 240], h: [330, 300], a: 62 }, legL: { k: [94, 350], f: [184, 412], t: [190, 440] }, legR: { k: [306, 350], f: [216, 412], t: [210, 440] } }
    },
    steps: [{ pose: 'open', move: 1100, hold: 900 }, { pose: 'closed', move: 1100, hold: 900 }]
  },
  {
    id: 'leg-marches', who: 'omid', scene: 'sage', name: 'بالا آوردن نوبتی پاها', en: 'Leg Marches', area: 'کمر و شکم', dose: SECS(30),
    view: 'side', fit: [.83, 197, 283], mirror: true, cover: 'near',
    how: ['به پشت بخوابید، زانوها خم و کف پاها روی زمین.', 'یک پا را با زانوی خم بالا بیاورید.', 'آرام پایین بگذارید و با پای دیگر تکرار کنید.'],
    poses: (() => {
      const down = { legL: { k: [303, 230], f: [360, 338], t: [396, 344] }, legR: { k: [313, 228], f: [372, 334], t: [407, 340] } };
      return {
        down: { ...BACK, ...down },
        near: { ...BACK, ...down, legL: { k: [246, 206], f: [350, 272], t: [386, 262] } },
        far: { ...BACK, ...down, legR: { k: [254, 204], f: [358, 268], t: [394, 258] } }
      };
    })(),
    steps: [{ pose: 'near', move: 900, hold: 700 }, { pose: 'down', move: 900, hold: 500 }, { pose: 'far', move: 900, hold: 700 }, { pose: 'down', move: 900, hold: 500 }]
  },
  {
    id: 'supine-wipers', who: 'parvin', scene: 'night', name: 'برف‌پاک‌کن با زانوها', en: 'Windshield Supine Wipers', area: 'کمر و شکم', dose: SECS(35),
    view: 'top', fit: [.76, 252, -90], cover: 'one',
    how: ['به پشت بخوابید، دست‌ها باز و زانوها خم.', 'هر دو زانو را آرام به یک طرف پایین ببرید.', 'به وسط برگردید و به طرف دیگر بروید.'],
    poses: (() => {
      const arms = { L: { e: [82, 200], h: [12, 190], a: 184 }, R: { e: [318, 200], h: [388, 190], a: -4 } };
      const L = [168, 412], R = [232, 412];
      return {
        mid: { ...arms, legL: { k: [178, 370], f: L, t: [164, 442] }, legR: { k: [222, 370], f: R, t: [236, 442] } },
        one: { ...arms, legL: { k: [90, 342], f: L, t: [146, 436] }, legR: { k: [138, 372], f: R, t: [212, 440] } },
        two: { ...arms, legL: { k: [262, 372], f: L, t: [188, 440] }, legR: { k: [310, 342], f: R, t: [254, 436] } }
      };
    })(),
    steps: [{ pose: 'one', move: 1300, hold: 900 }, { pose: 'mid', move: 1300, hold: 800 }, { pose: 'two', move: 1300, hold: 900 }, { pose: 'mid', move: 1300, hold: 800 }]
  },
  {
    id: 'abdominal-stretch', who: 'bahram', scene: 'honey', name: 'کشش شکم', en: 'Abdominal Stretch', area: 'کمر و شکم', dose: SECS(35),
    view: 'side', fit: [.7, 134, 272], mirror: true, cover: 'up',
    how: ['روی شکم دراز بکشید، دست‌ها جلوی بدن روی زمین.', 'با فشار دست‌ها سینه را آرام بالا بیاورید. لگن روی زمین بماند.', 'کمی نگه دارید و آرام پایین بیایید.'],
    poses: (() => {
      const legs = { legL: { k: [40, 331], f: [-84, 338], t: [-122, 343] }, legR: { k: [48, 328], f: [-74, 334], t: [-112, 339] } };
      return {
        low: { ...legs, spine: [[150, 319], [207, 313], [259, 292], [281, 280]], head: { tilt: 14 }, L: { e: [280, 332], h: [345, 339], a: 0 }, R: { e: [292, 328], h: [357, 334], a: 0 } },
        up: { ...legs, spine: [[150, 319], [203, 297], [233, 250], [242, 224]], head: { tilt: -4 }, L: { e: [284, 298], h: [345, 339], a: 0 }, R: { e: [296, 294], h: [357, 334], a: 0 } }
      };
    })(),
    steps: [{ pose: 'up', move: 1800, hold: 2600 }, { pose: 'low', move: 1800, hold: 2100 }]
  },
  {
    id: 'child-pose', who: 'zari', scene: 'sky', name: 'حالت کودک', en: 'Child Pose', area: 'کمر و شکم', dose: SECS(30),
    view: 'side', fit: [.8, 178, 285], mirror: true, cover: 'low',
    how: ['روی دست‌ها و زانوها قرار بگیرید، دست‌ها جلوتر از شانه.', 'سینه را آرام به سمت زمین ببرید، دست‌ها کشیده.', 'برگردید و تکرار کنید.'],
    poses: {
      high: { ...FOURS, spine: [[124, 211], [182, 203], [240, 209], [265, 217]], head: { tilt: 4 }, L: { e: [298, 277], h: [348, 338], a: 0 }, R: { e: [308, 272], h: [360, 333], a: 0 } },
      low: { ...FOURS, spine: [[110, 213], [157, 246], [208, 277], [233, 288]], head: { tilt: -2 }, L: { e: [283, 304], h: [348, 338], a: 0 }, R: { e: [293, 298], h: [360, 333], a: 0 } }
    },
    steps: [{ pose: 'low', move: 1200, hold: 900 }, { pose: 'high', move: 1200, hold: 900 }]
  },
  {
    id: 'belly-breathing', who: 'omid', scene: 'sea', name: 'تنفس شکمی', en: 'Belly Breathing', area: 'کمر و شکم', dose: SECS(35),
    view: 'side', fit: [.79, 160, 285], mirror: true, cover: 'in',
    how: ['روی دست‌ها و زانوها قرار بگیرید، پشت صاف.', 'با دم، شکم را رها کنید تا پایین بیاید.', 'با بازدم، شکم را به داخل بکشید.'],
    poses: { in: { ...FOURS, belly: 17, force: 1 }, out: { ...FOURS, belly: -5 } },
    arrows: [{ x: 178, y: 296, deg: 90, steady: true }],
    steps: [{ pose: 'in', move: 1300, hold: 400 }, { pose: 'out', move: 1300, hold: 400 }]
  },
  {
    id: 'cat-stretch', who: 'parvin', scene: 'sage', name: 'کشش گربه', en: 'Cat Stretch', area: 'کمر و شکم', dose: SECS(35),
    view: 'side', fit: [.79, 160, 285], mirror: true, cover: 'round',
    how: ['روی دست‌ها و زانوها قرار بگیرید.', 'پشت را مثل گربه گرد کنید و سر را پایین ببرید.', 'بعد کمر را آرام گود کنید و سر را بالا بیاورید.'],
    poses: {
      round: { ...FOURS, spine: [[122, 219], [174, 170], [232, 190], [257, 208]], head: { tilt: 14 } },
      sag: { ...FOURS, spine: [[120, 210], [178, 229], [236, 199], [259, 183]], head: { tilt: 8 } }
    },
    steps: [{ pose: 'round', move: 1450, hold: 500 }, { pose: 'sag', move: 1450, hold: 500 }]
  },
  {
    id: 'bird-dog', who: 'kaveh', scene: 'clay', name: 'پرنده‌سگ، دست و پای مخالف', en: 'Bird Dog', area: 'کمر و شکم', dose: SECS(35),
    view: 'side', fit: [.6, 142, 282], mirror: true, cover: 'one',
    how: ['روی دست‌ها و زانوها قرار بگیرید.', 'یک دست را به جلو و پای مخالف را به عقب بکشید.', 'برگردید و با دست و پای دیگر تکرار کنید.'],
    poses: {
      base: FOURS,
      one: { ...FOURS, R: { e: [320, 178], h: [394, 160], a: -12 }, legL: { k: [4, 205], f: [-120, 196], t: [-155, 206] } },
      two: { ...FOURS, L: { e: [320, 180], h: [394, 162], a: -12 }, legR: { k: [6, 201], f: [-118, 192], t: [-153, 202] } }
    },
    steps: [{ pose: 'one', move: 1500, hold: 1100 }, { pose: 'base', move: 1500, hold: 900 }, { pose: 'two', move: 1500, hold: 1100 }, { pose: 'base', move: 1500, hold: 900 }]
  },
  {
    id: 'dead-bug', who: 'mina', scene: 'sky', name: 'حشره مرده، دست و پای مخالف', en: 'Dead Bug', area: 'کمر و شکم', dose: SECS(35),
    view: 'side', fit: [.62, 203, 275], mirror: true, cover: 'one',
    how: ['به پشت بخوابید، دست‌ها رو به بالا و زانوها خم در هوا.', 'یک دست را بالای سر و پای مخالف را به جلو بکشید، نزدیک زمین.', 'برگردید و با دست و پای دیگر تکرار کنید.'],
    poses: (() => {
      const up = { ...BACK, L: { e: [112, 246], h: [114, 172], a: -90 }, R: { e: [126, 244], h: [128, 168], a: -90 },
        legL: { k: [238, 206], f: [360, 214], t: [374, 180] }, legR: { k: [250, 202], f: [372, 208], t: [386, 174] } };
      return {
        up,
        one: { ...up, R: { e: [38, 286], h: [-36, 268], a: -166 }, legL: { k: [346, 311], f: [470, 322], t: [482, 287] } },
        two: { ...up, L: { e: [36, 290], h: [-38, 272], a: -166 }, legR: { k: [348, 307], f: [472, 317], t: [484, 282] } }
      };
    })(),
    steps: [{ pose: 'one', move: 1400, hold: 1000 }, { pose: 'up', move: 1400, hold: 850 }, { pose: 'two', move: 1400, hold: 1000 }, { pose: 'up', move: 1400, hold: 850 }]
  }
];

window.READY_SETS = [
  {
    id: 'src-neck-pain-5',
    name: '۵ تمرین برای گردن درد',
    items: ['neck-half-circle', 'neck-side-press', 'neck-back-front-press', 'neck-side-stretch', 'neck-chin-tuck']
      .map(ex => ({ ex, sets: 2, mode: 'reps', amount: 15 }))
  },
  {
    id: 'src-stretch-stress-10',
    name: 'حرکات کششی برای کاهش استرس و انعطاف‌پذیری بدن',
    items: [['pelvic-tilt', 30], ['butterfly', 30], ['leg-marches', 30], ['supine-wipers', 35], ['abdominal-stretch', 35],
      ['child-pose', 30], ['belly-breathing', 35], ['cat-stretch', 35], ['bird-dog', 35], ['dead-bug', 35]]
      .map(([ex, secs]) => ({ ex, ...SECS(secs) }))
  }
];
