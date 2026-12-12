# Ofis

Claude Code için piksel çizimli bir ofis paneli. Claude çalışırken sohbetin yanında küçük bir ofis sahnesi açılır: gözlüklü müdür (Claude) masasında dosya okur, yazar, internette arar ya da düşünür. Claude yan ajan başlattığında boş masalara yeni çalışanlar oturur, işlerini bitirince sevinip ofisten ayrılır. Çizimin altında kimin ne yaptığı Türkçe yazılır ve saatli kısa bir günlük tutulur.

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
