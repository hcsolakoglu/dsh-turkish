# Değişiklik günlüğü

## 0.1.0 — 2026-12-14

- İlk sürüm: DSH **0.3.0-rc.2** için Türkçe dil paketi.
- **88 namespace / 5.384 dize** çevrildi (DSH'nin yüklü paketlerindeki tüm `ctx.locale.register`
  sözlükleri; adı `dsh-client-*` olmayan paketler dahil).
- `tr` dili `fallback: en` ile kaydedilir; eksik anahtarlar İngilizceye düşer.
- Çeviri belleği (`en` + `tr`) sayesinde DSH güncellemelerinde bayat çeviri kullanılmaz.
- Açılış ekranı metinleri için opt-in `tools/shell-strings.mjs` (`--check` / `--apply` / `--revert`).
- Deterministik `client.js` üretimi + CI doğrulaması (manifest kimliği, bayt eşitliği, sözlük denetimi).
