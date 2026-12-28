# Katkı rehberi

## Tek kural: `client.js` elle düzenlenmez

`client.js` üretilen dosyadır. Çeviri verisi `data/` altındadır:

| Dosya | Rol |
|---|---|
| `data/en-inventory.json` | Desteklenen DSH sürümlerinin birleşik İngilizce metin envanteri (`{ ns: { key: "English" } }`) |
| `data/translation-memory.json` | Çeviriler: `{ ns: { key: { en, tr } } }` — **elle düzenlenen yer** |
| `data/overrides.json` | Terim düzeltmeleri, aynı `{ en, tr }` biçiminde (bellekten öncelikli) |
| `data/version-overlays.json` | Eski DSH sürümleri (`0.3`, `0.2.2`, `0.2.1`, `0.2.0`) için yer tutucu/metin uyumluluk katmanları |

Bir kaydın `en` alanı, `en-inventory.json` içindeki güncel İngilizce metinle **birebir** eşleşmezse
o çeviri kullanılmaz (bayat çeviri koruması). Bu yüzden İngilizce metni değiştirdiyseniz `en`
alanını da güncelleyin, yoksa anahtar İngilizceye düşer ve `audit` "stale" olarak listeler.

## İş akışı

```sh
# 1) data/translation-memory.json içinde ilgili kaydı düzenle
node tools/build.mjs        # client.js yeniden üretilir
node tools/audit.mjs        # eksik / placeholder / CJK / NFC denetimi (hata varsa exit 1)
node tools/verify-bundle.mjs
node --test
```

PR'da **hem** `data/*.json` **hem** yeniden üretilmiş `client.js` bulunmalıdır: CI, `client.js`
dosyasının taze üretimle bayt bayt aynı olduğunu doğrular.

## Terim sözlüğü

Tutarlılık için bu kararlara uyun (yeni terim ekliyorsanız PR açıklamasında belirtin):

| İngilizce | Türkçe |
|---|---|
| agent / subagent | ajan / alt ajan |
| session | oturum |
| workspace | çalışma alanı |
| turn | tur |
| preset | ön ayar |
| skill | beceri |
| plugin / bundle | eklenti / paket |
| tool / tool call | araç / araç çağrısı |
| approval | onay |
| provider | sağlayıcı |
| context | bağlam |
| compact | sıkıştır |
| deliverable | çıktı |
| connector | bağlayıcı |
| timeline | zaman çizelgesi |
| Trajectory | **Trajectory** (özel özellik adı, çevrilmez) |
| Host (uzak makine) | **Host** |
| slot | **slot** |
| registry (npm) | **registry** (kayıt defteri değil) |
| worktree / commit / pull request | İngilizce kalır |

Yer tutucular (`{name}`, `{count}`, `{cwd}`) **birebir** korunur; sırası değişebilir.
Ürün/marka adları (DSH, DeepSeek, Cordis, GitHub, MCP, PTC, VS Code) çevrilmez.
Türkçe yazımda yüzde işareti sayıdan öncedir: `%{percent}`; kesme işareti için düz ASCII `'` kullanılır.

## Yeni DSH sürümü

```sh
node tools/extract.mjs --dsh-root /yol/dsh                  # yeni envanteri çıkarır, farkı raporlar
node tools/extract.mjs --dsh-root /yol/dsh --apply --merge  # çoklu sürüm birleşimini koruyarak envanteri günceller
node tools/build.mjs && node tools/audit.mjs
```

Bilinçli olarak İngilizce kalan dizeler `data/english-by-design.json` içinde listelenir; `audit`,
listede olmayan yeni bir İngilizce metni hata olarak bildirir. `audit` yeni eklenen anahtarları
"missing" olarak listeler; çevirdikçe kapsam artar. Sürüm
yükseltmesinde `package.json` içindeki `engines.dsh` alt sınırı da güncellenir.
