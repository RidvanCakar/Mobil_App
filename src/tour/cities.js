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
    songs: ['fidayda', 'fur-elise', 'nese', 'prelude'],
    level: { mult: 0.9, chords: true, wide: false, label: 'Orta' },
    fact: 'Fidayda (Hüdayda), Nida Tüfekçi tarafından 1954\'te Ankara\'da derlendi. Konservatuvarda klasik eserler de çalabilirsin.',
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
  dogu('bingol', 'Bingöl', 'dugun', ['delile'], 1.05, 'Zor',
    'Bingöl Dört Dağ İçinde (Delile), TRT repertuvarına Bingöl yöre ekibinden derlendi.'),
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
// Batman ve Şırnak yeni il oldukları için TRT kaydında bağlı oldukları eski ilin türküsüyle çalınır.
export const GUNEYDOGU_CITIES = [
  gd('kilis', 'Kilis', 'dugun', ['zeytin-yapragi'], 0.8, 'Isınma',
    'Zeytin Yaprağı Yeşil, TRT repertuvarına Nevin Akol tarafından kazandırılan bir Kilis türküsüdür.'),
  gd('gaziantep', 'Gaziantep', 'kahvehane', ['alli-yemenim'], 0.85, 'Kolay',
    'Allı Yemenim, Nida Tüfekçi tarafından Gaziantep yöre ekibinden derlendi.'),
  gd('adiyaman', 'Adıyaman', 'meydan', ['altin-yuzugum'], 0.9, 'Kolay',
    'Altın Yüzüğüm Kırıldı, Adıyamanlı Ragıp Binzat\'tan derlenen 2/4\'lük bir türküdür.'),
  gd('sanliurfa', 'Şanlıurfa', 'kahvehane', ['urfaliyam-ezelden'], 0.95, 'Orta',
    'Urfalıyam Ezelden, Muzaffer Sarısözen tarafından Urfa yöre ekibinden derlendi.'),
  gd('mardin', 'Mardin', 'festival', ['mardin-kapi'], 1.0, 'Orta',
    'Mardin Kapı Şen Olur, TRT repertuvarına eski bir plak kaydından notaya alındı.'),
  gd('sirnak', 'Şırnak', 'meydan', ['sevko'], 1.0, 'Orta',
    'Şırnak 1990\'a kadar Mardin\'e bağlıydı. Şu Gelen Kimin Gülü (Sevko), TRT\'de Mardin yöresi olarak kayıtlıdır; Ömer Önderoğlu derledi.'),
  gd('siirt', 'Siirt', 'dugun', ['sira-sira-siniler'], 1.0, 'Zor',
    'Sıra Sıra Siniler, Nida Tüfekçi tarafından Siirt yöre ekibinden derlendi.'),
  gd('batman', 'Batman', 'kahvehane', ['ela-kaslarin'], 1.0, 'Zor',
    'Batman 1990\'a kadar Siirt\'e bağlıydı. Ela Kaşların, TRT\'de Siirt yöresi olarak kayıtlıdır; Muzaffer Sarısözen derledi.'),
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


// ---------------- İç Anadolu Turnesi ----------------
// Batıdan (Eskişehir) güneye, Kapadokya'ya, doğuya; final Ankara'da.
const icCity = (id, name, venue, songs, fact) => ({ id: `ic-${id}`, map: id, name, region: 'İç Anadolu', venue, songs, fact });
const IC_LIST = [
  icCity('eskisehir', 'Eskişehir', 'dugun', ['odam-kirec'],
    'Odam Kireç Tutmuyor, Eskişehir yöresine ait anonim bir türküdür. Ritmi 10/8\'lik aksaktır.'),
  icCity('konya', 'Konya', 'meydan', ['cek-deveci'],
    'Çek Deveci, Konya\'nın Karapınar ilçesinden Ankara Devlet Konservatuvarı tarafından derlendi.'),
  icCity('karaman', 'Karaman', 'kahvehane', ['avdan-dagi'],
    'Avdan Dağı Karlı Buzlu, Karaman\'ın Taşkale köyünde Meryem Tekin\'den derlendi.'),
  icCity('aksaray', 'Aksaray', 'dugun', ['guvercinim'],
    'Güvercinim Süt Beyaz, Aksaray\'ın Ortaköy ilçesinde Belkıs Akkale tarafından derlendi.'),
  icCity('nigde', 'Niğde', 'kahvehane', ['dama-bulgur'],
    'Dama Bulgur Sererler, Nida Tüfekçi\'nin Niğde\'de derlediği bir türküdür.'),
  icCity('nevsehir', 'Nevşehir', 'festival', ['bahcaya-biber'],
    'Bahçaya Biber Ektim, Nevşehir\'in Hacıbektaş ilçesine bağlı İlicek köyünden derlendi.'),
  icCity('kayseri', 'Kayseri', 'dugun', ['erkilet-guzeli'],
    'Erkilet Güzeli, adını Kayseri\'nin bağlarıyla ünlü Erkilet beldesinden alır.'),
  icCity('sivas', 'Sivas', 'dugun', ['aksam-olur'],
    'Akşam Olur Karanlığa Kalırsın, Sivas\'ın Divriği yöresine ait anonim bir türküdür.'),
  icCity('yozgat', 'Yozgat', 'kahvehane', ['yozgat-pinari'],
    'Yozgat Pınarında Yudum Elimi, Yozgatlı Hediye Hanım\'dan derlendi.'),
  icCity('kirsehir', 'Kırşehir', 'meydan', ['kirsehirin-gulleri'],
    'Kırşehir\'in Gülleri, Muzaffer Sarısözen\'in Şemsi Yastıman\'dan derlediği bir güzellemedir.'),
  icCity('kirikkale', 'Kırıkkale', 'dugun', ['alli-turnam'],
    'Allı Turnam, Kırıkkale\'nin Keskin ilçesinden Muzaffer Sarısözen tarafından derlendi.'),
  icCity('cankiri', 'Çankırı', 'meydan', ['cira-cattim'],
    'Çıra Çattım Yanmadı, Çankırı\'nın Çerkeş ilçesinden derlenmiş 2/4\'lük bir türküdür.'),
  icCity('ankara', 'Ankara', 'konservatuvar', ['fidayda', 'fur-elise', 'nese', 'prelude'],
    'Fidayda (Hüdayda), Nida Tüfekçi tarafından 1954\'te Ankara\'da derlendi. Konservatuvarda klasik eserler de çalabilirsin.'),
];


// ---------------- Karadeniz Turnesi ----------------
// Batı Karadeniz'den doğuya; final Trabzon'da. Düzce için TRT'de anonim nota bulunamadı.
const kdCity = (id, name, venue, songs, fact) => ({ id: `kd-${id}`, map: id, name, region: 'Karadeniz', venue, songs, fact });
const KD_LIST = [
  kdCity('bolu', 'Bolu', 'kahvehane', ['ada-yolu'], 'Ada Yolu Kestane, Muzaffer Sarısözen\'in Emin Barın\'dan derlediği bir Bolu türküsüdür.'),
  kdCity('duzce', 'Düzce', 'dugun', ['hava-yagmurluk'], 'Düzce 1999\'a kadar Bolu\'ya bağlıydı. Bugün Hava Yağmurluk, TRT\'de Bolu yöresi olarak kayıtlıdır; Durmuş Yazıcıoğlu derledi.'),
  kdCity('zonguldak', 'Zonguldak', 'dugun', ['kiraz-aldim'], 'Kiraz Aldım Dikmeden, Zonguldak\'ın Devrek ilçesinden derlendi.'),
  kdCity('bartin', 'Bartın', 'kahvehane', ['gide-gide'], 'Gide Gide Kunduram, Muzaffer Sarısözen tarafından Bartın\'da derlendi.'),
  kdCity('karabuk', 'Karabük', 'meydan', ['guvercin-ucuverdi'], 'Güvercin Uçuverdi, 1948\'de Safranbolu\'da Ankara Devlet Konservatuvarı tarafından derlendi.'),
  kdCity('kastamonu', 'Kastamonu', 'meydan', ['canakkale'], 'Çanakkale İçinde, en bilinen ağıt türkülerimizden biridir. Nota kaynağında Kastamonu yöresi olarak geçer.'),
  kdCity('sinop', 'Sinop', 'kahvehane', ['buk-dibinde'], 'Bük Dibinde Yatarım, Sinop\'un Boyabat ilçesinden derlendi.'),
  kdCity('corum', 'Çorum', 'dugun', ['cevahir-tasina'], 'Cevahir Taşına, Muzaffer Sarısözen\'in Çorum\'da derlediği bir türküdür.'),
  kdCity('amasya', 'Amasya', 'festival', ['amasyanin-daglari'], 'Amasya\'nın Dağları, Ankara Devlet Konservatuvarı tarafından derlendi.'),
  kdCity('tokat', 'Tokat', 'dugun', ['armuttan'], 'Armuttan Kayacağım, Zileli Halil\'den derlenmiş bir Tokat türküsüdür.'),
  kdCity('samsun', 'Samsun', 'meydan', ['cebinde-cakisi'], 'Cebinde Çakısı Var, Samsun\'un Vezirköprü ilçesinden derlendi.'),
  kdCity('ordu', 'Ordu', 'kahvehane', ['cambasinda'], 'Çambaşı, Ordu\'nun ünlü yaylasıdır; türkü adını buradan alır.'),
  kdCity('giresun', 'Giresun', 'dugun', ['atmacayi'], 'Atmacayı Vurdular, Giresun\'un Görele ilçesine bağlı Çavuşlu köyünden derlendi.'),
  kdCity('gumushane', 'Gümüşhane', 'meydan', ['gel-cikalim'], 'Gel Çıkalım Tepelerden, 5/8\'lik bir Gümüşhane türküsüdür.'),
  kdCity('bayburt', 'Bayburt', 'kahvehane', ['bayburt-daglari'], 'Bayburt Dağlarında, 10/8\'lik bir yöre türküsüdür.'),
  kdCity('artvin', 'Artvin', 'festival', ['cift-candarma'], 'Çift Candarma Geliyor, Muazzez Türing tarafından Artvin\'de derlendi.'),
  kdCity('rize', 'Rize', 'dugun', ['bir-turku'], 'Bir Türkü Diyeceğim, 7/8\'lik bir Rize türküsüdür.'),
  kdCity('trabzon', 'Trabzon', 'meydan', ['bel-bagimin'], 'Bel Bağımın Tokası, Ahmet Yamacı tarafından Trabzon\'da derlendi.'),
];


// ---------------- Ege Turnesi ----------------
// Muğla'dan başlayıp iç Ege'yi dolaşır; final İzmir'de.
const egCity = (id, name, venue, songs, fact) => ({ id: `eg-${id}`, map: id, name, region: 'Ege', venue, songs, fact });
const EG_LIST = [
  egCity('mugla', 'Muğla', 'kahvehane', ['cokertme'], 'Çökertme, Bodrum ve Milas çevresinde ağızdan ağıza yayılarak bugüne ulaşmış anonim bir türküdür.'),
  egCity('aydin', 'Aydın', 'meydan', ['yeni-cafer'], 'Aydın İçinde Kapalı Çarşı, Yeni Cafer Türküsü olarak da bilinir; Söke\'den derlendi.'),
  egCity('denizli', 'Denizli', 'dugun', ['ak-entari'], 'Ak Entari Geyme Dedim, Denizli\'nin Acıpayam ilçesinden derlenmiş bir zeybektir.'),
  egCity('usak', 'Uşak', 'kahvehane', ['ay-bulutta'], 'Ay Bulutta Bulutta, Nurten İnnap tarafından derlenen bir Uşak türküsüdür.'),
  egCity('afyonkarahisar', 'Afyonkarahisar', 'festival', ['afyonun-ortasinda'], 'Afyon\'un Ortasında Kalesi, Muzaffer Sarısözen\'in Abdullah Uluçelik\'ten derlediği bir türküdür.'),
  egCity('kutahya', 'Kütahya', 'dugun', ['ahmet-bey'], 'Ahmet Bey\'in Bir Küheylan Atı Var, Muzaffer Sarısözen tarafından Kütahya\'da derlendi.'),
  egCity('manisa', 'Manisa', 'kahvehane', ['nalbandim'], 'Aman Aman Nalbandım, Muzaffer Sarısözen\'in Haydar Bayçin\'den derlediği bir zeybektir.'),
  egCity('izmir', 'İzmir', 'meydan', ['abacilar'], 'Abacılar İnişi, İzmir\'in Bergama ilçesinden derlenmiş bir zeybektir.'),
];


// ---------------- Akdeniz Turnesi ----------------
// Kahramanmaraş'tan Hatay'a, oradan kıyı boyunca batıya; final Antalya'da.
const akCity = (id, name, venue, songs, fact) => ({ id: `ak-${id}`, map: id, name, region: 'Akdeniz', venue, songs, fact });
const AK_LIST = [
  akCity('kahramanmaras', 'Kahramanmaraş', 'meydan', ['cesmi-siyahim'], 'İşte Gidiyorum Çeşmi Siyahım, Kahramanmaraş yöresine ait anonim bir türküdür. Çeşm-i siyah: kara göz.'),
  akCity('osmaniye', 'Osmaniye', 'dugun', ['maras-uc-ayagi'], 'Maraş Üç Ayağı, zurna ve davulla çalınan bir oyun havasıdır; Dörtyollu Ali ve Metin Küpeli\'den derlendi.'),
  akCity('hatay', 'Hatay', 'dugun', ['al-mendili'], 'Al Mendili, Antakya\'nın Şenköy yöresinden derlenmiş bir halaydır.'),
  akCity('adana', 'Adana', 'kahvehane', ['geyigin-avina'], 'Ben de Gittim Bir Geyiğin Avına, Ahmet Yamacı\'nın Aziz Şenses\'ten derlediği bir Adana türküsüdür.'),
  akCity('mersin', 'Mersin', 'meydan', ['ak-devem'], 'Ak Devem Düzden Gelir, Mersin\'in Silifke ve Anamur yöresinden derlendi.'),
  akCity('isparta', 'Isparta', 'kahvehane', ['ayva-dibi'], 'Ayva Dibi Serin Olur, Isparta\'nın Eğirdir ilçesinden Muzaffer Sarısözen tarafından derlendi.'),
  akCity('burdur', 'Burdur', 'dugun', ['armut-dalda'], 'Armut Dalda Esniyor, Burdur\'un Tefenni ilçesinden derlenmiş 9/8\'lik bir türküdür.'),
  akCity('antalya', 'Antalya', 'meydan', ['mor-uzumu'], 'Antalya\'nın Mor Üzümü, Antalya\'nın Akseki ilçesinden derlendi.'),
];


// ---------------- Marmara Turnesi ----------------
// İç Marmara'dan Trakya'ya; final İstanbul'da. Yalova için TRT'de anonim nota bulunamadı.
const mrCity = (id, name, venue, songs, fact) => ({ id: `mr-${id}`, map: id, name, region: 'Marmara', venue, songs, fact });
const MR_LIST = [
  mrCity('bilecik', 'Bilecik', 'kahvehane', ['altin-nalin'], 'Altın Nalın Geymiş, Ankara Devlet Konservatuvarı tarafından Bilecik\'te derlendi.'),
  mrCity('sakarya', 'Sakarya', 'dugun', ['elmayi-top'], 'Elmayı Top Top Yapalım, Sakarya\'nın Hendek ilçesinden Muzaffer Sarısözen tarafından derlendi.'),
  mrCity('kocaeli', 'Kocaeli', 'kahvehane', ['uc-guzel'], 'Üç Güzel Oturmuş, Kocaeli\'nin Kandıra ilçesinden derlenmiş bir türküdür.'),
  mrCity('bursa', 'Bursa', 'meydan', ['altini-bozdurayim'], 'Altını Bozdurayım, 1978\'de Bursa\'nın Orhaneli ilçesinden derlendi.'),
  mrCity('balikesir', 'Balıkesir', 'dugun', ['arabam-tasa'], 'Arabam Taşa Geldi, Balıkesir\'in Balya ilçesine bağlı Kayalar köyünden derlendi.'),
  mrCity('canakkale', 'Çanakkale', 'kahvehane', ['dere-boyu'], 'Dere Boyu Saz Olur, Çanakkale\'nin Yenice ilçesinden derlendi.'),
  mrCity('edirne', 'Edirne', 'festival', ['edirnenin-ardi'], 'Edirne\'nin Ardı Bayler, Muzaffer Sarısözen\'in İhsan Köycü\'den derlediği bir türküdür.'),
  mrCity('kirklareli', 'Kırklareli', 'dugun', ['kara-tren'], 'Ah Tren Kara Tren, Kırklareli\'nin Lüleburgaz ilçesinden derlendi.'),
  mrCity('tekirdag', 'Tekirdağ', 'meydan', ['attim-salimi'], 'Attım Şalımı Boynuma, Tekirdağ\'ın Hayrabolu ilçesinden derlendi.'),
  mrCity('yalova', 'Yalova', 'kahvehane', ['sandalim'], 'Yalova 1995\'e kadar İstanbul\'a bağlıydı. Sandalım Geliyor Varda, TRT\'de İstanbul yöresi olarak kayıtlı anonim bir türküdür.'),
  mrCity('istanbul', 'İstanbul', 'konser', ['uskudar', 'turk-marsi', 'canon'], 'Üsküdar\'a Gider İken, İstanbul\'a ait en tanınmış anonim türkülerden biridir.'),
];

// ---------------- Tüm Türkiye Turnesi ----------------
// Eklenen bütün şehirler tek rotada: batıdan doğuya, sonra güneydoğu, final İstanbul'da.
// Yeni bölge eklendikçe şehirleri buraya kendiliğinden girer (ROUTE sırasına göre).
const ROUTE = [
  'mugla', 'aydin', 'izmir', 'manisa', 'kutahya', 'usak', 'denizli', 'afyonkarahisar',
  'eskisehir', 'konya', 'karaman', 'aksaray', 'nigde', 'nevsehir', 'kayseri',
  'kirsehir', 'kirikkale', 'ankara', 'bolu', 'duzce', 'zonguldak', 'bartin', 'karabuk', 'cankiri', 'kastamonu',
  'sinop', 'corum', 'amasya', 'samsun', 'tokat', 'yozgat', 'sivas',
  'ordu', 'giresun', 'trabzon', 'rize', 'artvin', 'gumushane', 'bayburt',
  'malatya', 'elazig', 'tunceli', 'erzincan', 'erzurum', 'kars', 'ardahan', 'igdir', 'agri',
  'van', 'hakkari', 'bitlis', 'mus', 'bingol',
  'siirt', 'sirnak', 'batman', 'mardin', 'diyarbakir', 'adiyaman', 'sanliurfa', 'gaziantep', 'kilis',
  'hatay', 'osmaniye', 'kahramanmaras', 'adana', 'mersin', 'antalya', 'burdur', 'isparta',
  'bilecik', 'sakarya', 'kocaeli', 'yalova', 'bursa', 'balikesir', 'canakkale', 'edirne', 'kirklareli', 'tekirdag',
  'istanbul',
];
const REGIONAL = () => [...DOGU_CITIES, ...GUNEYDOGU_CITIES, ...IC_LIST, ...KD_LIST, ...EG_LIST, ...AK_LIST, ...MR_LIST];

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

export const IC_CITIES = IC_LIST.map((c, i) => ({ ...c, level: levelAt(i, IC_LIST.length) }));
export const MR_CITIES = MR_LIST.map((c, i) => ({ ...c, level: levelAt(i, MR_LIST.length) }));
export const MR_FINAL = {
  id: 'final',
  cityId: 'mr-istanbul',
  venue: 'konser',
  title: 'Marmara Finali: İstanbul Konseri',
  songs: ['uskudar', 'edirnenin-ardi', 'arabam-tasa', 'uc-guzel', 'elmayi-top'],
  level: { mult: 1.0, chords: true, wide: false, label: 'Final' },
};
export const AK_CITIES = AK_LIST.map((c, i) => ({ ...c, level: levelAt(i, AK_LIST.length) }));
export const AK_FINAL = {
  id: 'final',
  cityId: 'ak-antalya',
  venue: 'konser',
  title: 'Akdeniz Finali: Antalya Konseri',
  songs: ['mor-uzumu', 'cesmi-siyahim', 'geyigin-avina', 'ayva-dibi', 'al-mendili'],
  level: { mult: 1.0, chords: true, wide: false, label: 'Final' },
};
export const EG_CITIES = EG_LIST.map((c, i) => ({ ...c, level: levelAt(i, EG_LIST.length) }));
export const EG_FINAL = {
  id: 'final',
  cityId: 'eg-izmir',
  venue: 'konser',
  title: 'Ege Finali: İzmir Konseri',
  songs: ['cokertme', 'abacilar', 'yeni-cafer', 'ahmet-bey', 'ak-entari'],
  level: { mult: 1.0, chords: true, wide: false, label: 'Final' },
};
export const KD_CITIES = KD_LIST.map((c, i) => ({ ...c, level: levelAt(i, KD_LIST.length) }));
export const KD_FINAL = {
  id: 'final',
  cityId: 'kd-trabzon',
  venue: 'konser',
  title: 'Karadeniz Finali: Trabzon Konseri',
  songs: ['bel-bagimin', 'bir-turku', 'cebinde-cakisi', 'atmacayi', 'cift-candarma'],
  level: { mult: 1.0, chords: true, wide: false, label: 'Final' },
};
export const IC_FINAL = {
  id: 'final',
  cityId: 'ic-ankara',
  venue: 'konser',
  title: 'İç Anadolu Finali: Ankara Konseri',
  songs: ['cek-deveci', 'erkilet-guzeli', 'kirsehirin-gulleri', 'yozgat-pinari', 'odam-kirec'],
  level: { mult: 1.0, chords: true, wide: false, label: 'Final' },
};

// Turneler: her biri kendi durakları, finali ve kayıt anahtarıyla.
// unlock: 'count' -> tamamlanan durak sayısı kadar durak açılır (araya şehir eklenince ilerleme bozulmaz)
export const TOURS = [
  { id: 'turkiye', title: 'Tüm Türkiye Turnesi', short: 'Tüm Türkiye', cities: CITIES, final: FINAL, fullMap: true, unlock: 'count' },
  { id: 'ic', title: 'İç Anadolu Turnesi', short: 'İç Anadolu', cities: IC_CITIES, final: IC_FINAL },
  { id: 'ege', title: 'Ege Turnesi', short: 'Ege', cities: EG_CITIES, final: EG_FINAL },
  { id: 'marmara', title: 'Marmara Turnesi', short: 'Marmara', cities: MR_CITIES, final: MR_FINAL },
  { id: 'akdeniz', title: 'Akdeniz Turnesi', short: 'Akdeniz', cities: AK_CITIES, final: AK_FINAL },
  { id: 'karadeniz', title: 'Karadeniz Turnesi', short: 'Karadeniz', cities: KD_CITIES, final: KD_FINAL },
  { id: 'dogu', title: 'Doğu Anadolu Turnesi', short: 'Doğu Anadolu', cities: DOGU_CITIES, final: DOGU_FINAL },
  { id: 'guneydogu', title: 'Güneydoğu Anadolu Turnesi', short: 'Güneydoğu', cities: GUNEYDOGU_CITIES, final: GUNEYDOGU_FINAL },
].filter((t) => t.cities.length > 0);
export const tourById = (id) => TOURS.find((t) => t.id === id) ?? TOURS[0];
export const mapId = (c) => c.map ?? c.id;

export const cityById = (id, tour = TOURS[0]) => tour.cities.find((c) => c.id === id);
export const cityXY = (c) => CITY_XY[mapId(c)];
