# Güvenlik politikası

Bu paket **ağ erişimi yapmaz, dosya yazmaz, kod değerlendirmez**. `client.js` yalnızca
`window.__ModuleLoader__.load` çağrısıyla `tr` dilini ve sözlükleri kaydeder; veri saf JSON'dur.

## Doğrulama

Her sürümde CI şunları koşar ve geçmeden yayın yapılmaz:

```sh
node tools/build.mjs
git diff --exit-code -- client.js     # commit edilen bundle, taze üretimle bayt bayt aynı
node tools/audit.mjs                  # sözlük tutarlılığı (placeholder, CJK, NFC)
node tools/verify-bundle.mjs          # paket adı = loader id = patch satırı; yasak API yok
node --test
```

Şablon (`tools/build.mjs` içindeki `render`) yalnızca `__ModuleLoader__.load`, `ctx.locale.addLanguage`
ve `ctx.locale.register` kullanır. `fetch`, `eval`, `Function`, DOM ve depolama API'leri yoktur;
`verify-bundle.mjs` şablonu her koşuda bu açıdan tarar.

## Bildirim

Bir güvenlik sorunu bulursan **public issue açma**; deponun *Security → Report a vulnerability*
sekmesini kullan ya da doğrudan `@hcsolakoglu` hesabına GitHub üzerinden yaz.
