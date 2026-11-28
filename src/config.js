// Game constants, upgrades and mission data.

export const WORLD_W = 3200;
// Three depth lanes: far (0), middle (1), near (2). s = size scale, y = feet line.
export const LANES = [
  { s: 0.6, y: 660 },
  { s: 0.8, y: 735 },
  { s: 1.0, y: 815 },
];
export const LANE_DIST = [300, 225, 180]; // metres (before mission rangeMul)

export const UPGRADES = {
  zoom:       { name: 'Дурбин (зум)',      desc: 'Зуми ҳадди аксар +1x',                     max: 4, cost: l => 250 * (l + 1) },
  steady:     { name: 'Нафас нигоҳ доштан', desc: 'Нафасро 0.8 сония зиёдтар нигоҳ медоред',  max: 5, cost: l => 200 * (l + 1) },
  mag:        { name: 'Магазин',            desc: '+1 тир дар магазин',                       max: 3, cost: l => 300 * (l + 1) },
  reload:     { name: 'Пур кардани зуд',    desc: 'Тирро зудтар пур мекунед',                 max: 4, cost: l => 220 * (l + 1) },
  suppressor: { name: 'Садохомӯшкун',       desc: 'Овози тир камтар паҳн мешавад',            max: 2, cost: l => 500 * (l + 1) },
};

// Every on-screen text is Tajik (Cyrillic).
export const TXT = {
  sub: 'Як тир. Як ҳадаф. Бе шоҳид.',
  play: 'ОҒОЗИ БОЗӢ', missions: 'СУПОРИШҲО', upgrades: 'БЕҲТАРКУНӢ', how: 'ДАСТУРАМАЛ', back: 'БОЗГАШТ', go: 'ОҒОЗ',
  locked: 'Баста: аввал супориши пештараро анҷом диҳед', reward: 'Мукофот', start: 'ОҒОЗИ СУПОРИШ',
  time: 'Вақт', ammo: 'Тир', wind: 'Бод', noCiv: 'Ба аҳолии осоишта осеб нарасонед',
  paused: 'ВАҚФА', resume: 'ИДОМА', restart: 'АЗ НАВ', quit: 'БАРОМАДАН',
  done: 'СУПОРИШ ИҶРО ШУД', failed: 'СУПОРИШ НОКОМ ШУД', next: 'СУПОРИШИ НАВБАТӢ', replay: 'БОР ДИГАР', retry: 'БОЗ КӮШИШ КУНЕД', menu: 'МЕНЮ',
  rifle: 'МИЛТИҚ', listen: 'ШУНИДАН', pick: 'ИНТИХОБ', picked: 'ИНТИХОБ ШУД',
  shots: 'Тирҳо', heads: 'Зарбаи сар', secs: 'сония', par: 'мақсад',
  targets: 'Ҳадафҳо', detect: 'ОШКОРШАВӢ', windHud: 'БОД', reloading: 'ПУР КАРДАН', radio: 'Марказ',
  find: 'Ҳадафи нишондодашударо ёбед',
  r: {
    done: 'Ҳадаф нест карда шуд', compromised: 'Мавқеъ фош шуд', time: 'Вақт тамом шуд', ammo: 'Тир тамом шуд',
    escaped: 'Ҳадаф гурехт', civ: 'Шахси бегуноҳ кушта шуд',
  },
  t: {
    head: 'Зарбаи сар! Ҳадаф афтод', heart: 'Ба дил расид!', neck: 'Ба гардан расид, ҳадаф суқут мекунад', lung: 'Ба сина расид, нафас танг шуд',
    belly: 'Ба шикам расид, хун меравад', groin: 'Ба қисми поёни тана расид', thigh: 'Ба рон расид, ҳадаф афтод',
    shin: 'Ба соқи по расид, ланг шуд', upperArm: 'Ба бозу расид', forearm: 'Ба соид расид',
    armor: 'Зиреҳ! Боз бизанед', cover: 'Парда дод', alarm: 'Посбонон ҳушдор доданд!', civ: 'Шахси бегуноҳ осеб дид!', dead: 'Ҳадаф мурд', down: 'Ҳадаф афтода, хун меравад',
  },
  howList: [
    ['Нишон гирифтан', 'Бо ангушт кашед (ё WASD / тирчаҳо). Дурбин ҳамон тарафе ки шумо кашед ҳаракат мекунад.'],
    ['Зум', 'Тугмаҳои ＋ / －, чархи муш ё Q / E.'],
    ['Нафас нигоҳ доштан', 'Тугмаи мавҷро нигоҳ доред (ё Shift). Дурбин устувор мешавад, аммо нафас тамом мешавад.'],
    ['Тир задан', 'Тугмаи ◎ ё Space. Тир то ҳадаф вақт мегирад, ҳадафи ҳаракаткунандаро каме пештар нишон гиред. Пур кардан: ⟳ ё R.'],
    ['Масофа ва бод', 'Масофа то он чизе ки зери нишон аст дар чапи дурбин менависад. Бод тирро ба паҳлӯ, масофа ба поён мекашад.'],
    ['Ҷои зарба муҳим аст', 'Сар ва дил: марги фаврӣ. Гардан ва сина: зуд мемирад. Шикам: захм, хун оҳиста меравад, фарёд мекунад. Ҷои ҷинсӣ: ё мемирад, ё аз дард печ мехӯрад. Рон: меафтад. Соқи по: ланг мешавад. Бозу ва соид: даст меафтад, аммо намемирад. Зиреҳпӯш: аввалин зарба ба тана кор намекунад.'],
    ['Ошкоршавӣ', 'Посбононе, ки куштан ё фарёдро бинанд ва шунаванд, ҳушдор медиҳанд. Агар шкала ба 100% расад, супориш ноком мешавад. Садохомӯшкун кӯмак мекунад. Дар баъзе супоришҳо куштани шахси бегуноҳ шикаст аст.'],
  ],
};

export const RIFLES = [
  { id: 'bolt',  name: 'Классикӣ .308',  desc: 'Тири тез ва аниқ. Овоз: «тақ» ва «бум» бо акси садо.', cool: 1.1, recoil: 120, sup: false },
  { id: 'heavy', name: 'Калибри .50',    desc: 'Овози хеле баланд ва акси садои дароз. Баргардонӣ қавӣ, байни тирҳо дертар.', cool: 1.6, recoil: 190, sup: false },
  { id: 'svd',   name: 'Нимавтомат',     desc: 'Зуд тир мезанад. Овози тез ва кӯтоҳ.', cool: 0.65, recoil: 80, sup: false },
  { id: 'sub',   name: 'Садохомӯш',      desc: 'Садохомӯшкуни дарунсохт. Овоз кам, дар ҳамон вақт тирҳо суст.', cool: 1.25, recoil: 90, sup: true },
];

export function calcStats(up, rifleId = 'bolt') {
  const rifle = RIFLES.find(r => r.id === rifleId) || RIFLES[0];
  const sup = Math.min(2, up.suppressor + (rifle.sup ? 2 : 0));
  return {
    maxZoom: 6 + up.zoom,
    breath: 3.2 + 0.8 * up.steady,
    mag: 3 + up.mag,
    reload: 2.4 - 0.3 * up.reload,
    witnessR: [1100, 700, 400][sup],
    noiseR: [520, 260, 0][sup],
    suppressed: sup > 0,
    muffled: up.suppressor > 0 && !rifle.sup,   // an add-on suppressor on a normal rifle
    rifle: rifle.id, cool: rifle.cool, recoil: rifle.recoil,
  };
}

const P = (t, lane, x, path, o = {}) => ({ t, lane, x, path, ...o });
const C = (type, lane, x, o = {}) => ({ type, lane, x, ...o });

export const MISSIONS = [
  {
    id: 1, name: 'Тамоси аввал', district: 'bazaar', theme: 'day', seed: 11, wind: 0, rangeMul: 1,
    time: 150, ammo: 5, par: 2, parTime: 90, reward: 400, noCivilian: false,
    story: 'Агент X, ин Марказ. Шаҳр ором аст, аммо ҳуҷҷатҳои махфӣ ба дасти душман меафтанд. Дар Бозори Сабзи Душанбе чашм ба роҳ бошед.',
    brief: 'Қосид бо ҳуҷҷатҳои дуздидашуда аз бозор мегузарад. Ӯ костюми сиёҳ, галстуки сурх, кулоҳ ва портфел дорад. Як тир, бе садо.',
    people: [
      P('target', 1, 1000, [900, 1500], { speed: 38 }),
      P('civilian', 2, 500, [300, 800]),
      P('civilian', 2, 2000, [1800, 2300]),
      P('civilian', 0, 2100, [1900, 2400]),
      P('civilian', 1, 1900, [1700, 2100]),
    ],
    covers: [
      C('car', 1, 1250, { front: true, color: '#b23a3a' }),
      C('van', 2, 760, { front: true, color: '#e6e6df' }),
      C('stall', 2, 1650, { front: true, awn: '#c0392b', fruit: 0 }),
      C('crate', 2, 1500, { front: true, fruit: 1 }),
      C('tapchan', 0, 2250, { front: true }),
      C('wall', 0, 1200),
    ],
  },
  {
    id: 2, name: 'Хиёбони Рӯдакӣ', district: 'center', theme: 'dusk', seed: 22, wind: 1.5, rangeMul: 1.1,
    time: 150, ammo: 6, par: 3, parTime: 100, reward: 650, noCivilian: true,
    story: 'Агент X, Марказ. Хиёбони Рӯдакӣ бегоҳӣ ором мешавад. Ҳадаф назди Қасри Миллат пайдо мешавад. Бе ҳушдор ва бе шоҳид.',
    brief: 'Савдогари силоҳ бо ду посбонаш вомехӯрад. Агар посбонон куштанро бубинанд, ҳушдор медиҳанд. Ба аҳолии осоишта осеб нарасонед.',
    people: [
      P('target', 0, 1700, [1500, 1900], { speed: 30 }),
      P('guard', 0, 1450, null),
      P('guard', 1, 1800, [1700, 1950], { speed: 30 }),
      P('civilian', 2, 700, [500, 1000]),
      P('civilian', 2, 1700, [1500, 2000]),
      P('civilian', 1, 900, [700, 1200]),
    ],
    covers: [
      C('van', 0, 1650, { front: true, color: '#3b5b8c' }),
      C('car', 1, 1300, { front: true, color: '#d4b14a', taxi: true }),
      C('wall', 2, 2500),
      C('crate', 1, 2000, { front: true, fruit: 2 }),
    ],
  },
  {
    id: 3, name: 'Шаби бозор', district: 'bazaar', theme: 'night', seed: 33, wind: 2, rangeMul: 1.2,
    time: 180, ammo: 8, par: 4, parTime: 130, reward: 900, noCivilian: true,
    story: 'Шаб фаро расид. Дар бозор ду нафар молҳои ғайриқонунӣ мефурӯшанд. Эҳтиёт шавед: посбони зиреҳпӯш ҳам ҳаст.',
    brief: 'Ду қочоқчӣ дар бозори шабона мегарданд. Посбони зиреҳпӯш ба тана ду зарба ё ба сар як зарба мехоҳад.',
    people: [
      P('target', 1, 800, [700, 1000], { speed: 28 }),
      P('target', 0, 2300, [2200, 2500], { speed: 26 }),
      P('heavy', 1, 2200, null),
      P('guard', 2, 1500, [1300, 1700], { speed: 30 }),
      P('guard', 0, 1000, null),
      P('civilian', 2, 600, [400, 900]),
      P('civilian', 2, 2300, [2100, 2600]),
      P('civilian', 1, 1500, [1400, 1900]),
      P('civilian', 0, 1700, [1600, 2000]),
    ],
    covers: [
      C('van', 1, 900, { front: true, color: '#7a7a82' }),
      C('car', 0, 2350, { front: true, color: '#8a2d2d' }),
      C('stall', 2, 1100, { front: true, awn: '#1f8a70', fruit: 2 }),
      C('crate', 1, 2000, { front: true, fruit: 0 }),
      C('wall', 0, 1500),
    ],
  },
  {
    id: 4, name: 'Дараи Варзоб', district: 'gorge', theme: 'day', seed: 44, wind: 3, rangeMul: 1.7,
    time: 180, ammo: 7, par: 4, parTime: 140, reward: 1200, noCivilian: false,
    story: 'Ин дафъа ҳадафҳо дур ҳастанд. Дар дара шамоли кӯҳӣ мевазад. Дурбинро ба бод мутобиқ кунед.',
    brief: 'Масофаи дур, бодҳои қавӣ. Се харидор дар дараи Варзоб созишнома мебанданд. Бодро ҳисоб кунед ва нафасатонро нигоҳ доред.',
    people: [
      P('target', 0, 700, [600, 900], { speed: 24 }),
      P('target', 0, 1700, [1550, 1850], { speed: 24 }),
      P('target', 1, 2500, [2400, 2700], { speed: 26 }),
      P('guard', 0, 1900, null),
      P('guard', 1, 900, [800, 1100], { speed: 28 }),
      P('civilian', 2, 1300, [1100, 1600]),
      P('civilian', 1, 1500, [1300, 1800]),
    ],
    covers: [
      C('van', 0, 800, { front: true, color: '#c9b36a' }),
      C('crate', 0, 1700, { front: true, fruit: 1 }),
      C('tapchan', 1, 2550, { front: true }),
      C('wall', 1, 1200),
    ],
  },
  {
    id: 5, name: 'Шартномаи охирин', district: 'center', theme: 'night', seed: 55, wind: -3, rangeMul: 1.5,
    time: 200, ammo: 8, par: 5, parTime: 150, reward: 2000, noCivilian: true,
    story: 'Охирин супориш, Агент X. Сардор ҳамаро аз қафо идора мекунад. Ин хотимаи кор аст.',
    brief: 'Сардор ва посбонони зиреҳпӯшаш. Ҳамаи нишондодашудагонро нест кунед. Агар ҳушдор шавад, сардор мегурезад.',
    people: [
      P('target', 0, 1600, [1450, 1800], { speed: 22 }),
      P('heavy', 0, 1350, null, { obj: true }),
      P('heavy', 1, 2000, [1900, 2150], { speed: 26, obj: true }),
      P('heavy', 1, 1000, null, { obj: true }),
      P('guard', 2, 600, [400, 900], { speed: 30 }),
      P('civilian', 2, 1700, [1500, 2000]),
      P('civilian', 1, 1500, [1400, 1700]),
    ],
    covers: [
      C('van', 0, 1500, { front: true, color: '#26262c' }),
      C('car', 1, 2050, { front: true, color: '#5b2d8a' }),
      C('stall', 1, 1050, { front: true, awn: '#d68910', fruit: 0 }),
      C('wall', 2, 2400),
    ],
  },
];

export const defaultSave = () => ({
  money: 0,
  stars: {},
  up: { zoom: 0, steady: 0, mag: 0, reload: 0, suppressor: 0 },
  rifle: 'bolt',
});
