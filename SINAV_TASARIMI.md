# Sınav Tasarımı: Beni Ölçen 1 Sayfalık Vize Sorusu

**Fikir.** Ezber soruları ("diferansiyel test nedir?") tanımı ölçer, gerekçeyi ölçmez. Ben her şıkta *neden* sorardım ve cevabı kendi projemdeki gibi **bir kararın bedeline** bağlardım. Soru, sınıfta yaptığımız kapalı kitap provası gibi bir senaryoya dayanır ama ezberlenebilecek tek bir doğru cümle bırakmaz. Her şık, bir kavramın *sınırını* sorar.

## Soru (25 puan, 20 dk)

Bir ekip, yenidoğan yoğun bakımda alarm kararı veren eski servisi (`alarm_var_mi(nabiz, spo2) -> bool`, sabit eşikli kural) bir ONNX modeliyle değiştiriyor. Yeni model alarm olasılığı döndürüyor, eşik 0,50. Ekip eski servisi "doğru" kabul ediyor.

**a)** Eski ve yeni servisi yan yana koşan bir diferansiyel test tasarlayın. Kaç girdi üretirsiniz, girdileri nasıl seçersiniz (rastgele mi, sınır değerleri mi)? Neden? *(5)*

**b)** Test kahini (oracle) eski servis. Bu kahin hangi durumda sizi yanıltır? Yanılma riskini nasıl azaltırsınız? *(5)*

**c)** sklearn ile ONNX çıktıları arasında 3e-8 fark çıktı. Toleransı 0 yapmak neden yanlış, 0,05 yapmak neden yanlış? Olasılık 0,4999 ile 0,5001 çıktığında sonuç sınıf olarak farklıysa ne yaparsınız? *(8)*

**d)** Eski servisin bilinen bir hatası var: SpO2 verisi eksikse alarm vermiyor. Bunu yeni sürümde değiştirmeden önce hangi testi yazarsınız, karakterizasyon testi mi regresyon testi mi? Farkı bir cümleyle söyleyin. *(4)*

**e)** Tüm testler geçti ve doğruluk %97. Servis yine de hastanede kullanıma hazır olmayabilir. Doğrulama (verification) ile geçerleme (validation) ayrımıyla gerekçelendirin. *(3)*

## Beklenen temel kavramlar

- **a)** Girdi uzayında sınırlar ve eşik çevresi daha değerli (rastgele 300 girdi eşiğe hiç dokunmayabilir). Örtük beklenti: sayıyı değil, *kapsamayı* gerekçelendirmek.
- **b)** Kahin "doğru" değil, "referans". İkisi aynı hatayı paylaşabilir. Azaltma: bağımsız ikinci kahin, klinik kural tablosu, elle seçilmiş örnekler.
- **c)** Kayan nokta (float32) hataları kaçınılmaz, 0 gereksiz kırılganlık; çok geniş tolerans gerçek bir hatayı saklar. Karar sınırında *olasılık* paritesi ile *karar* paritesi ayrı raporlanır.
- **d)** Karakterizasyon testi mevcut davranışı (hatalı bile olsa) kayda geçirir. Regresyon testi daha önce *doğru* olan davranışın bozulmadığını korur.
- **e)** Doğrulama "ürünü doğru mu yaptık?", geçerleme "doğru ürünü mü yaptık?". Gerçek hasta verisinde ölçülmemiş bir model geçerlenmemiştir.

## Çeldiriciler (öğrencinin düşebileceği tuzaklar)

1. "Tolerans 0 olmalı, yoksa test anlamsız." (c)
2. "Eski sistem kesin doğrudur." (b)
3. "Tüm testler geçti, yani sistem doğru." (e)
4. "Doğruluk yüksek, o zaman geçerli." (e)
5. Karakterizasyon ile regresyon testini aynı sanmak. (d)

## Neden böyle?

Ezberleyen öğrenci her şıkta tanımı yazar ama *gerekçeyi* yazamaz. Kısmi puan gerekçeye verilir, tanıma değil. Bu, bu ödevde yaşadığım tuzakları da yansıtır: doğruluğun eşiği geçememesi, tolerans seçimi ve tüm verinin sentetik olması, "ölçtük" ile "geçerledik" arasındaki farkı bana gösterdi.