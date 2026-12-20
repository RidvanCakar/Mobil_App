# Mimari

Piyano Sahnesi: Phaser 3 (oyun) + düz DOM (menüler) + Vite. Capacitor ile iPhone'a paketlenir.

## Katmanlar

```
src/
├── main.js              Giriş: sekmeler (Turne | Serbest | Piyano), ses düğmesi, lisanslar
├── app/
│   ├── session.js       Phaser oyununu bir kez kurar; şarkı başlatır, tekrar çalar, menüye döner
│   └── careerState.js   Tek kariyer durumu (oku/yaz/dinle), kuşanılan görünüm
├── ui/                  DOM ekranları (Phaser'dan bağımsız)
│   ├── tourView.js      Anadolu Turnesi: harita, duraklar, otobüs, kartpostallar, final
│   ├── freePlay.js      Serbest mod: zorluk + repertuvar (can sistemi)
│   ├── results.js       Ortak sonuç penceresi (kariyer özeti dahil)
│   ├── careerBar.js     Üstteki seviye/ün/para şeridi ve kariyer basamakları
│   ├── shopView.js      Mağaza sekmesi
│   ├── levelUp.js       Seviye atlama kutlaması
│   └── format.js        Ortak biçimlendirme
├── game/                Oyun içi
│   ├── GameScene.js     Karolar, uzun karolar, canlar; konser modunda coşku metresi + seyirci
│   ├── concert.js       ConcertState: coşku, kombo, seyirci ayrılması, yıldızlar (SAF MANTIK)
│   ├── Crowd.js         Seyirci ve mekân çizimi, tepkiler (Phaser)
│   └── venues.js        Altı mekânın verisi
├── career/              Kariyer (SAF MANTIK, Node'da test edilir)
│   ├── config.js        Bütün denge sayıları: seviyeler, ün değerleri, bilet fiyatları, durak ün şartları
│   ├── fame.js          Ün ve bilet geliri formülleri
│   ├── shop.js          Mağaza kataloğu: piyano görünümü, sahne ışığı, afiş
│   ├── career.js        applyConcert, satın alma/kuşanma, kilitler, kayıt doğrulama, eski oyuncu geçişi
│   └── store.js         localStorage 'career:v1' (turne kaydına dokunmaz)
├── tour/                Turne verisi ve mantığı (SAF MANTIK, Node'da test edilir)
│   ├── cities.js        Rota, mekân, zorluk eğrisi, final
│   ├── progress.js      İlerleme: kilit açma, yıldız, kartpostal, final (değişmez nesneler)
│   ├── medley.js        Finaldeki türkü potpurisi
│   ├── concerts.js      Durak → oyun parametreleri (şarkı, zorluk, mekân)
│   ├── store.js         localStorage kaydı ('tour:v1', sanitize ile)
│   ├── turkeyMap.js     ÜRETİLMİŞ: Türkiye SVG yolu + şehir koordinatları
│   └── cityCoords.js    Şehirlerin enlem/boylamı (harita üretimi için)
├── audio.js             Salamander piyano örnekleri, playChunk
├── crowdAudio.js        Seyirci sesleri (alkış, ıslık, uğultu): WebAudio ile sentezlenir, dosya yok
├── songs.js / songData.js / turkuData.js   Repertuvar
└── piano.js, storage.js, notes.js
```

## Bağımlılık kuralı

`tour/*` ve `game/concert.js` hiçbir DOM veya Phaser kodu içermez. Böylece kurallar
(coşku, kilit açma, yıldız, potpuri) `node --test` ile tarayıcısız test edilir.
Görüntü katmanları (`Crowd.js`, `tourView.js`) yalnızca bu mantığın ürettiği **olayları**
çizer: `cheer`, `applause`, `murmur`, `leave`, `walkout`, `stand`, `sit`, `lightsOn`, `lightsOff`.

## Konser akışı

1. `tourView` → `concertParams(city, song)` → `startSession({ song, diff, concert, labels })`
2. `GameScene` her doğru dokunuşta `concert.hit()`, her hatada `concert.miss()` çağırır
3. Dönen olaylar `Crowd.react()` ile seyirciye ve `crowdAudio` ile sese dönüşür
4. Coşku 0 olursa ya da herkes giderse konser biter (turnede can yok, coşku var)
5. Sonuç `recordResult()` ile kaydedilir; değişiklikler (yeni durak, kartpostal, final) sonuç penceresinde gösterilir

## Komutlar

```
npm run dev        # geliştirme sunucusu
npm test           # birim testleri (konser + turne)
npm run build      # üretim derlemesi
node tools/make-map.mjs      # turkeyMap.js'i yeniden üret
python3 tools/turkuler.py    # turkuData.js'i yeniden üret
```

Tarayıcıda `?test` parametresiyle `window.__game` açılır (otomatik testler için).

## Kariyer akışı

1. Turne konseri biter → `tourView` sonucu önce turneye (`recordResult`), sonra kariyere (`applyConcert`) işler.
2. `applyConcert` ün (sadece rekoru geçen kısım), bilet geliri (tekrar azalması, bahşiş, afiş) ve seviye atlamayı döndürür.
3. Durağa girmek için hem rota (önceki durak) hem ün şartı (`config.CITY_FAME_REQ`) gerekir.
4. `GameScene` ekonomiyi bilmez; sadece `cfg.theme` (piyano görünümü) ve `cfg.light` (sahne ışığı) alır.
