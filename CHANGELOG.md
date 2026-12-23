# Değişiklik günlüğü

## 0.1.1 — 2026-12-23

- DSH **0.3.0-rc.4** desteği: 15 yeni dize çevrildi (bilgisayar kullanımı ilk kullanım bildirimi, geri sayımlı reddetme düğmeleri).
- **91 namespace / 5.450 dize** (5.274 çeviri + 176 bilinçli İngilizce); değişen veya kaldırılan anahtar yok.
- `engines.dsh` alt sınırı `^0.3.0-rc.4` oldu.

## 0.1.0 — 2026-12-14

- İlk sürüm: DSH **0.3.0-rc.2** için Türkçe dil paketi.
- **91 namespace / 5.435 dize** çevrildi (5.259 çeviri + 176 bilinçli İngilizce) (DSH'nin yüklü paketlerindeki tüm `ctx.locale.register`
  sözlükleri; adı `dsh-client-*` olmayan paketler ve `.tsx` istemci dosyaları dahil).
- `tr` dili `fallback: en` ile kaydedilir; eksik anahtarlar İngilizceye düşer.
- Çeviri belleği (`en` + `tr`) sayesinde DSH güncellemelerinde bayat çeviri kullanılmaz.
- Açılış ekranı metinleri için opt-in `tools/shell-strings.mjs` (`--check` / `--apply` / `--revert`).
- Deterministik `client.js` üretimi + CI doğrulaması (manifest kimliği, bayt eşitliği, sözlük denetimi).
