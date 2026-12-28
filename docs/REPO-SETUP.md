# Depo kurulumu — SEO ve GitHub en iyi pratikleri

Public depo olarak bulunabilirlik, GitHub araması (ad + açıklama + topics + README) ve Google
indekslemesi (README metni) üzerinden gelir. Aşağıdaki ayarlar bir kez yapılır.

## 1) Depoyu oluştur

```sh
cd dsh-turkish
gh repo create dsh-turkish --public \
  --description "DeepSeek Harness (DSH 0.2 / 0.3 / 0.4+) web arayüzü için Türkçe dil paketi — 99 namespace, 6.145 dize. Universal Turkish language pack for DSH." \
  --source=. --remote=origin --push
```

Açıklama 160 karakterin altında tutuldu: GitHub arama sonuçlarında kısaltılmadan görünür ve
hem Türkçe hem İngilizce arama terimlerini (`türkçe`, `turkish`, `language pack`, `DSH`,
`DeepSeek Harness`) içerir.

## 2) Topics (en fazla 20, küçük harf, tire)

```sh
gh api -X PUT repos/hcsolakoglu/dsh-turkish/topics \
  -f "names[]=dsh" -f "names[]=deepseek" -f "names[]=deepseek-harness" \
  -f "names[]=turkish" -f "names[]=turkce" -f "names[]=localization" \
  -f "names[]=i18n" -f "names[]=language-pack" -f "names[]=locale" \
  -f "names[]=tr" -f "names[]=plugin" -f "names[]=ui"
```

## 3) Depo ayarları (web arayüzü)

- **Social preview**: Settings → Social preview → `docs/social-preview.png` (1280×640) yükle.
  Bu görsel paylaşımlarda kart olarak çıkar; yükleme API'si yok, web'den yapılır.
- **Wiki / Projects**: kapat (kullanılmayan bölümler boş görünmesin).
- **Issues**: açık; şablonlar `.github/ISSUE_TEMPLATE/` altında hazır.
- **Releases**: etiket atıldığında `.github/workflows/release.yml` arşiv + `SHA256SUMS.txt` üretir.
- **Default branch**: `main`.

## 4) İlk sürüm

```sh
git tag v0.2.0
git push origin v0.2.0
```

Release iş akışı `dsh-turkish-0.2.0.tgz` ve `SHA256SUMS.txt` dosyalarını yayına ekler.

## 5) Aramada öne çıkma kontrol listesi

- [x] Depo adı kısa ve anahtar kelimeli: `dsh-turkish`
- [x] Açıklama: Türkçe + İngilizce terimler, 160 karakter altı
- [x] Topics: 12 adet, arama terimleriyle eşleşiyor
- [x] README ilk paragrafı anahtar kelimeleri doğal biçimde içeriyor
- [x] Rozetler: CI, sürüm, kapsam, DSH sürümü, lisans
- [x] LICENSE, SECURITY.md, CODE_OF_CONDUCT.md, CONTRIBUTING.md, CHANGELOG.md
- [x] Issue şablonları (hata + çeviri) ve iletişim bağlantısı
- [x] Sosyal önizleme görseli (`docs/social-preview.png`)
- [ ] Yayın sonrası: depoyu `dshfind.com` gibi DSH eklenti dizinlerine ekle (varsa kategori: localization)
