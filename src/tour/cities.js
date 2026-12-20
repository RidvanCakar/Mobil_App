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

export const cityById = (id) => CITIES.find((c) => c.id === id);
export const cityXY = (id) => CITY_XY[id];
