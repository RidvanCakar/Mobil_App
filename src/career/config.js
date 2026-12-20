// Kariyer dengesi: bütün sayılar burada. Dengeyi değiştirmek = bu dosyadaki sayıları değiştirmek.

/** Sanatçı seviyeleri: gereken ün ve o seviyedeki bilet fiyatı (₺) */
export const LEVELS = [
  { id: 'sokak', name: 'Sokak Müzisyeni', fame: 0, ticket: 5, icon: '🎒' },
  { id: 'yerel', name: 'Yerel Sanatçı', fame: 50, ticket: 10, icon: '🎵' },
  { id: 'bolge', name: 'Bölge Yıldızı', fame: 150, ticket: 20, icon: '⭐' },
  { id: 'ulusal', name: 'Ulusal Sanatçı', fame: 350, ticket: 40, icon: '🌟' },
  { id: 'efsane', name: 'Efsane', fame: 800, ticket: 80, icon: '👑' },
];

/** Mekânın ün değeri: büyük salon = daha çok ün */
export const VENUE_FAME = { kahvehane: 20, dugun: 30, konservatuvar: 35, meydan: 45, festival: 50, konser: 70 };
export const FINAL_FAME = 120;

/** Yıldız çarpanı (0 yıldız = konser kaybedildi, ün yok) */
export const STAR_MULT = [0, 1, 1.5, 2];
export const OVATION_BONUS = 0.25; // ayakta alkışta ün +%25
export const TIP_BONUS = 0.3; // ayakta alkışta bilet gelirine +%30 bahşiş

/** Aynı konseri tekrar oynayınca gelir her seferinde %20 azalır, en az %40 */
export const REPEAT_DECAY = 0.2;
export const REPEAT_FLOOR = 0.4;

/** Turne durağına girmek için gereken ün (sıradaki ortalama 2 yıldızlık oyunla yetişir) */
export const CITY_FAME_REQ = {
  mugla: 0,
  eskisehir: 20,
  ankara: 50,
  kastamonu: 150,
  sivas: 200,
  erzurum: 230,
  van: 280,
  kahramanmaras: 300,
  istanbul: 350, // Ulusal Sanatçı
  final: 650,
};

/** Yeni oyuncuya başlangıç parası */
export const START_MONEY = 100;
