# Değişiklik günlüğü

## 0.2.0 — 2026-12-28

- **Çoklu DSH sürümü desteği (`0.2.x` / `0.3.x` / `0.4.x`+):** `engines.dsh` aralığı `>=0.2.0-0 <1.0.0-0`, `engines.node` ise `>=22` olarak güncellendi.
- **DSH 0.4.0-rc.1 tam kapsamı:** Yeni `codeViewer` (CodeMirror dosya önizleme/arama) ve `worktreeUi` (Git worktree yönetimi) namespace'leri, yardımcı model yapılandırması (`settings.models`), çok klasörlü çalışma alanları (`workspace`, `sessionPanel`), yenilenen çift sütunlu eklenti yöneticisi (`pluginManager`), oturum tam metin araması, yeni MCP içe aktarma kaynakları (`Antigravity`, `Kimi Code`, `ZCode`) ve isteğe bağlı resmî paketler (`imConnector`, `sidechat`, `claude-code-mods`) eklendi.
- **DSH 0.2.x geriye dönük tam kapsamı:** `0.2.0-rc.1`, `0.2.1-rc.5` ve `0.2.2-rc.5` sürümlerinde yer alıp sonradan kaldırılan veya yeniden adlandırılan namespace ve anahtarlar (`settings.pluginInventory`, `settings.plugins`, `workflowRun`, `sidebarSourcePreview` vb.) birleşik sözlüğe eklendi.
- **Sürüm duyarlı uyumluluk katmanları (`data/version-overlays.json`):** `client.js`, çalışma zamanında `window.__DSH_BOOT__.release.version` üzerinden DSH sürümünü okuyup yalnızca yer tutucu veya ifade farkı bulunan anahtarlar için uygun sürüm katmanını (`0.3`, `0.2.2`, `0.2.1`, `0.2.0`) uygular (`0.2.3-alpha.*` dahil `0.3` şemasına yönlendirilir; yalnızca `WebBootRelease` öncesi ara ön sürümler olan `0.2.0-rc.2` ve `0.2.1-alpha.1..3` sürüm numarası yayımlamadığından `0.2.0` katmanına düşer).
- **Toplam kapsam:** **99 namespace / 6.145 dize** (5.955 çeviri + 190 bilinçli İngilizce) + **216 sürüm katmanı kaydı**, %100 kapsam ve 0 denetim hatası.
- `ctx.locale` / `ctx.effect` için savunmacı çalışma zamanı kontrolleri ve `tools/extract.mjs --merge` birleştirme modu eklendi.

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
