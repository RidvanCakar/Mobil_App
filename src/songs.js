// Eser listesi. Nota verileri songData.js içinde (Mutopia Project'in serbest lisanslı notalarından üretildi).
import { SONG_DATA } from './songData.js';
import { TURKU_DATA } from './turkuData.js';
import { DOGU_DATA } from './turku/dogu.js';
import { GUNEYDOGU_DATA } from './turku/guneydogu.js';
import { IC_DATA } from './turku/ic.js';
import { KARADENIZ_DATA } from './turku/karadeniz.js';
import { EGE_DATA } from './turku/ege.js';
import { AKDENIZ_DATA } from './turku/akdeniz.js';
import { MARMARA_DATA } from './turku/marmara.js';
import { EKSIK_DATA } from './turku/eksik.js';

function fixedSong(meta, source = SONG_DATA) {
  const data = source[meta.id];
  const tiles = data.tiles.map(([t, d, accent, notes]) => ({ t, d, accent, notes }));
  return {
    ...meta,
    bpm: data.bpm,
    create: () => ({ total: tiles.length, tileBeat: data.tileBeat, next: (i) => tiles[i] ?? null }),
  };
}

// Sonsuz mod: La minör pentatonik ezgi + Am–F–C–G akor yürüyüşü, her döngüde biraz farklı
function endlessSong(meta) {
  return {
    ...meta,
    create() {
      const SCALE = [69, 72, 74, 76, 79, 81, 84, 86, 88];
      const ROOTS = [45, 41, 48, 43];
      const CHORDS = [
        [57, 60, 64],
        [53, 57, 60],
        [55, 60, 64],
        [55, 59, 62],
      ];
      const cache = [];
      let step = 0;
      let t = 0;
      let idx = 3;
      const gen = () => {
        const bar = Math.floor(step / 8) % 4;
        const pos = step % 8;
        idx += Math.random() < 0.25 ? (Math.random() < 0.5 ? -2 : 2) : Math.floor(Math.random() * 3) - 1;
        idx = Math.max(0, Math.min(SCALE.length - 1, idx));
        let mel = SCALE[idx];
        if (pos === 0) {
          // Ölçü başında akora uyan bir notaya yaslan
          const pcs = CHORDS[bar].map((n) => n % 12);
          while (!pcs.includes(mel % 12) && idx > 0) mel = SCALE[--idx];
        }
        const d = pos === 7 && Math.random() < 0.5 ? 1 : 0.5;
        const notes = [[mel, 0, d, 0.72]];
        if (pos === 0) {
          notes.push([ROOTS[bar], 0, 4, 0.6]);
          CHORDS[bar].forEach((n, i) => notes.push([n, 0.5 + i * 0.5, 3 - i * 0.5, 0.32]));
        }
        const tile = { t, d, accent: pos === 0 ? 1 : 0, notes };
        t += d;
        step++;
        return tile;
      };
      return {
        total: Infinity,
        tileBeat: 0.5,
        next(i) {
          while (cache.length <= i) cache.push(gen());
          return cache[i];
        },
      };
    },
  };
}

const klasik = (m) => fixedSong({ ...m, category: 'klasik' });
const ALL_TURKU = { ...TURKU_DATA, ...DOGU_DATA, ...GUNEYDOGU_DATA, ...IC_DATA, ...KARADENIZ_DATA, ...EGE_DATA, ...AKDENIZ_DATA, ...MARMARA_DATA, ...EKSIK_DATA };
const turku = (m) => fixedSong({ ...m, category: 'turku' }, ALL_TURKU);

export const CATEGORIES = { klasik: 'KLASİK ESERLER', turku: 'TÜRKÜLER' };

export const SONGS = [
  turku({ id: 'uskudar', title: "Üsküdar'a Gider İken", composer: 'Anonim · İstanbul', badge: 'Türkü' }),
  turku({ id: 'canakkale', title: 'Çanakkale İçinde', composer: 'Anonim · Kastamonu', badge: 'Türkü' }),
  turku({ id: 'sari-gelin', title: 'Sarı Gelin', composer: 'Anonim · Erzurum', badge: 'Türkü' }),
  turku({ id: 'cokertme', title: 'Çökertme', composer: 'Anonim · Muğla', badge: 'Türkü' }),
  turku({ id: 'odam-kirec', title: 'Odam Kireç Tutmuyor', composer: 'Anonim · Eskişehir', badge: 'Türkü' }),
  turku({ id: 'aksam-olur', title: 'Akşam Olur Karanlığa Kalırsın', composer: 'Anonim · Sivas', badge: 'Türkü' }),
  turku({ id: 'o-yar-gelir', title: 'O Yâr Gelir', composer: 'Anonim · Van', badge: 'Türkü' }),
  turku({ id: 'cesmi-siyahim', title: 'Çeşmi Siyahım', composer: 'Anonim · Kahramanmaraş', badge: 'Türkü' }),
  // Doğu Anadolu turnesi
  turku({ id: 'tarama-yar', title: 'Tarama Yar Tarama', composer: 'Anonim · Ağrı', badge: 'Türkü', region: 'dogu' }),
  turku({ id: 'bitlis-bes-minare', title: "Bitlis'te Beş Minare", composer: 'Anonim · Bitlis', badge: 'Türkü', region: 'dogu' }),
  turku({ id: 'cayda-cira', title: 'Çayda Çıra Yanıyor', composer: 'Anonim · Elazığ', badge: 'Türkü', region: 'dogu' }),
  turku({ id: 'buyuk-cevizin-dibi', title: 'Büyük Cevizin Dibi', composer: 'Anonim · Erzincan', badge: 'Türkü', region: 'dogu' }),
  turku({ id: 'yar-zeynep', title: 'Yar Zeynep', composer: 'Anonim · Hakkari', badge: 'Türkü', region: 'dogu' }),
  turku({ id: 'ceyranim-gel-gel', title: 'Ceyranım Gel Gel', composer: 'Anonim · Kars', badge: 'Türkü', region: 'dogu' }),
  turku({ id: 'al-almanin-dordunu', title: 'Al Almanın Dördünü', composer: 'Anonim · Malatya', badge: 'Türkü', region: 'dogu' }),
  turku({ id: 'havada-bulut-yok', title: "Havada Bulut Yok (Burası Muş'tur)", composer: 'Anonim · Muş', badge: 'Türkü', region: 'dogu' }),
  turku({ id: 'dersim-bir-dag', title: 'Dersim Bir Dağ İçinde', composer: 'Anonim · Tunceli', badge: 'Türkü', region: 'dogu' }),
  turku({ id: 'ardahanin-yollarinda', title: "Ardahan'ın Yollarında", composer: 'Anonim · Ardahan', badge: 'Türkü', region: 'dogu' }),
  turku({ id: 'igdir-al-almasi', title: "Iğdır'ın Al Alması", composer: 'Anonim · Iğdır', badge: 'Türkü', region: 'dogu' }),
  turku({ id: 'alli-yemenim', title: "Allı Yemenim", composer: 'Anonim · Gaziantep', badge: 'Türkü', region: 'guneydogu' }),
  turku({ id: 'zeytin-yapragi', title: "Zeytin Yaprağı Yeşil", composer: 'Anonim · Kilis', badge: 'Türkü', region: 'guneydogu' }),
  turku({ id: 'altin-yuzugum', title: "Altın Yüzüğüm Kırıldı", composer: 'Anonim · Adıyaman', badge: 'Türkü', region: 'guneydogu' }),
  turku({ id: 'sira-sira-siniler', title: "Sıra Sıra Siniler", composer: 'Anonim · Siirt', badge: 'Türkü', region: 'guneydogu' }),
  turku({ id: 'urfaliyam-ezelden', title: "Urfalıyam Ezelden", composer: 'Anonim · Şanlıurfa', badge: 'Türkü', region: 'guneydogu' }),
  turku({ id: 'mardin-kapi', title: "Mardin Kapı Şen Olur", composer: 'Anonim · Mardin', badge: 'Türkü', region: 'guneydogu' }),
  turku({ id: 'kirklar-dagi', title: "Kırklar Dağının Düzü (Suzan Suzi)", composer: 'Anonim · Diyarbakır', badge: 'Türkü', region: 'guneydogu' }),
  turku({ id: 'guvercinim', title: "Güvercinim Süt Beyaz", composer: 'Anonim · Aksaray', badge: 'Türkü', region: 'ic' }),
  turku({ id: 'cira-cattim', title: "Çıra Çattım Yanmadı", composer: 'Anonim · Çankırı', badge: 'Türkü', region: 'ic' }),
  turku({ id: 'avdan-dagi', title: "Avdan Dağı Karlı Buzlu", composer: 'Anonim · Karaman', badge: 'Türkü', region: 'ic' }),
  turku({ id: 'erkilet-guzeli', title: "Erkilet Güzeli", composer: 'Anonim · Kayseri', badge: 'Türkü', region: 'ic' }),
  turku({ id: 'alli-turnam', title: "Allı Turnam", composer: 'Anonim · Kırıkkale', badge: 'Türkü', region: 'ic' }),
  turku({ id: 'kirsehirin-gulleri', title: "Kırşehir'in Gülleri", composer: 'Anonim · Kırşehir', badge: 'Türkü', region: 'ic' }),
  turku({ id: 'cek-deveci', title: "Çek Deveci", composer: 'Anonim · Konya', badge: 'Türkü', region: 'ic' }),
  turku({ id: 'bahcaya-biber', title: "Bahçaya Biber Ektim", composer: 'Anonim · Nevşehir', badge: 'Türkü', region: 'ic' }),
  turku({ id: 'dama-bulgur', title: "Dama Bulgur Sererler", composer: 'Anonim · Niğde', badge: 'Türkü', region: 'ic' }),
  turku({ id: 'yozgat-pinari', title: "Yozgat Pınarında Yudum Elimi", composer: 'Anonim · Yozgat', badge: 'Türkü', region: 'ic' }),
  turku({ id: 'bel-bagimin', title: "Bel Bağımın Tokası", composer: 'Anonim · Trabzon', badge: 'Türkü', region: 'karadeniz' }),
  turku({ id: 'bir-turku', title: "Bir Türkü Diyeceğim", composer: 'Anonim · Rize', badge: 'Türkü', region: 'karadeniz' }),
  turku({ id: 'cift-candarma', title: "Çift Candarma Geliyor", composer: 'Anonim · Artvin', badge: 'Türkü', region: 'karadeniz' }),
  turku({ id: 'atmacayi', title: "Atmacayı Vurdular", composer: 'Anonim · Giresun', badge: 'Türkü', region: 'karadeniz' }),
  turku({ id: 'cambasinda', title: "Çambaşı'nda Çarşılar", composer: 'Anonim · Ordu', badge: 'Türkü', region: 'karadeniz' }),
  turku({ id: 'cebinde-cakisi', title: "Cebinde Çakısı Var", composer: 'Anonim · Samsun', badge: 'Türkü', region: 'karadeniz' }),
  turku({ id: 'buk-dibinde', title: "Bük Dibinde Yatarım", composer: 'Anonim · Sinop', badge: 'Türkü', region: 'karadeniz' }),
  turku({ id: 'armuttan', title: "Armuttan Kayacağım", composer: 'Anonim · Tokat', badge: 'Türkü', region: 'karadeniz' }),
  turku({ id: 'amasyanin-daglari', title: "Amasya'nın Dağları", composer: 'Anonim · Amasya', badge: 'Türkü', region: 'karadeniz' }),
  turku({ id: 'gide-gide', title: "Gide Gide Kunduram", composer: 'Anonim · Bartın', badge: 'Türkü', region: 'karadeniz' }),
  turku({ id: 'bayburt-daglari', title: "Bayburt Dağlarında", composer: 'Anonim · Bayburt', badge: 'Türkü', region: 'karadeniz' }),
  turku({ id: 'ada-yolu', title: "Ada Yolu Kestane", composer: 'Anonim · Bolu', badge: 'Türkü', region: 'karadeniz' }),
  turku({ id: 'cevahir-tasina', title: "Cevahir Taşına", composer: 'Anonim · Çorum', badge: 'Türkü', region: 'karadeniz' }),
  turku({ id: 'gel-cikalim', title: "Gel Çıkalım Tepelerden", composer: 'Anonim · Gümüşhane', badge: 'Türkü', region: 'karadeniz' }),
  turku({ id: 'guvercin-ucuverdi', title: "Güvercin Uçuverdi", composer: 'Anonim · Karabük', badge: 'Türkü', region: 'karadeniz' }),
  turku({ id: 'kiraz-aldim', title: "Kiraz Aldım Dikmeden", composer: 'Anonim · Zonguldak', badge: 'Türkü', region: 'karadeniz' }),
  turku({ id: 'yeni-cafer', title: "Aydın İçinde Kapalı Çarşı (Yeni Cafer)", composer: 'Anonim · Aydın', badge: 'Türkü', region: 'ege' }),
  turku({ id: 'ak-entari', title: "Ak Entari Geyme Dedim", composer: 'Anonim · Denizli', badge: 'Türkü', region: 'ege' }),
  turku({ id: 'abacilar', title: "Abacılar İnişi", composer: 'Anonim · İzmir', badge: 'Türkü', region: 'ege' }),
  turku({ id: 'ahmet-bey', title: "Ahmet Bey'in Bir Küheylan Atı Var", composer: 'Anonim · Kütahya', badge: 'Türkü', region: 'ege' }),
  turku({ id: 'nalbandim', title: "Aman Aman Nalbandım", composer: 'Anonim · Manisa', badge: 'Türkü', region: 'ege' }),
  turku({ id: 'ay-bulutta', title: "Ay Bulutta Bulutta", composer: 'Anonim · Uşak', badge: 'Türkü', region: 'ege' }),
  turku({ id: 'afyonun-ortasinda', title: "Afyon'un Ortasında Kalesi", composer: 'Anonim · Afyonkarahisar', badge: 'Türkü', region: 'ege' }),
  turku({ id: 'geyigin-avina', title: "Ben de Gittim Bir Geyiğin Avına", composer: 'Anonim · Adana', badge: 'Türkü', region: 'akdeniz' }),
  turku({ id: 'mor-uzumu', title: "Antalya'nın Mor Üzümü", composer: 'Anonim · Antalya', badge: 'Türkü', region: 'akdeniz' }),
  turku({ id: 'armut-dalda', title: "Armut Dalda Esniyor", composer: 'Anonim · Burdur', badge: 'Türkü', region: 'akdeniz' }),
  turku({ id: 'al-mendili', title: "Al Mendili", composer: 'Anonim · Hatay', badge: 'Türkü', region: 'akdeniz' }),
  turku({ id: 'ayva-dibi', title: "Ayva Dibi Serin Olur", composer: 'Anonim · Isparta', badge: 'Türkü', region: 'akdeniz' }),
  turku({ id: 'ak-devem', title: "Ak Devem Düzden Gelir", composer: 'Anonim · Mersin', badge: 'Türkü', region: 'akdeniz' }),
  turku({ id: 'maras-uc-ayagi', title: "Maraş Üç Ayağı", composer: 'Anonim · Osmaniye', badge: 'Türkü', region: 'akdeniz' }),
  turku({ id: 'arabam-tasa', title: "Arabam Taşa Geldi", composer: 'Anonim · Balıkesir', badge: 'Türkü', region: 'marmara' }),
  turku({ id: 'altin-nalin', title: "Altın Nalın Geymiş", composer: 'Anonim · Bilecik', badge: 'Türkü', region: 'marmara' }),
  turku({ id: 'altini-bozdurayim', title: "Altını Bozdurayım", composer: 'Anonim · Bursa', badge: 'Türkü', region: 'marmara' }),
  turku({ id: 'dere-boyu', title: "Dere Boyu Saz Olur", composer: 'Anonim · Çanakkale', badge: 'Türkü', region: 'marmara' }),
  turku({ id: 'edirnenin-ardi', title: "Edirne'nin Ardı Bayler", composer: 'Anonim · Edirne', badge: 'Türkü', region: 'marmara' }),
  turku({ id: 'kara-tren', title: "Ah Tren Kara Tren", composer: 'Anonim · Kırklareli', badge: 'Türkü', region: 'marmara' }),
  turku({ id: 'uc-guzel', title: "Üç Güzel Oturmuş", composer: 'Anonim · Kocaeli', badge: 'Türkü', region: 'marmara' }),
  turku({ id: 'elmayi-top', title: "Elmayı Top Top Yapalım", composer: 'Anonim · Sakarya', badge: 'Türkü', region: 'marmara' }),
  turku({ id: 'attim-salimi', title: "Attım Şalımı Boynuma", composer: 'Anonim · Tekirdağ', badge: 'Türkü', region: 'marmara' }),
  turku({ id: 'delile', title: 'Bingöl Dört Dağ İçinde (Delile)', composer: 'Anonim · Bingöl', badge: 'Türkü', region: 'dogu' }),
  turku({ id: 'ela-kaslarin', title: 'Ela Kaşların', composer: 'Anonim · Siirt (Batman)', badge: 'Türkü', region: 'guneydogu' }),
  turku({ id: 'sevko', title: 'Şu Gelen Kimin Gülü (Sevko)', composer: 'Anonim · Mardin (Şırnak)', badge: 'Türkü', region: 'guneydogu' }),
  turku({ id: 'hava-yagmurluk', title: 'Bugün Hava Yağmurluk', composer: 'Anonim · Bolu (Düzce)', badge: 'Türkü', region: 'karadeniz' }),
  turku({ id: 'sandalim', title: 'Sandalım Geliyor Varda', composer: 'Anonim · İstanbul (Yalova)', badge: 'Türkü', region: 'marmara' }),
  klasik({ id: 'fur-elise', title: 'Für Elise', composer: 'Ludwig van Beethoven', badge: 'Klasik' }),
  klasik({ id: 'turk-marsi', title: 'Türk Marşı (Rondo Alla Turca)', composer: 'W. A. Mozart', badge: 'Allegretto' }),
  klasik({ id: 'canon', title: 'Canon in D', composer: 'Johann Pachelbel', badge: 'Barok' }),
  klasik({ id: 'prelude', title: 'Do Majör Prelüd', composer: 'Johann Sebastian Bach', badge: 'Prelüd' }),
  klasik({ id: 'nese', title: 'Neşeye Övgü', composer: 'Ludwig van Beethoven', badge: 'Senfoni' }),
  endlessSong({
    category: 'klasik',
    id: 'sonsuz',
    title: 'Sonsuz Nocturne Doğaçlama',
    composer: 'Prosedürel Gam & Arpej Motoru',
    badge: 'Sonsuz',
    bpm: 120,
    endless: true,
  }),
];

export const DIFFICULTIES = [
  { id: 'gentle', name: 'Yumuşak', mult: 0.55, tag: 'Kaybetmek yok', hint: 'Yavaş · hata yapsan da devam', chords: false, wide: true, noFail: true, lives: Infinity },
  { id: 'chill', name: 'Rahat', mult: 0.78, tag: '3 can', hint: 'Geniş aralık · 3 can', chords: false, wide: true, noFail: false, lives: 3 },
  { id: 'normal', name: 'Normal', mult: 1.0, tag: '3 can', hint: '3 can · çift karolar', chords: true, wide: false, noFail: false, lives: 3 },
  { id: 'virtuoso', name: 'Virtüöz', mult: 1.32, tag: 'Tek can', hint: 'Hızlı · tek can', chords: true, wide: false, noFail: false, lives: 1 },
];
