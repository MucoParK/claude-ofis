# Ofis

Claude Code için piksel çizimli, canlı bir ofis paneli. Claude çalışırken sohbetin yanında küçük bir ofis açılır ve içeride olan biteni izlersiniz:

- **Müdür (Claude)** masasında okur, yazar, arar, düşünür. İş bitince kutlar, boşta kalınca kahve almaya gider.
- **Çalışanlar** (yan ajanlar) kapıdan girip masalarına yürür. İşleri bitince dosyayı müdüre bırakıp çıkarlar. Altı masa vardır, fazlası sırada bekler.
- **Tahta** şu anki işi, süreyi, biten iş, ekip ve hata sayısını gösterir.
- **Oda** saate göre değişir: sabah, gün, akşam, gece. Gece dolu masaların lambası yanar. Ofis boşken kedi uyur.
- **Hata** olunca ekran kırmızı yanar.

Çizimin altındaki listede bir kişiye basınca görevi ve son adımları açılır.

## Kurulum

Claude Code terminalinde:

```
/plugin install ofis --marketplace MucoParK/claude-ofis
```

Pazar yerini eklemek için `y`, ardından kapsam olarak kullanıcıyı (user) seçin.

Kabuktan:

```
claude plugin install ofis --marketplace MucoParK/claude-ofis
```

Claude masaüstü uygulamasında: mesaj kutusunun yanındaki **+** → **Plugins** → **Add marketplace** ile `MucoParK/claude-ofis` ekleyin, sonra **Add plugin**.

## Kullanım

Panel her oturumun başında kendiliğinden açılır. Kapanırsa `/ofis` yazın. Çizim masaüstü uygulamasında görünür; terminalde yalnızca yazı satırları çıkar.
