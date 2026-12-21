// Anadolu Turnesi: duraklar, mekânlar ve zorluk eğrisi.
// Sıra = turne rotası. Her durağın kilidi bir önceki durakta en az bir konser tamamlanınca açılır.
import { CITY_XY } from './turkeyMap.js';

const BASE_CITIES = [
  {
    id: 'mugla',
    name: 'Muğla',
    region: 'Ege',
    venue: 'kahvehane',
    songs: ['cokertme'],
    level: { mult: 0.8, chords: false, wide: true, label: 'Isınma' },
    fact: 'Çökertme, Bodrum ve Milas çevresinde ağızdan ağıza yayılarak bugüne ulaşmış anonim bir türküdür.',
  },
  {
    id: 'eskisehir',
    name: 'Eskişehir',
    region: 'İç Anadolu',
    venue: 'dugun',
    songs: ['odam-kirec'],
    level: { mult: 0.85, chords: false, wide: true, label: 'Kolay' },
    fact: 'Odam Kireç Tutmuyor, Eskişehir yöresine ait anonim bir türküdür. Ritmi 10/8\'lik aksaktır.',
  },
  {
    id: 'ankara',
    name: 'Ankara',
    region: 'İç Anadolu',
    venue: 'konservatuvar',
    songs: ['fur-elise', 'nese', 'prelude'],
    level: { mult: 0.9, chords: true, wide: false, label: 'Orta' },
    fact: 'Konservatuvar durağında klasik batı müziğinin en sevilen eserlerini seslendiriyorsun.',
  },
  {
    id: 'kastamonu',
    name: 'Kastamonu',
    region: 'Karadeniz',
    venue: 'meydan',
    songs: ['canakkale'],
    level: { mult: 1.0, chords: true, wide: false, label: 'Orta' },
    fact: 'Çanakkale İçinde, en bilinen ağıt türkülerimizden biridir. Nota kaynağında Kastamonu yöresi olarak geçer.',
  },
  {
    id: 'sivas',
    name: 'Sivas',
    region: 'İç Anadolu',
    venue: 'dugun',
    songs: ['aksam-olur'],
    level: { mult: 1.0, chords: true, wide: false, label: 'Orta' },
    fact: 'Akşam Olur Karanlığa Kalırsın, Sivas\'ın Divriği yöresine ait anonim bir türküdür. Ritmi 6/8\'liktir.',
  },
  {
    id: 'erzurum',
    name: 'Erzurum',
    region: 'Doğu Anadolu',
    venue: 'festival',
    songs: ['sari-gelin'],
    level: { mult: 1.0, chords: true, wide: false, label: 'Zor' },
    fact: 'Sarı Gelin, Erzurum yöresiyle özdeşleşmiş anonim bir türküdür. Ritmi 10/8\'lik aksaktır.',
  },
  {
    id: 'van',
    name: 'Van',
    region: 'Doğu Anadolu',
    venue: 'kahvehane',
    songs: ['o-yar-gelir'],
    level: { mult: 1.0, chords: true, wide: false, label: 'Zor' },
    fact: 'O Yâr Gelir, Van yöresine ait anonim bir türküdür. Bazı kaynaklar komşu Bitlis\'e de bağlar.',
  },
  {
    id: 'kahramanmaras',
    name: 'Kahramanmaraş',
    region: 'Akdeniz',
    venue: 'meydan',
    songs: ['cesmi-siyahim'],
    level: { mult: 1.05, chords: true, wide: false, label: 'Zor' },
    fact: 'İşte Gidiyorum Çeşmi Siyahım, Kahramanmaraş yöresine ait anonim bir türküdür. Çeşm-i siyah: kara göz.',
  },
  {
    id: 'istanbul',
    name: 'İstanbul',
    region: 'Marmara',
    venue: 'konser',
    songs: ['uskudar', 'turk-marsi', 'canon'],
    level: { mult: 1.05, chords: true, wide: false, label: 'Zor' },
    fact: "Üsküdar'a Gider İken (Kâtibim), İstanbul'un en bilinen halk ezgilerinden biridir.",
  },
];

// Büyük Final: tüm duraklar tamamlanınca İstanbul'da açılır.
export const FINAL = {
  id: 'final',
  cityId: 'istanbul',
  venue: 'konser',
  title: 'Büyük Final: Türküler Potpurisi',
  songs: ['cokertme', 'odam-kirec', 'canakkale', 'sari-gelin', 'uskudar'],
  level: { mult: 1.0, chords: true, wide: false, label: 'Final' },
};

// ---------------- Doğu Anadolu Turnesi ----------------
// Kaynak notalar: TRT THM repertuvarı (anonim). Bingöl, notası eklenince turneye girecek.
const dogu = (id, name, venue, songs, mult, label, fact) => ({
  id: `dogu-${id}`,
  map: id,
  name,
  region: 'Doğu Anadolu',
  venue,
  songs,
  level: { mult, chords: mult >= 1, wide: mult < 0.9, label },
  fact,
});

export const DOGU_CITIES = [
  dogu('malatya', 'Malatya', 'kahvehane', ['al-almanin-dordunu'], 0.8, 'Isınma',
    'Al Almanın Dördünü, TRT repertuvarına Mehmet Özbek tarafından Malatyalı Necati Coşkun\'dan derlendi.'),
  dogu('elazig', 'Elazığ', 'dugun', ['cayda-cira'], 0.85, 'Kolay',
    'Çayda Çıra Yanıyor, 1944\'te Muzaffer Sarısözen tarafından Elazığ\'da derlendi.'),
  dogu('tunceli', 'Tunceli', 'kahvehane', ['dersim-bir-dag'], 0.85, 'Kolay',
    'Dersim Bir Dağ İçinde, Muzaffer Sarısözen\'in derleyip notaya aldığı 10/8\'lik bir Tunceli türküsüdür.'),
  dogu('erzincan', 'Erzincan', 'dugun', ['buyuk-cevizin-dibi'], 0.9, 'Kolay',
    'Büyük Cevizin Dibi, 1956\'da Ahmet Yamacı tarafından Erzincan\'ın Kuruçay ilçesinde derlendi.'),
  dogu('erzurum', 'Erzurum', 'festival', ['sari-gelin'], 0.95, 'Orta',
    'Sarı Gelin, Erzurum yöresinin 10/8\'lik anonim türküsüdür.'),
  dogu('kars', 'Kars', 'meydan', ['ceyranim-gel-gel'], 0.95, 'Orta',
    'Ceyranım Gel Gel, 1970\'te Nida Tüfekçi tarafından Kars ekibinden derlendi.'),
  dogu('ardahan', 'Ardahan', 'kahvehane', ['ardahanin-yollarinda'], 1.0, 'Orta',
    'Ardahan\'ın Yollarında, Muzaffer Sarısözen\'in Musa Yılmaz\'dan derlediği bir türküdür.'),
  dogu('igdir', 'Iğdır', 'dugun', ['igdir-al-almasi'], 1.0, 'Orta',
    'Iğdır\'ın Al Alması, 6/4\'lük ölçüsüyle Iğdır\'ın en bilinen türkülerindendir.'),
  dogu('agri', 'Ağrı', 'meydan', ['tarama-yar'], 1.0, 'Zor',
    'Tarama Yar Tarama, 1984\'te Burhan Çaçan tarafından Ağrı\'nın Eleşkirt ilçesinde derlendi.'),
  dogu('van', 'Van', 'kahvehane', ['o-yar-gelir'], 1.0, 'Zor',
    'O Yâr Gelir, Van yöresinin anonim türküsüdür.'),
  dogu('hakkari', 'Hakkari', 'dugun', ['yar-zeynep'], 1.0, 'Zor',
    'Yar Zeynep, 1967\'de TRT Ankara Radyosu tarafından Hakkari\'de derlendi.'),
  dogu('bitlis', 'Bitlis', 'meydan', ['bitlis-bes-minare'], 1.05, 'Zor',
    'Bitlis\'te Beş Minare, TRT repertuvarında Nazmi Zülfikar\'dan derlenmiş olarak kayıtlıdır.'),
  dogu('mus', 'Muş', 'festival', ['havada-bulut-yok'], 1.05, 'Zor',
    'Havada Bulut Yok, Yemen türküsü olarak da bilinir; Muşlu Düriye Keskin\'den derlendi.'),
];

export const DOGU_FINAL = {
  id: 'final',
  cityId: 'dogu-erzurum',
  venue: 'konser',
  title: 'Doğu Finali: Erzurum Konseri',
  songs: ['cayda-cira', 'sari-gelin', 'havada-bulut-yok', 'bitlis-bes-minare', 'o-yar-gelir'],
  level: { mult: 1.0, chords: true, wide: false, label: 'Final' },
};

// ---------------- Güneydoğu Anadolu Turnesi ----------------
const gd = (id, name, venue, songs, mult, label, fact) => ({
  ...dogu(id, name, venue, songs, mult, label, fact),
  id: `gd-${id}`,
  region: 'Güneydoğu Anadolu',
});
// Batman ve Şırnak için TRT repertuvarında anonim nota bulunamadı; bulununca eklenecek.
export const GUNEYDOGU_CITIES = [
  gd('gaziantep', 'Gaziantep', 'kahvehane', ['alli-yemenim'], 0.8, 'Isınma',
    'Allı Yemenim, Nida Tüfekçi tarafından Gaziantep yöre ekibinden derlendi.'),
  gd('kilis', 'Kilis', 'dugun', ['zeytin-yapragi'], 0.85, 'Kolay',
    'Zeytin Yaprağı Yeşil, TRT repertuvarına Nevin Akol tarafından kazandırılan bir Kilis türküsüdür.'),
  gd('adiyaman', 'Adıyaman', 'meydan', ['altin-yuzugum'], 0.9, 'Kolay',
    'Altın Yüzüğüm Kırıldı, Adıyamanlı Ragıp Binzat\'tan derlenen 2/4\'lük bir türküdür.'),
  gd('siirt', 'Siirt', 'dugun', ['sira-sira-siniler'], 0.95, 'Orta',
    'Sıra Sıra Siniler, Nida Tüfekçi tarafından Siirt yöre ekibinden derlendi.'),
  gd('sanliurfa', 'Şanlıurfa', 'kahvehane', ['urfaliyam-ezelden'], 1.0, 'Orta',
    'Urfalıyam Ezelden, Muzaffer Sarısözen tarafından Urfa yöre ekibinden derlendi.'),
  gd('mardin', 'Mardin', 'festival', ['mardin-kapi'], 1.0, 'Zor',
    'Mardin Kapı Şen Olur, TRT repertuvarına eski bir plak kaydından notaya alındı.'),
  gd('diyarbakir', 'Diyarbakır', 'meydan', ['kirklar-dagi'], 1.05, 'Zor',
    'Kırklar Dağının Düzü (Suzan Suzi), Bedri Ayseli tarafından Diyarbakır\'da derlendi.'),
];

export const GUNEYDOGU_FINAL = {
  id: 'final',
  cityId: 'gd-diyarbakir',
  venue: 'konser',
  title: 'Güneydoğu Finali: Diyarbakır Konseri',
  songs: ['alli-yemenim', 'urfaliyam-ezelden', 'sira-sira-siniler', 'mardin-kapi', 'kirklar-dagi'],
  level: { mult: 1.0, chords: true, wide: false, label: 'Final' },
};

// ---------------- Tüm Türkiye Turnesi ----------------
// Eklenen bütün şehirler tek rotada: batıdan doğuya, sonra güneydoğu, final İstanbul'da.
// Yeni bölge eklendikçe şehirleri buraya kendiliğinden girer (ROUTE sırasına göre).
const ROUTE = [
  'mugla', 'eskisehir', 'ankara', 'kastamonu', 'sivas',
  'malatya', 'elazig', 'tunceli', 'erzincan', 'erzurum', 'kars', 'ardahan', 'igdir', 'agri',
  'van', 'hakkari', 'bitlis', 'mus', 'bingol',
  'siirt', 'sirnak', 'batman', 'mardin', 'diyarbakir', 'adiyaman', 'sanliurfa', 'gaziantep', 'kilis',
  'kahramanmaras', 'istanbul',
];
const REGIONAL = () => [...DOGU_CITIES, ...GUNEYDOGU_CITIES];

function levelAt(i, n) {
  const k = n > 1 ? i / (n - 1) : 0;
  const mult = Math.round((0.8 + 0.25 * k) * 100) / 100;
  const label = k < 0.1 ? 'Isınma' : k < 0.35 ? 'Kolay' : k < 0.7 ? 'Orta' : 'Zor';
  return { mult, chords: mult >= 0.9, wide: mult < 0.9, label };
}

function buildTurkiye() {
  const byMap = new Map();
  for (const c of BASE_CITIES) byMap.set(c.id, c);
  for (const c of REGIONAL()) if (!byMap.has(c.map)) byMap.set(c.map, { ...c, id: c.map, map: undefined });
  const list = ROUTE.filter((id) => byMap.has(id)).map((id) => byMap.get(id));
  return list.map((c, i) => ({ ...c, level: levelAt(i, list.length) }));
}

export const CITIES = buildTurkiye();

// Turneler: her biri kendi durakları, finali ve kayıt anahtarıyla.
// unlock: 'count' -> tamamlanan durak sayısı kadar durak açılır (araya şehir eklenince ilerleme bozulmaz)
export const TOURS = [
  { id: 'turkiye', title: 'Tüm Türkiye Turnesi', short: 'Tüm Türkiye', cities: CITIES, final: FINAL, fullMap: true, unlock: 'count' },
  { id: 'dogu', title: 'Doğu Anadolu Turnesi', short: 'Doğu Anadolu', cities: DOGU_CITIES, final: DOGU_FINAL },
  { id: 'guneydogu', title: 'Güneydoğu Anadolu Turnesi', short: 'Güneydoğu', cities: GUNEYDOGU_CITIES, final: GUNEYDOGU_FINAL },
].filter((t) => t.cities.length > 0);
export const tourById = (id) => TOURS.find((t) => t.id === id) ?? TOURS[0];
export const mapId = (c) => c.map ?? c.id;

export const cityById = (id, tour = TOURS[0]) => tour.cities.find((c) => c.id === id);
export const cityXY = (c) => CITY_XY[mapId(c)];
