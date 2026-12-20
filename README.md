# Alarmlar Sustu

Yazılım mühendisliği öğrencileri için seçimli hikâye uygulaması. Oyuncu, kurgusal Ada Hastanesi'nin yenidoğan yoğun bakımında nöbetçi yazılımcıdır. Alarm servisi sessizce durmuştur ve üç mühendislik kararı (mimari, test, KVKK) verilir. Her karardan sonra uygulama "Ne oldu?" ve "Neden oldu?" gösterir. AI tutor cevabı söylemez, düşündüren sorular sorar.

Not: Hastane, bebekler ve tüm veriler kurgusaldır. Gerçek hasta verisi yoktur.

## Bağlantılar

- Çalışan uygulama (AI Studio): https://alarmlar-sustu.ai.studio
- Tasarım (Stitch): https://stitch.google.com/projects/608603315680857711
- Demo video (Cypress koşusu, 27 sn): https://github.com/eceyologlu2003-bot/alarmlar-sustu/blob/main/cypress/videos/alarmlar.cy.js.mp4

## Dosyalar

- `spec.md`: problem, kapsam dışı, 5 kabul örneği, akış şeması
- `DESIGN.md`: renkler, yazı tipleri, bileşenler
- `eval.md`: tutor değerlendirmesi (20 öğrenci cevabı, önce/sonra)
- `src/`, `server.ts`: uygulama kodu

## Yapmadığım 3 özellik

1. **Skor tablosu:** Amaç yarışmak değil kararların sonuçlarını anlamak, puan oyuncuyu doğru şıkkı tahmine iter.
2. **Birden fazla hastane senaryosu:** Tek senaryoda 3 kararı ve tutor'u iyi ölçmek, senaryo çoğaltmaktan daha değerli.
3. **Başka dilde oynama:** Hedef kitle Türkçe konuşan öğrenciler ve KVKK konusu Türkiye'ye özgü.

## Testleri çalıştırma

Testler `cypress/e2e/alarmlar.cy.js` içinde, canlı uygulamaya karşı çalışır:

    npm install cypress --save-dev
    npx cypress run
