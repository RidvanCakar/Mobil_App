// Mağaza kataloğu. Ürünler oynanışı kolaylaştırmaz: görünüm, ışık ve tek kullanımlık afiş.
// Piyano görünümü renkleri GameScene'e "theme" olarak gider.

export const PIANO_SKINS = [
  {
    id: 'gece', name: 'Gece Mavisi', price: 0, desc: 'Varsayılan konser piyanosu.',
    theme: { tile: 0x1d2230, stroke: 0xe8c26a, accent: 0xe8c26a, hold: 0x2a2414, bgTop: 0x10121a, bgBottom: 0x07080c, lane: 0x222633 },
  },
  {
    id: 'fildisi', name: 'Fildişi', price: 300, desc: 'Krem tuşlar, koyu sahne. Göz yormayan klasik görünüm.',
    theme: { tile: 0xe9e2d0, stroke: 0x8c7a55, accent: 0xb8862a, hold: 0x5a4a2a, bgTop: 0x15161b, bgBottom: 0x0b0b0e, lane: 0x26272e },
  },
  {
    id: 'ceviz', name: 'Ceviz Ağacı', price: 800, desc: 'Sıcak ahşap tonları, bakır kenarlar.',
    theme: { tile: 0x4a2f1f, stroke: 0xd08a4e, accent: 0xe0a060, hold: 0x2e1d12, bgTop: 0x1a120d, bgBottom: 0x0c0806, lane: 0x2c2018 },
  },
  {
    id: 'yakut', name: 'Yakut Lake', price: 1500, desc: 'Parlak kırmızı lake, gümüş kenarlar.',
    theme: { tile: 0x5c1420, stroke: 0xd9dde6, accent: 0xff6b7a, hold: 0x3a0c14, bgTop: 0x160b0e, bgBottom: 0x090507, lane: 0x2a171b },
  },
  {
    id: 'altin', name: 'Altın Kuyruklu', price: 5000, minLevel: 'efsane', desc: 'Sadece efsanelere: altın varak piyano.',
    theme: { tile: 0x3a2e12, stroke: 0xffd86b, accent: 0xffd86b, hold: 0x55431a, bgTop: 0x17130a, bgBottom: 0x0a0805, lane: 0x2e2614 },
  },
];

export const STAGE_LIGHTS = [
  { id: 'sicak', name: 'Sıcak Spot', price: 0, desc: 'Varsayılan sarı sahne ışığı.', light: { colors: [0xffe2a0], sweep: 0 } },
  { id: 'caz', name: 'Caz Mavisi', price: 400, desc: 'Yavaş dönen mavi spotlar.', light: { colors: [0x6aa8ff, 0x9fd0ff], sweep: 0.5 } },
  { id: 'disko', name: 'Renkli Spotlar', price: 1200, desc: 'Kombo yükseldikçe renk değiştiren ışıklar.', light: { colors: [0xff5a8a, 0x5ad1ff, 0xffd35a, 0x8aff7a], sweep: 1 } },
  { id: 'havaifisek', name: 'Havai Fişek Finali', price: 2500, minLevel: 'ulusal', desc: 'Ayakta alkışta sahnede havai fişek.', light: { colors: [0xffe2a0, 0xffb86a], sweep: 0.3, fireworks: true } },
];

/** Tek kullanımlık afişler: bir sonraki konserin bilet gelirini artırır */
export const POSTERS = [
  { id: 'mahalle', name: 'Mahalle Afişi', price: 60, boost: 0.15, desc: 'Sonraki konserde +%15 bilet geliri.' },
  { id: 'radyo', name: 'Radyo Reklamı', price: 250, boost: 0.3, desc: 'Sonraki konserde +%30 bilet geliri.' },
  { id: 'tv', name: 'TV Reklamı', price: 800, boost: 0.5, minLevel: 'bolge', desc: 'Sonraki konserde +%50 bilet geliri.' },
];

export const CATALOG = { skin: PIANO_SKINS, light: STAGE_LIGHTS, poster: POSTERS };
export const itemById = (kind, id) => CATALOG[kind]?.find((x) => x.id === id) ?? null;
export const DEFAULT_SKIN = 'gece';
export const DEFAULT_LIGHT = 'sicak';
