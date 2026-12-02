# Canlı Ekip Kodlama Uygulaması

**Bilisimkod.com: hesap gerektirmeyen, herkese açık canlı ekip kodlama yarışması (ekip.bilisimkod.com).**

Bilisimkod.com LMS'indeki "Ekip Görevi" (Algoritma Adaları ekip modu) bağımsız bir siteye taşındı. Öğretmen oda kurar, 4 haneli kod üretir; öğrenciler kod + ad soyad ile katılır, 2-4 kişilik ekipler aynı haritada ayrı robotları bloklarla ya da Python ile programlar, robotlar birlikte çalışır. Canlı skor ve rapor öğretmen ekranındadır.

## 1. İstem (gereksinim özeti)

Bu bölüm uygulamadan önce yazılan istemdir.

1. **Bağımsız site.** LMS'e dokunmadan, kendi reposu ve kendi veritabanıyla çalışan küçük bir uygulama. Hostinger paylaşımlı hosting'de (PHP 8.2+, SQLite) çalışmalı.
2. **İki giriş, hesap/parola yok.** Açılış sayfasında "Öğretmen / Yönetici" ve "Öğrenci" kartları.
   - Öğretmen: oyunu ayarlar (bölüm aralığı, ekip büyüklüğü 2-4, süre, ekip kurulumu otomatik/elle, arkadaşın kodunun görünürlüğü), 4 haneli kod üretir.
   - Öğrenci: kod + ad soyad ile katılır (LMS'teki `PublicCompetitionController` misafir mantığı).
3. **Mevcut Ekip Görevi akışı aynen.** Lobi, ekip atama/karıştırma, öğrenci atma, ekip içi hızlı mesaj ve ipucu, canlı ekip skoru, rapor ve CSV.
4. **Oyun arayüzü ve motoru yeniden kullanılır.** `public/runner-assets/algoritma-adalari/` (team-ui, team-engine, team-3d, team-levels, blocks, Blockly, three.js) ve sunucu tarafı `TeamCompetitionService`, `TeamLevelCatalog` olduğu gibi taşınır.
5. **Kimlik.** Hesap yok: her ziyaretçiye çerezle anonim bir kimlik verilir (öğretmen ya da misafir). Öğretmen başka cihazdan odasına dönebilsin diye odaya özel bir "yönetici kurtarma bağlantısı" gösterilir. XP / öğrenci raporu yoktur; puanlar yalnızca yarışma sıralamasındadır.
6. **Güvenlik/kötüye kullanım.** Oda oluşturma ve katılım hız sınırlıdır; odada en fazla 300 katılımcı; eski odalar `php artisan ekip:temizle` ile silinir.
7. **Kalite.** PHPUnit testleri; telefon ve masaüstünde tarayıcıda doğrulama; Türkçe karakterler korunur.

## 2. Teknik özet

- Laravel 12 (sadeleştirilmiş), SQLite, veritabanı oturumları. Kuyruk/Redis/e-posta yok.
- Giriş akışı: `GET /` → `/ogretmen` (oda kur) veya `/katil` (kod + ad).
- Öğretmen: `/ogretmen/oda/{id}`, rapor `/ogretmen/oda/{id}/rapor`.
- Öğrenci: `/ogrenci/oda/{id}`.
- Kaynak: LMS `TeamCompetitionController`, `CompetitionController`, `PublicCompetitionController` mantığı korunmuştur; rota adları aynıdır.

## 3. Kurulum (yerel)

```bash
composer install
cp .env.example .env && php artisan key:generate
touch database/database.sqlite
php artisan migrate
php artisan serve
vendor/bin/phpunit
```

## 4. Hostinger'a kurulum (ekip.bilisimkod.com)

1. hPanel → Websites → Subdomains: `ekip` alt alanını oluştur, belge kökü `public_html/ekip-uygulama/public` olsun (ya da aşağıdaki "kök" yöntemi).
2. SSH ile depoyu çek: `git clone https://github.com/dogukangurtekin/ekip-kodlama.git ~/ekip-kodlama`.
3. `composer install --no-dev -o`, `.env` oluştur (`APP_ENV=production`, `APP_DEBUG=false`, `APP_URL=https://ekip.bilisimkod.com`, `DB_DATABASE` = `database.sqlite` mutlak yolu), `php artisan key:generate`, `php artisan migrate --force`.
4. Alt alanın belge kökünü `~/ekip-kodlama/public` klasörüne yönlendir (ya da `domains/ekip.bilisimkod.com/public_html` → symlink).
5. Zamanlanmış görev (isteğe bağlı): günlük `php artisan ekip:temizle`.
