# dsh-turkish — DeepSeek Harness Türkçe arayüz

[English](README.en.md)

[![CI](https://github.com/hcsolakoglu/dsh-turkish/actions/workflows/ci.yml/badge.svg)](https://github.com/hcsolakoglu/dsh-turkish/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/hcsolakoglu/dsh-turkish?display_name=tag)](https://github.com/hcsolakoglu/dsh-turkish/releases)
[![Coverage](https://img.shields.io/badge/kapsam-100%25-brightgreen)]()
[![DSH](https://img.shields.io/badge/DSH-0.3.0--rc.4-blue)]()
[![License](https://img.shields.io/github/license/hcsolakoglu/dsh-turkish)](LICENSE)


**DeepSeek Harness (DSH) Türkçe dil paketi.** DSH'nin web arayüzünü Türkçeye çeviren, tek komutla
kurulan bir istemci eklentisi. Türkçe arayüz arayan DSH kullanıcıları için **91 namespace ve
5.450 dize** ile tam kapsam sunar; kurulum `dsh plugin --profile web add` ile yapılır, npm paketi
yoktur, çalışma zamanı bağımlılığı yoktur.

DeepSeek Harness (`dsh`) web arayüzünün **Türkçe** dil paketi. DSH'nin kendi yerelleştirme
servisini (`ctx.locale.addLanguage` + `ctx.locale.register`) kullanır: çekirdek dosyalara
dokunmaz, bir istemci eklentisi olarak kurulur ve **Ayarlar → Genel → Dil** listesine
"Türkçe" seçeneğini ekler. Türkçe karşılığı olmayan metinler İngilizce görünür.

![Türkçe arayüz — giriş alanı, mod ve izin etiketleri](docs/screenshot-composer.png)


| | |
|---|---|
| Kapsam | **91 namespace · 5.450 dize** — 5.274 çeviri + 176 bilinçli İngilizce (DSH 0.3.0-rc.4) |
| Dil kimliği | `tr` (fallback: `en`) |
| Çalışma zamanı bağımlılığı | yok, kurulum betiği yok |
| Lisans | MIT |
| Desteklenen DSH | `^0.3.0-rc.4` (0.3.x) |
| Node | `^24.22.3 \|\| >=26.13.1` (DSH ile aynı) |

## Kurulum

Depoyu klonlayıp yerel dizinden kurmak en güvenilir yoldur:

```sh
git clone https://github.com/hcsolakoglu/dsh-turkish.git
dsh plugin --profile web add ./dsh-turkish
```

Doğrudan GitHub'dan (pinli etiket önerilir; `main` dalı değişebilir):

```sh
dsh plugin --profile web add "github:hcsolakoglu/dsh-turkish#v0.1.1"
```

Sürüm arşiviyle (proxy/git sorunlarında; `github:` kurulumu git ve GitHub erişimi gerektirir,
kurumsal proxy arkasında `HTTPS_PROXY` ayarlayın): Releases sayfasındaki `dsh-turkish-0.1.1.tgz`
dosyasını indirip

```sh
dsh plugin --profile web add ./dsh-turkish-0.1.1.tgz
```

Kurulumdan sonra DSH'yi yeniden başlat (`dsh --profile web`) ve tarayıcıda **Ayarlar → Genel →
Dil → Türkçe** seç. Arayüz anında değişir, seçim profilin `cordis.patch.yml` dosyasına yazılır.

> **Aynı anda iki Türkçe paketi kurmayın.** İkisi de `tr` kimliğini kaydetmeye çalışır; bu paket
> çakışmayı uyarıya çevirip yalnızca boş namespace'leri doldurur, ama sonuç karışık olur.

## Güncelleme

```sh
dsh plugin --profile web remove dsh-turkish
dsh plugin --profile web add "github:hcsolakoglu/dsh-turkish#vX.Y.Z"
```

DSH 0.3.x yamalarında eklenti çalışmaya devam eder; yeni eklenen metinler İngilizce görünür
(anahtar bazında `en` fallback). 0.4.0 ve sonrasında `engines.dsh` gereği eklenti **devre dışı
kalır**; o sürüm için güncellenmiş paket yayınlanana kadar 0.3.x kullanın.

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
elle düzenlenen tek yer burasıdır. Terim kararları `CONTRIBUTING.md` içindeki sözlükte.
Değişiklikten sonra:

```sh
node tools/build.mjs     # client.js üretir
node tools/audit.mjs     # doğrular (eksik/placeholder/CJK)
node tools/verify-bundle.mjs
node --test
```

`client.js` üretilen dosyadır; PR'a **yeniden üretilmiş hâliyle** eklenir (CI, taze üretimle
bayt bayt aynı olmasını şart koşar).

## Nasıl çalışır

`client.js` tek bir `window.__ModuleLoader__.load` çağrısıdır: `tr` dilini kataloğa ekler ve
her namespace için bir sözlük kaydeder. Çeviri verisi saf JSON'dur; ağ erişimi, DOM erişimi,
dinamik kod değerlendirme yoktur. Üretim deterministiktir (sıralı anahtarlar, LF, zaman damgası
yok) — bu yüzden dosyanın içeriği diff'te incelenebilir.

## Lisans

MIT — bkz. [LICENSE](LICENSE). İngilizce arayüz metinleri DeepSeek Harness projesine aittir
(MIT); bu paket yalnızca Türkçe çevirileri ve dağıtım iskeletini içerir.
