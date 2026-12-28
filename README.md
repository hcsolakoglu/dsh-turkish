# dsh-turkish — DeepSeek Harness Türkçe arayüz

[English](README.en.md)

[![CI](https://github.com/hcsolakoglu/dsh-turkish/actions/workflows/ci.yml/badge.svg)](https://github.com/hcsolakoglu/dsh-turkish/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/hcsolakoglu/dsh-turkish?display_name=tag)](https://github.com/hcsolakoglu/dsh-turkish/releases)
[![Coverage](https://img.shields.io/badge/kapsam-100%25-brightgreen)]()
[![DSH](https://img.shields.io/badge/DSH-0.2%20%7C%200.3%20%7C%200.4%2B-blue)]()
[![License](https://img.shields.io/github/license/hcsolakoglu/dsh-turkish)](LICENSE)


**DeepSeek Harness (DSH) Türkçe dil paketi.** DSH'nin web arayüzünü Türkçeye çeviren, tek komutla
kurulan ve **DSH 0.2, 0.3 ve 0.4+ sürümlerinin tamamıyla uyumlu** bir istemci eklentisi.
**99 namespace, 6.145 dize** ve **216 sürüm uyumluluk katmanı kaydı** ile tam kapsam sunar;
kurulum `dsh plugin --profile web add` ile yapılır, çalışma zamanı bağımlılığı yoktur.

DeepSeek Harness (`dsh`) web arayüzünün **Türkçe** dil paketi. DSH'nin kendi yerelleştirme
servisini (`ctx.locale.addLanguage` + `ctx.locale.register`) kullanır: çekirdek dosyalara
dokunmaz, ayarları bozmaz, bir istemci eklentisi olarak kurulur ve **Ayarlar → Genel → Dil**
listesine "Türkçe" seçeneğini ekler. Türkçe karşılığı olmayan metinler İngilizce görünür.

![Türkçe arayüz — giriş alanı, mod ve izin etiketleri](docs/screenshot-composer.png)


| | |
|---|---|
| Kapsam | **99 namespace · 6.145 dize** — 5.955 çeviri + 190 bilinçli İngilizce (DSH 0.2 / 0.3 / 0.4+) |
| Sürüm katmanları | **216 kayıt** (`0.3`, `0.2.2`, `0.2.1`, `0.2.0` için otomatik yer tutucu ve metin uyumu) |
| Dil kimliği | `tr` (fallback: `en`) |
| Çalışma zamanı bağımlılığı | yok, kurulum betiği yok |
| Lisans | MIT |
| Desteklenen DSH | `>=0.2.0-0 <1.0.0-0` (DSH 0.2.x, 0.3.x, 0.4.x ve 0.x sürümleri) |
| Node | `>=22` |

## Kurulum

Depoyu klonlayıp yerel dizinden kurmak en güvenilir yoldur:

```sh
git clone https://github.com/hcsolakoglu/dsh-turkish.git
dsh plugin --profile web add ./dsh-turkish
```

Doğrudan GitHub'dan (pinli etiket önerilir; `main` dalı değişebilir):

```sh
dsh plugin --profile web add "github:hcsolakoglu/dsh-turkish#v0.2.0"
```

Sürüm arşiviyle (proxy/git sorunlarında; `github:` kurulumu git ve GitHub erişimi gerektirir,
kurumsal proxy arkasında `HTTPS_PROXY` ayarlayın): Releases sayfasındaki `dsh-turkish-0.2.0.tgz`
dosyasını indirip

```sh
dsh plugin --profile web add ./dsh-turkish-0.2.0.tgz
```

Kurulumdan sonra DSH'yi yeniden başlat (`dsh --profile web`) ve tarayıcıda **Ayarlar → Genel →
Dil → Türkçe** seç. Arayüz anında değişir, seçim profilin `cordis.patch.yml` dosyasına yazılır.

> **Aynı anda iki Türkçe paketi kurmayın.** İkisi de `tr` kimliğini kaydetmeye çalışır; bu paket
> çakışmayı uyarıya çevirip yalnızca boş namespace'leri doldurur, ama sonuç karışık olur.

## Çoklu sürüm uyumluluğu nasıl çalışır?

Tek bir `dsh-turkish` paketi DSH **0.2.x**, **0.3.x** ve **0.4.x+** sürümlerinin tümünde
ayarlarınızı bozmadan çalışır:

- **Birleşik sözlük:** `0.2.x` ve `0.3.x`'te olup `0.4.x`'te kaldırılan veya yeniden adlandırılan
  namespace ve anahtarlar (`workflowRun`, `sidebarSourcePreview`, `settings.pluginInventory`,
  `settings.plugins` vb.) ile `0.4.0-rc.1`'de yeni eklenenler (`codeViewer`, `worktreeUi`,
  yardımcı modeller, çok klasörlü çalışma alanları, tam metin oturum araması vb.) tek sözlükte
  birleştirilmiştir. Kullanılmayan anahtarlar DSH tarafından yok sayılır.
- **Otomatik sürüm katmanları (`data/version-overlays.json`):** Bazı anahtarların yer tutucuları
  sürümler arasında değişmiştir (ör. `0.3` → `0.4`'te `{count}` / `{reason}`, `0.2.2` → `0.2.3+` / `0.3`'te
  `{forge}` / `{noun}`, `0.2.0` → `0.2.1`'de `{duration}` / `{peers}`). Eklenti, çalışma zamanında
  `window.__DSH_BOOT__.release.version` değerini okuyarak yalnızca ilgili sürüm katmanını uygular;
  `0.2.0-rc.1`, `0.2.1-rc.5`, `0.2.2-rc.5`, `0.2.3-alpha.*`, `0.3.x` ve `0.4.x` sürümlerinde ham `{...}`
  yer tutucusu görünmez (yalnızca `WebBootRelease` öncesi ara ön sürümler olan `0.2.0-rc.2` / `0.2.1-alpha.1..3`
  ile `0.2.2-rc.1`'de 1-2 dizede sürüm ayrımı yapılamayabilir).
- **İleri uyumluluk:** Yeni bir `0.4.x` veya `0.5.x` sürümünde eklenen henüz çevrilmemiş metinler
  anahtar bazında İngilizceye (`fallback: en`) düşer.

## Güncelleme

```sh
dsh plugin --profile web remove dsh-turkish
dsh plugin --profile web add "github:hcsolakoglu/dsh-turkish#v0.2.0"
```

## Kaldırma

```sh
dsh plugin --profile web remove dsh-turkish
```

Ardından DSH'yi yeniden başlat ve tarayıcıyı yenile. Dil seçimi tarayıcı varsayılanına döner
(çoğu kullanıcıda İngilizce).

## Bilinen sınırlar

- **Açılış ekranı** (`Loading plugins…`, `Failed to load plugins`) DSH'nin kendi shell
  bundle'ında sabittir ve dil API'sinden geçmez. `tools/shell-strings.mjs` bunları opt-in yamalar; klonlanmış depoda:
  `node tools/shell-strings.mjs --dsh-root <kurulu dsh> --check|--apply|--revert`. DSH yükseltmesi yamayı sıfırlar.
- **Üçüncü parti eklentiler** kendi arayüz metinlerini paketlerinde sabit tutuyorsa (dil API'sine
  kaydolmuyorlarsa) bu paket onları çeviremez.
- **Host tarafından gelen metinler** (araç açıklamaları, çalışma zamanı hata iletileri) ve
  model çıktıları kapsam dışıdır.
- Marka/ürün adları, protokol adları, URL'ler, dosya yolları ve komut yazımları
  (`goal`, `plan`, `compact`, …) bilinçli olarak İngilizce kalır.

## Katkı

Sözlük `data/translation-memory.json` içinde `{ "en": "...", "tr": "..." }` kayıtlarıdır;
sürüm farkları ise `data/version-overlays.json` içinde tutulur. Terim kararları `CONTRIBUTING.md`
içindeki sözlükte. Değişiklikten sonra:

```sh
node tools/build.mjs     # client.js üretir
node tools/audit.mjs     # doğrular (eksik/placeholder/CJK/katman)
node tools/verify-bundle.mjs
node --test
```

`client.js` üretilen dosyadır; PR'a **yeniden üretilmiş hâliyle** eklenir (CI, taze üretimle
bayt bayt aynı olmasını şart koşar).

## Nasıl çalışır

`client.js` tek bir `window.__ModuleLoader__.load` çağrısıdır: `tr` dilini kataloğa ekler,
gerekirse çalışan DSH sürümünün uyumluluk katmanını birleştirir ve her namespace için sözlüğü
kaydeder. Çeviri verisi saf JSON'dur; ağ erişimi, DOM erişimi, dinamik kod değerlendirme yoktur.
Üretim deterministiktir (sıralı anahtarlar, LF, zaman damgası yok) — bu yüzden dosyanın içeriği
diff'te incelenebilir.

## Lisans

MIT — bkz. [LICENSE](LICENSE). İngilizce arayüz metinleri DeepSeek Harness projesine aittir
(MIT); bu paket yalnızca Türkçe çevirileri ve dağıtım iskeletini içerir.
