// Anadolu Turnesi: duraklar, mekânlar ve zorluk eğrisi.
// Sıra = turne rotası. Her durağın kilidi bir önceki durakta en az bir konser tamamlanınca açılır.
import { CITY_XY } from './turkeyMap.js';

export const CITIES = [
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

// Turneler: her biri kendi durakları, finali ve kayıt anahtarıyla
export const TOURS = [
  { id: 'anadolu', title: 'Anadolu Turnesi', short: 'Anadolu', cities: CITIES, final: FINAL, fullMap: true },
  { id: 'dogu', title: 'Doğu Anadolu Turnesi', short: 'Doğu Anadolu', cities: DOGU_CITIES, final: DOGU_FINAL },
];
export const tourById = (id) => TOURS.find((t) => t.id === id) ?? TOURS[0];
export const mapId = (c) => c.map ?? c.id;

export const cityById = (id, tour = TOURS[0]) => tour.cities.find((c) => c.id === id);
export const cityXY = (c) => CITY_XY[mapId(c)];
