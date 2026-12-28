// Rekor bölümünün oyunları: kurallar ve hedefler. Oyun mantığı engine.js'de.
//
// move  : 'step' = karolar sen bastıkça ilerler, 'flow' = kendiliğinden akar
// metric: 'tiles' = çok olan iyi, 'time' = az olan iyi (saniye)
// medals: bronz, gümüş, altın sınırları
const ramp = (from, to, over) => (n) => from + (to - from) * (1 - Math.exp(-n / over));

export const MODES = [
  {
    id: 'sprint',
    name: 'Sprint',
    icon: 'flag',
    move: 'step',
    metric: 'time',
    goal: 50,
    short: '50 karo, en kısa süre',
    rules: ['50 karoyu olabildiğince hızlı bitir.', 'Süre ilk dokunuşla başlar.', 'Yanlış yere basarsan yanarsın.'],
    medals: [22, 15, 10],
  },
  {
    id: 'zaman',
    name: 'Zamana Karşı',
    icon: 'clock',
    move: 'step',
    metric: 'tiles',
    limit: 30,
    penalty: 2,
    short: '30 saniyede kaç karo?',
    rules: ['30 saniyede basabildiğin kadar karoya bas.', 'Karolar sen bastıkça ilerler.', 'Her yanlış basış 2 saniye götürür.'],
    medals: [60, 100, 140],
  },
  {
    id: 'hizlanan',
    name: 'Hızlanan',
    icon: 'bolt',
    move: 'flow',
    metric: 'tiles',
    speed: ramp(2.2, 7.6, 170),
    short: 'Gittikçe hızlanır',
    rules: ['Karolar kendiliğinden akar ve gittikçe hızlanır.', 'Karo kaçırırsan ya da yanlış yere basarsan yanarsın.'],
    medals: [50, 120, 220],
  },
  {
    id: 'nefes',
    name: 'Nefes Nefese',
    icon: 'wind',
    move: 'step',
    metric: 'tiles',
    limit: 10,
    stage: 25,
    stageLimit: (k) => Math.max(3.2, 10 * Math.pow(0.92, k)),
    penalty: 1,
    short: 'Süreyi yenile, durma',
    rules: ['25 karo bas, süre yenilensin.', 'Her turda verilen süre biraz kısalır.', 'Her yanlış basış 1 saniye götürür.'],
    medals: [75, 150, 250],
  },
  {
    id: 'tuzak',
    name: 'Tuzaklı',
    icon: 'trap',
    move: 'flow',
    metric: 'tiles',
    unit: 'puan',
    speed: ramp(2.1, 6, 200),
    traps: ramp(0.2, 0.55, 120),
    gold: 0.12,
    short: 'Kırmızıya basma!',
    rules: ['Çarpı işaretli kırmızı karolara sakın basma.', 'Yıldızlı altın karolar 2 puan.', 'Karo kaçırırsan da yanarsın.'],
    medals: [60, 130, 240],
  },
  {
    id: 'karanlik',
    name: 'Karanlık Sahne',
    icon: 'moon',
    move: 'flow',
    metric: 'tiles',
    speed: ramp(2, 5.4, 200),
    dark: true,
    short: 'Işıklar gidince ezberden',
    rules: ['Sahne ışıkları gidip gelir.', 'Işık sönmeden karoların yerini aklında tut.', 'Karo kaçırırsan ya da yanlış yere basarsan yanarsın.'],
    medals: [40, 90, 160],
  },
];

export const modeById = (id) => MODES.find((m) => m.id === id);
export const lowerIsBetter = (mode) => mode.metric === 'time';
export const isBetter = (mode, a, b) => b == null || (lowerIsBetter(mode) ? a < b : a > b);
/** 0-3: kaç madalya sınırı geçildi */
export const medalFor = (mode, value) =>
  value == null ? 0 : mode.medals.filter((m) => (lowerIsBetter(mode) ? value <= m : value >= m)).length;
