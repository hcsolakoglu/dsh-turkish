# Katkı kontrol listesi

Teşekkürler. PR açmadan önce:

- [ ] Değişiklik `data/translation-memory.json` içinde (`{ "en": "...", "tr": "..." }`); `client.js` elle düzenlenmedi.
- [ ] `node tools/build.mjs` çalıştırıldı ve üretilen `client.js` commit'e eklendi.
- [ ] `node tools/audit.mjs` hatasız (placeholder, CJK, NFC, bilinçli İngilizce listesi).
- [ ] `node tools/verify-bundle.mjs` ve `node --test` geçti.
- [ ] Yeni bir terim önerildiyse `CONTRIBUTING.md` sözlüğüne eklendi ve PR açıklamasında gerekçesi var.
- [ ] Yer tutucular (`{name}`, `{count}` …) korundu; yüzde biçimi `%{percent}`.

Küçük bir metin düzeltmesi için yalnızca ilgili anahtarın `tr` alanını değiştirmek yeterlidir;
`en` alanı DSH'nin güncel metniyle **birebir** kalmalıdır.
