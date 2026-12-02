<?php

namespace App\Support;

/**
 * Ekip Görevi bölüm kataloğu (sunucu tarafı). Bölümlerin kendisi public/runner-assets/algoritma-adalari/team-levels.js içindedir;
 * bu liste onunla AYNI olmalıdır (tests/js/team-catalog.test.js denetler). version değişirse programların hash'i de değişir.
 */
class TeamLevelCatalog
{
    public const GAME_SLUG = 'algoritma-adalari';

    public const LEVELS = [
        'T01' => ['robots' => 2, 'version' => 1, 'title' => 'Paralel Yollar', 'tier' => 'kolay', 'code_only' => false],
        'T02' => ['robots' => 2, 'version' => 1, 'title' => 'Kavşak', 'tier' => 'kolay', 'code_only' => false],
        'T03' => ['robots' => 2, 'version' => 1, 'title' => 'Plaka Nöbeti', 'tier' => 'kolay', 'code_only' => false],
        'T04' => ['robots' => 2, 'version' => 1, 'title' => 'Ortak Anahtar', 'tier' => 'kolay', 'code_only' => false],
        'T05' => ['robots' => 2, 'version' => 1, 'title' => 'Işıkla Haberleşme', 'tier' => 'kolay', 'code_only' => false],
        'T06' => ['robots' => 2, 'version' => 1, 'title' => 'Değişen Koridorlar', 'tier' => 'kolay', 'code_only' => false],
        'T07' => ['robots' => 3, 'version' => 1, 'title' => 'Çifte Plaka', 'tier' => 'kolay', 'code_only' => false],
        'T08' => ['robots' => 3, 'version' => 1, 'title' => 'Tek Şerit', 'tier' => 'kolay', 'code_only' => false],
        'T09' => ['robots' => 3, 'version' => 1, 'title' => 'Anahtar Zinciri', 'tier' => 'kolay', 'code_only' => false],
        'T10' => ['robots' => 3, 'version' => 1, 'title' => 'Nöbet Değişimi', 'tier' => 'kolay', 'code_only' => false],
        'T11' => ['robots' => 4, 'version' => 1, 'title' => 'İki Takım', 'tier' => 'kolay', 'code_only' => false],
        'T12' => ['robots' => 4, 'version' => 1, 'title' => 'Büyük Kapı', 'tier' => 'kolay', 'code_only' => false],
        'T2007' => ['robots' => 2, 'version' => 1, 'title' => 'Yeşil Vadi 7', 'tier' => 'kolay', 'code_only' => false],
        'T2008' => ['robots' => 2, 'version' => 1, 'title' => 'Yeşil Vadi 8', 'tier' => 'kolay', 'code_only' => false],
        'T2009' => ['robots' => 2, 'version' => 1, 'title' => 'Yeşil Vadi 9', 'tier' => 'kolay', 'code_only' => false],
        'T2010' => ['robots' => 2, 'version' => 1, 'title' => 'Yeşil Vadi 10', 'tier' => 'kolay', 'code_only' => false],
        'T2011' => ['robots' => 2, 'version' => 1, 'title' => 'Zaman Köprüsü 1', 'tier' => 'kolay', 'code_only' => false],
        'T2012' => ['robots' => 2, 'version' => 1, 'title' => 'Zaman Köprüsü 2', 'tier' => 'kolay', 'code_only' => false],
        'T2013' => ['robots' => 2, 'version' => 1, 'title' => 'Zaman Köprüsü 3', 'tier' => 'kolay', 'code_only' => false],
        'T2014' => ['robots' => 2, 'version' => 1, 'title' => 'Zaman Köprüsü 4', 'tier' => 'kolay', 'code_only' => false],
        'T2015' => ['robots' => 2, 'version' => 1, 'title' => 'Zaman Köprüsü 5', 'tier' => 'kolay', 'code_only' => false],
        'T2016' => ['robots' => 2, 'version' => 1, 'title' => 'Zaman Köprüsü 6', 'tier' => 'kolay', 'code_only' => false],
        'T2017' => ['robots' => 2, 'version' => 1, 'title' => 'Zaman Köprüsü 7', 'tier' => 'kolay', 'code_only' => false],
        'T2018' => ['robots' => 2, 'version' => 1, 'title' => 'Zaman Köprüsü 8', 'tier' => 'kolay', 'code_only' => false],
        'T2019' => ['robots' => 2, 'version' => 1, 'title' => 'Zaman Köprüsü 9', 'tier' => 'kolay', 'code_only' => false],
        'T2020' => ['robots' => 2, 'version' => 1, 'title' => 'Zaman Köprüsü 10', 'tier' => 'kolay', 'code_only' => false],
        'T2021' => ['robots' => 2, 'version' => 1, 'title' => 'Portal Ormanı 1', 'tier' => 'orta', 'code_only' => false],
        'T2022' => ['robots' => 2, 'version' => 1, 'title' => 'Portal Ormanı 2', 'tier' => 'orta', 'code_only' => false],
        'T2023' => ['robots' => 2, 'version' => 1, 'title' => 'Portal Ormanı 3', 'tier' => 'orta', 'code_only' => false],
        'T2024' => ['robots' => 2, 'version' => 1, 'title' => 'Portal Ormanı 4', 'tier' => 'orta', 'code_only' => false],
        'T2025' => ['robots' => 2, 'version' => 1, 'title' => 'Portal Ormanı 5', 'tier' => 'orta', 'code_only' => false],
        'T2026' => ['robots' => 2, 'version' => 1, 'title' => 'Portal Ormanı 6', 'tier' => 'orta', 'code_only' => false],
        'T2027' => ['robots' => 2, 'version' => 1, 'title' => 'Portal Ormanı 7', 'tier' => 'orta', 'code_only' => false],
        'T2028' => ['robots' => 2, 'version' => 1, 'title' => 'Portal Ormanı 8', 'tier' => 'orta', 'code_only' => false],
        'T2029' => ['robots' => 2, 'version' => 1, 'title' => 'Portal Ormanı 9', 'tier' => 'orta', 'code_only' => false],
        'T2030' => ['robots' => 2, 'version' => 1, 'title' => 'Portal Ormanı 10', 'tier' => 'orta', 'code_only' => true],
        'T2031' => ['robots' => 2, 'version' => 1, 'title' => 'Elmas Madeni 1', 'tier' => 'orta', 'code_only' => false],
        'T2032' => ['robots' => 2, 'version' => 1, 'title' => 'Elmas Madeni 2', 'tier' => 'orta', 'code_only' => false],
        'T2033' => ['robots' => 2, 'version' => 1, 'title' => 'Elmas Madeni 3', 'tier' => 'orta', 'code_only' => false],
        'T2034' => ['robots' => 2, 'version' => 1, 'title' => 'Elmas Madeni 4', 'tier' => 'orta', 'code_only' => false],
        'T2035' => ['robots' => 2, 'version' => 1, 'title' => 'Elmas Madeni 5', 'tier' => 'orta', 'code_only' => false],
        'T2036' => ['robots' => 2, 'version' => 1, 'title' => 'Elmas Madeni 6', 'tier' => 'orta', 'code_only' => false],
        'T2037' => ['robots' => 2, 'version' => 1, 'title' => 'Elmas Madeni 7', 'tier' => 'orta', 'code_only' => false],
        'T2038' => ['robots' => 2, 'version' => 1, 'title' => 'Elmas Madeni 8', 'tier' => 'orta', 'code_only' => false],
        'T2039' => ['robots' => 2, 'version' => 1, 'title' => 'Elmas Madeni 9', 'tier' => 'orta', 'code_only' => false],
        'T2040' => ['robots' => 2, 'version' => 1, 'title' => 'Elmas Madeni 10', 'tier' => 'orta', 'code_only' => false],
        'T2041' => ['robots' => 2, 'version' => 1, 'title' => 'Canavar Geçidi 1', 'tier' => 'orta', 'code_only' => false],
        'T2042' => ['robots' => 2, 'version' => 1, 'title' => 'Canavar Geçidi 2', 'tier' => 'orta', 'code_only' => false],
        'T2043' => ['robots' => 2, 'version' => 1, 'title' => 'Canavar Geçidi 3', 'tier' => 'orta', 'code_only' => false],
        'T2044' => ['robots' => 2, 'version' => 1, 'title' => 'Canavar Geçidi 4', 'tier' => 'orta', 'code_only' => false],
        'T2045' => ['robots' => 2, 'version' => 1, 'title' => 'Canavar Geçidi 5', 'tier' => 'orta', 'code_only' => false],
        'T2046' => ['robots' => 2, 'version' => 1, 'title' => 'Canavar Geçidi 6', 'tier' => 'orta', 'code_only' => false],
        'T2047' => ['robots' => 2, 'version' => 1, 'title' => 'Canavar Geçidi 7', 'tier' => 'orta', 'code_only' => false],
        'T2048' => ['robots' => 2, 'version' => 1, 'title' => 'Canavar Geçidi 8', 'tier' => 'orta', 'code_only' => false],
        'T2049' => ['robots' => 2, 'version' => 1, 'title' => 'Canavar Geçidi 9', 'tier' => 'orta', 'code_only' => false],
        'T2050' => ['robots' => 2, 'version' => 1, 'title' => 'Canavar Geçidi 10', 'tier' => 'orta', 'code_only' => true],
        'T2051' => ['robots' => 2, 'version' => 1, 'title' => 'Gece Kalesi 1', 'tier' => 'zor', 'code_only' => false],
        'T2052' => ['robots' => 2, 'version' => 1, 'title' => 'Gece Kalesi 2', 'tier' => 'zor', 'code_only' => false],
        'T2053' => ['robots' => 2, 'version' => 1, 'title' => 'Gece Kalesi 3', 'tier' => 'zor', 'code_only' => false],
        'T2054' => ['robots' => 2, 'version' => 1, 'title' => 'Gece Kalesi 4', 'tier' => 'zor', 'code_only' => false],
        'T2055' => ['robots' => 2, 'version' => 1, 'title' => 'Gece Kalesi 5', 'tier' => 'zor', 'code_only' => false],
        'T2056' => ['robots' => 2, 'version' => 1, 'title' => 'Gece Kalesi 6', 'tier' => 'zor', 'code_only' => true],
        'T2057' => ['robots' => 2, 'version' => 1, 'title' => 'Gece Kalesi 7', 'tier' => 'zor', 'code_only' => true],
        'T2058' => ['robots' => 2, 'version' => 1, 'title' => 'Gece Kalesi 8', 'tier' => 'zor', 'code_only' => true],
        'T2059' => ['robots' => 2, 'version' => 1, 'title' => 'Gece Kalesi 9', 'tier' => 'zor', 'code_only' => true],
        'T2060' => ['robots' => 2, 'version' => 1, 'title' => 'Gece Kalesi 10', 'tier' => 'zor', 'code_only' => true],
        'T2061' => ['robots' => 2, 'version' => 1, 'title' => 'Işık Tüneli 1', 'tier' => 'zor', 'code_only' => false],
        'T2062' => ['robots' => 2, 'version' => 1, 'title' => 'Işık Tüneli 2', 'tier' => 'zor', 'code_only' => false],
        'T2063' => ['robots' => 2, 'version' => 1, 'title' => 'Işık Tüneli 3', 'tier' => 'zor', 'code_only' => false],
        'T2064' => ['robots' => 2, 'version' => 1, 'title' => 'Işık Tüneli 4', 'tier' => 'zor', 'code_only' => true],
        'T2065' => ['robots' => 2, 'version' => 1, 'title' => 'Işık Tüneli 5', 'tier' => 'zor', 'code_only' => true],
        'T2066' => ['robots' => 2, 'version' => 1, 'title' => 'Işık Tüneli 6', 'tier' => 'zor', 'code_only' => true],
        'T2067' => ['robots' => 2, 'version' => 1, 'title' => 'Işık Tüneli 7', 'tier' => 'zor', 'code_only' => true],
        'T2068' => ['robots' => 2, 'version' => 1, 'title' => 'Işık Tüneli 8', 'tier' => 'zor', 'code_only' => true],
        'T2069' => ['robots' => 2, 'version' => 1, 'title' => 'Işık Tüneli 9', 'tier' => 'zor', 'code_only' => true],
        'T2070' => ['robots' => 2, 'version' => 1, 'title' => 'Işık Tüneli 10', 'tier' => 'zor', 'code_only' => true],
        'T2071' => ['robots' => 2, 'version' => 1, 'title' => 'Kristal Şehri 1', 'tier' => 'zor', 'code_only' => true],
        'T2072' => ['robots' => 2, 'version' => 1, 'title' => 'Kristal Şehri 2', 'tier' => 'zor', 'code_only' => true],
        'T2073' => ['robots' => 2, 'version' => 1, 'title' => 'Kristal Şehri 3', 'tier' => 'zor', 'code_only' => true],
        'T2074' => ['robots' => 2, 'version' => 1, 'title' => 'Kristal Şehri 4', 'tier' => 'zor', 'code_only' => true],
        'T2075' => ['robots' => 2, 'version' => 1, 'title' => 'Kristal Şehri 5', 'tier' => 'zor', 'code_only' => true],
        'T2076' => ['robots' => 2, 'version' => 1, 'title' => 'Kristal Şehri 6', 'tier' => 'zor', 'code_only' => true],
        'T2077' => ['robots' => 2, 'version' => 1, 'title' => 'Kristal Şehri 7', 'tier' => 'zor', 'code_only' => true],
        'T2078' => ['robots' => 2, 'version' => 1, 'title' => 'Kristal Şehri 8', 'tier' => 'zor', 'code_only' => true],
        'T2079' => ['robots' => 2, 'version' => 1, 'title' => 'Kristal Şehri 9', 'tier' => 'zor', 'code_only' => true],
        'T2080' => ['robots' => 2, 'version' => 1, 'title' => 'Kristal Şehri 10', 'tier' => 'zor', 'code_only' => true],
        'T2081' => ['robots' => 2, 'version' => 1, 'title' => 'Uzman Labirenti 1', 'tier' => 'uzman', 'code_only' => true],
        'T2082' => ['robots' => 2, 'version' => 1, 'title' => 'Uzman Labirenti 2', 'tier' => 'uzman', 'code_only' => true],
        'T2083' => ['robots' => 2, 'version' => 1, 'title' => 'Uzman Labirenti 3', 'tier' => 'uzman', 'code_only' => true],
        'T2084' => ['robots' => 2, 'version' => 1, 'title' => 'Uzman Labirenti 4', 'tier' => 'uzman', 'code_only' => true],
        'T2085' => ['robots' => 2, 'version' => 1, 'title' => 'Uzman Labirenti 5', 'tier' => 'uzman', 'code_only' => true],
        'T2086' => ['robots' => 2, 'version' => 1, 'title' => 'Uzman Labirenti 6', 'tier' => 'uzman', 'code_only' => true],
        'T2087' => ['robots' => 2, 'version' => 1, 'title' => 'Uzman Labirenti 7', 'tier' => 'uzman', 'code_only' => true],
        'T2088' => ['robots' => 2, 'version' => 1, 'title' => 'Uzman Labirenti 8', 'tier' => 'uzman', 'code_only' => true],
        'T2089' => ['robots' => 2, 'version' => 1, 'title' => 'Uzman Labirenti 9', 'tier' => 'uzman', 'code_only' => true],
        'T2090' => ['robots' => 2, 'version' => 1, 'title' => 'Uzman Labirenti 10', 'tier' => 'uzman', 'code_only' => true],
        'T2091' => ['robots' => 2, 'version' => 1, 'title' => 'Büyük Final 1', 'tier' => 'uzman', 'code_only' => true],
        'T2092' => ['robots' => 2, 'version' => 1, 'title' => 'Büyük Final 2', 'tier' => 'uzman', 'code_only' => true],
        'T2093' => ['robots' => 2, 'version' => 1, 'title' => 'Büyük Final 3', 'tier' => 'uzman', 'code_only' => true],
        'T2094' => ['robots' => 2, 'version' => 1, 'title' => 'Büyük Final 4', 'tier' => 'uzman', 'code_only' => true],
        'T2095' => ['robots' => 2, 'version' => 1, 'title' => 'Büyük Final 5', 'tier' => 'uzman', 'code_only' => true],
        'T2096' => ['robots' => 2, 'version' => 1, 'title' => 'Büyük Final 6', 'tier' => 'uzman', 'code_only' => true],
        'T2097' => ['robots' => 2, 'version' => 1, 'title' => 'Büyük Final 7', 'tier' => 'uzman', 'code_only' => true],
        'T2098' => ['robots' => 2, 'version' => 1, 'title' => 'Büyük Final 8', 'tier' => 'uzman', 'code_only' => true],
        'T2099' => ['robots' => 2, 'version' => 1, 'title' => 'Büyük Final 9', 'tier' => 'uzman', 'code_only' => true],
        'T2100' => ['robots' => 2, 'version' => 1, 'title' => 'Büyük Final 10', 'tier' => 'uzman', 'code_only' => true],
        'T3005' => ['robots' => 3, 'version' => 1, 'title' => 'Yeşil Vadi 5', 'tier' => 'kolay', 'code_only' => false],
        'T3006' => ['robots' => 3, 'version' => 1, 'title' => 'Yeşil Vadi 6', 'tier' => 'kolay', 'code_only' => false],
        'T3007' => ['robots' => 3, 'version' => 1, 'title' => 'Yeşil Vadi 7', 'tier' => 'kolay', 'code_only' => false],
        'T3008' => ['robots' => 3, 'version' => 1, 'title' => 'Yeşil Vadi 8', 'tier' => 'kolay', 'code_only' => false],
        'T3009' => ['robots' => 3, 'version' => 1, 'title' => 'Yeşil Vadi 9', 'tier' => 'kolay', 'code_only' => false],
        'T3010' => ['robots' => 3, 'version' => 1, 'title' => 'Yeşil Vadi 10', 'tier' => 'kolay', 'code_only' => false],
        'T3011' => ['robots' => 3, 'version' => 1, 'title' => 'Zaman Köprüsü 1', 'tier' => 'kolay', 'code_only' => false],
        'T3012' => ['robots' => 3, 'version' => 1, 'title' => 'Zaman Köprüsü 2', 'tier' => 'kolay', 'code_only' => false],
        'T3013' => ['robots' => 3, 'version' => 1, 'title' => 'Zaman Köprüsü 3', 'tier' => 'kolay', 'code_only' => false],
        'T3014' => ['robots' => 3, 'version' => 1, 'title' => 'Zaman Köprüsü 4', 'tier' => 'kolay', 'code_only' => false],
        'T3015' => ['robots' => 3, 'version' => 1, 'title' => 'Zaman Köprüsü 5', 'tier' => 'kolay', 'code_only' => false],
        'T3016' => ['robots' => 3, 'version' => 1, 'title' => 'Zaman Köprüsü 6', 'tier' => 'kolay', 'code_only' => false],
        'T3017' => ['robots' => 3, 'version' => 1, 'title' => 'Zaman Köprüsü 7', 'tier' => 'kolay', 'code_only' => false],
        'T3018' => ['robots' => 3, 'version' => 1, 'title' => 'Zaman Köprüsü 8', 'tier' => 'kolay', 'code_only' => false],
        'T3019' => ['robots' => 3, 'version' => 1, 'title' => 'Zaman Köprüsü 9', 'tier' => 'kolay', 'code_only' => false],
        'T3020' => ['robots' => 3, 'version' => 1, 'title' => 'Zaman Köprüsü 10', 'tier' => 'kolay', 'code_only' => false],
        'T3021' => ['robots' => 3, 'version' => 1, 'title' => 'Portal Ormanı 1', 'tier' => 'orta', 'code_only' => false],
        'T3022' => ['robots' => 3, 'version' => 1, 'title' => 'Portal Ormanı 2', 'tier' => 'orta', 'code_only' => false],
        'T3023' => ['robots' => 3, 'version' => 1, 'title' => 'Portal Ormanı 3', 'tier' => 'orta', 'code_only' => false],
        'T3024' => ['robots' => 3, 'version' => 1, 'title' => 'Portal Ormanı 4', 'tier' => 'orta', 'code_only' => false],
        'T3025' => ['robots' => 3, 'version' => 1, 'title' => 'Portal Ormanı 5', 'tier' => 'orta', 'code_only' => false],
        'T3026' => ['robots' => 3, 'version' => 1, 'title' => 'Portal Ormanı 6', 'tier' => 'orta', 'code_only' => false],
        'T3027' => ['robots' => 3, 'version' => 1, 'title' => 'Portal Ormanı 7', 'tier' => 'orta', 'code_only' => false],
        'T3028' => ['robots' => 3, 'version' => 1, 'title' => 'Portal Ormanı 8', 'tier' => 'orta', 'code_only' => false],
        'T3029' => ['robots' => 3, 'version' => 1, 'title' => 'Portal Ormanı 9', 'tier' => 'orta', 'code_only' => false],
        'T3030' => ['robots' => 3, 'version' => 1, 'title' => 'Portal Ormanı 10', 'tier' => 'orta', 'code_only' => true],
        'T3031' => ['robots' => 3, 'version' => 1, 'title' => 'Elmas Madeni 1', 'tier' => 'orta', 'code_only' => false],
        'T3032' => ['robots' => 3, 'version' => 1, 'title' => 'Elmas Madeni 2', 'tier' => 'orta', 'code_only' => false],
        'T3033' => ['robots' => 3, 'version' => 1, 'title' => 'Elmas Madeni 3', 'tier' => 'orta', 'code_only' => false],
        'T3034' => ['robots' => 3, 'version' => 1, 'title' => 'Elmas Madeni 4', 'tier' => 'orta', 'code_only' => false],
        'T3035' => ['robots' => 3, 'version' => 1, 'title' => 'Elmas Madeni 5', 'tier' => 'orta', 'code_only' => false],
        'T3036' => ['robots' => 3, 'version' => 1, 'title' => 'Elmas Madeni 6', 'tier' => 'orta', 'code_only' => false],
        'T3037' => ['robots' => 3, 'version' => 1, 'title' => 'Elmas Madeni 7', 'tier' => 'orta', 'code_only' => false],
        'T3038' => ['robots' => 3, 'version' => 1, 'title' => 'Elmas Madeni 8', 'tier' => 'orta', 'code_only' => false],
        'T3039' => ['robots' => 3, 'version' => 1, 'title' => 'Elmas Madeni 9', 'tier' => 'orta', 'code_only' => false],
        'T3040' => ['robots' => 3, 'version' => 1, 'title' => 'Elmas Madeni 10', 'tier' => 'orta', 'code_only' => false],
        'T3041' => ['robots' => 3, 'version' => 1, 'title' => 'Canavar Geçidi 1', 'tier' => 'orta', 'code_only' => false],
        'T3042' => ['robots' => 3, 'version' => 1, 'title' => 'Canavar Geçidi 2', 'tier' => 'orta', 'code_only' => false],
        'T3043' => ['robots' => 3, 'version' => 1, 'title' => 'Canavar Geçidi 3', 'tier' => 'orta', 'code_only' => false],
        'T3044' => ['robots' => 3, 'version' => 1, 'title' => 'Canavar Geçidi 4', 'tier' => 'orta', 'code_only' => false],
        'T3045' => ['robots' => 3, 'version' => 1, 'title' => 'Canavar Geçidi 5', 'tier' => 'orta', 'code_only' => false],
        'T3046' => ['robots' => 3, 'version' => 1, 'title' => 'Canavar Geçidi 6', 'tier' => 'orta', 'code_only' => false],
        'T3047' => ['robots' => 3, 'version' => 1, 'title' => 'Canavar Geçidi 7', 'tier' => 'orta', 'code_only' => false],
        'T3048' => ['robots' => 3, 'version' => 1, 'title' => 'Canavar Geçidi 8', 'tier' => 'orta', 'code_only' => false],
        'T3049' => ['robots' => 3, 'version' => 1, 'title' => 'Canavar Geçidi 9', 'tier' => 'orta', 'code_only' => false],
        'T3050' => ['robots' => 3, 'version' => 1, 'title' => 'Canavar Geçidi 10', 'tier' => 'orta', 'code_only' => true],
        'T3051' => ['robots' => 3, 'version' => 1, 'title' => 'Gece Kalesi 1', 'tier' => 'zor', 'code_only' => false],
        'T3052' => ['robots' => 3, 'version' => 1, 'title' => 'Gece Kalesi 2', 'tier' => 'zor', 'code_only' => false],
        'T3053' => ['robots' => 3, 'version' => 1, 'title' => 'Gece Kalesi 3', 'tier' => 'zor', 'code_only' => false],
        'T3054' => ['robots' => 3, 'version' => 1, 'title' => 'Gece Kalesi 4', 'tier' => 'zor', 'code_only' => false],
        'T3055' => ['robots' => 3, 'version' => 1, 'title' => 'Gece Kalesi 5', 'tier' => 'zor', 'code_only' => false],
        'T3056' => ['robots' => 3, 'version' => 1, 'title' => 'Gece Kalesi 6', 'tier' => 'zor', 'code_only' => true],
        'T3057' => ['robots' => 3, 'version' => 1, 'title' => 'Gece Kalesi 7', 'tier' => 'zor', 'code_only' => true],
        'T3058' => ['robots' => 3, 'version' => 1, 'title' => 'Gece Kalesi 8', 'tier' => 'zor', 'code_only' => true],
        'T3059' => ['robots' => 3, 'version' => 1, 'title' => 'Gece Kalesi 9', 'tier' => 'zor', 'code_only' => true],
        'T3060' => ['robots' => 3, 'version' => 1, 'title' => 'Gece Kalesi 10', 'tier' => 'zor', 'code_only' => true],
        'T3061' => ['robots' => 3, 'version' => 1, 'title' => 'Işık Tüneli 1', 'tier' => 'zor', 'code_only' => false],
        'T3062' => ['robots' => 3, 'version' => 1, 'title' => 'Işık Tüneli 2', 'tier' => 'zor', 'code_only' => false],
        'T3063' => ['robots' => 3, 'version' => 1, 'title' => 'Işık Tüneli 3', 'tier' => 'zor', 'code_only' => false],
        'T3064' => ['robots' => 3, 'version' => 1, 'title' => 'Işık Tüneli 4', 'tier' => 'zor', 'code_only' => true],
        'T3065' => ['robots' => 3, 'version' => 1, 'title' => 'Işık Tüneli 5', 'tier' => 'zor', 'code_only' => true],
        'T3066' => ['robots' => 3, 'version' => 1, 'title' => 'Işık Tüneli 6', 'tier' => 'zor', 'code_only' => true],
        'T3067' => ['robots' => 3, 'version' => 1, 'title' => 'Işık Tüneli 7', 'tier' => 'zor', 'code_only' => true],
        'T3068' => ['robots' => 3, 'version' => 1, 'title' => 'Işık Tüneli 8', 'tier' => 'zor', 'code_only' => true],
        'T3069' => ['robots' => 3, 'version' => 1, 'title' => 'Işık Tüneli 9', 'tier' => 'zor', 'code_only' => true],
        'T3070' => ['robots' => 3, 'version' => 1, 'title' => 'Işık Tüneli 10', 'tier' => 'zor', 'code_only' => true],
        'T3071' => ['robots' => 3, 'version' => 1, 'title' => 'Kristal Şehri 1', 'tier' => 'zor', 'code_only' => true],
        'T3072' => ['robots' => 3, 'version' => 1, 'title' => 'Kristal Şehri 2', 'tier' => 'zor', 'code_only' => true],
        'T3073' => ['robots' => 3, 'version' => 1, 'title' => 'Kristal Şehri 3', 'tier' => 'zor', 'code_only' => true],
        'T3074' => ['robots' => 3, 'version' => 1, 'title' => 'Kristal Şehri 4', 'tier' => 'zor', 'code_only' => true],
        'T3075' => ['robots' => 3, 'version' => 1, 'title' => 'Kristal Şehri 5', 'tier' => 'zor', 'code_only' => true],
        'T3076' => ['robots' => 3, 'version' => 1, 'title' => 'Kristal Şehri 6', 'tier' => 'zor', 'code_only' => true],
        'T3077' => ['robots' => 3, 'version' => 1, 'title' => 'Kristal Şehri 7', 'tier' => 'zor', 'code_only' => true],
        'T3078' => ['robots' => 3, 'version' => 1, 'title' => 'Kristal Şehri 8', 'tier' => 'zor', 'code_only' => true],
        'T3079' => ['robots' => 3, 'version' => 1, 'title' => 'Kristal Şehri 9', 'tier' => 'zor', 'code_only' => true],
        'T3080' => ['robots' => 3, 'version' => 1, 'title' => 'Kristal Şehri 10', 'tier' => 'zor', 'code_only' => true],
        'T3081' => ['robots' => 3, 'version' => 1, 'title' => 'Uzman Labirenti 1', 'tier' => 'uzman', 'code_only' => true],
        'T3082' => ['robots' => 3, 'version' => 1, 'title' => 'Uzman Labirenti 2', 'tier' => 'uzman', 'code_only' => true],
        'T3083' => ['robots' => 3, 'version' => 1, 'title' => 'Uzman Labirenti 3', 'tier' => 'uzman', 'code_only' => true],
        'T3084' => ['robots' => 3, 'version' => 1, 'title' => 'Uzman Labirenti 4', 'tier' => 'uzman', 'code_only' => true],
        'T3085' => ['robots' => 3, 'version' => 1, 'title' => 'Uzman Labirenti 5', 'tier' => 'uzman', 'code_only' => true],
        'T3086' => ['robots' => 3, 'version' => 1, 'title' => 'Uzman Labirenti 6', 'tier' => 'uzman', 'code_only' => true],
        'T3087' => ['robots' => 3, 'version' => 1, 'title' => 'Uzman Labirenti 7', 'tier' => 'uzman', 'code_only' => true],
        'T3088' => ['robots' => 3, 'version' => 1, 'title' => 'Uzman Labirenti 8', 'tier' => 'uzman', 'code_only' => true],
        'T3089' => ['robots' => 3, 'version' => 1, 'title' => 'Uzman Labirenti 9', 'tier' => 'uzman', 'code_only' => true],
        'T3090' => ['robots' => 3, 'version' => 1, 'title' => 'Uzman Labirenti 10', 'tier' => 'uzman', 'code_only' => true],
        'T3091' => ['robots' => 3, 'version' => 1, 'title' => 'Büyük Final 1', 'tier' => 'uzman', 'code_only' => true],
        'T3092' => ['robots' => 3, 'version' => 1, 'title' => 'Büyük Final 2', 'tier' => 'uzman', 'code_only' => true],
        'T3093' => ['robots' => 3, 'version' => 1, 'title' => 'Büyük Final 3', 'tier' => 'uzman', 'code_only' => true],
        'T3094' => ['robots' => 3, 'version' => 1, 'title' => 'Büyük Final 4', 'tier' => 'uzman', 'code_only' => true],
        'T3095' => ['robots' => 3, 'version' => 1, 'title' => 'Büyük Final 5', 'tier' => 'uzman', 'code_only' => true],
        'T3096' => ['robots' => 3, 'version' => 1, 'title' => 'Büyük Final 6', 'tier' => 'uzman', 'code_only' => true],
        'T3097' => ['robots' => 3, 'version' => 1, 'title' => 'Büyük Final 7', 'tier' => 'uzman', 'code_only' => true],
        'T3098' => ['robots' => 3, 'version' => 1, 'title' => 'Büyük Final 8', 'tier' => 'uzman', 'code_only' => true],
        'T3099' => ['robots' => 3, 'version' => 1, 'title' => 'Büyük Final 9', 'tier' => 'uzman', 'code_only' => true],
        'T3100' => ['robots' => 3, 'version' => 1, 'title' => 'Büyük Final 10', 'tier' => 'uzman', 'code_only' => true],
        'T4003' => ['robots' => 4, 'version' => 1, 'title' => 'Yeşil Vadi 3', 'tier' => 'kolay', 'code_only' => false],
        'T4004' => ['robots' => 4, 'version' => 1, 'title' => 'Yeşil Vadi 4', 'tier' => 'kolay', 'code_only' => false],
        'T4005' => ['robots' => 4, 'version' => 1, 'title' => 'Yeşil Vadi 5', 'tier' => 'kolay', 'code_only' => false],
        'T4006' => ['robots' => 4, 'version' => 1, 'title' => 'Yeşil Vadi 6', 'tier' => 'kolay', 'code_only' => false],
        'T4007' => ['robots' => 4, 'version' => 1, 'title' => 'Yeşil Vadi 7', 'tier' => 'kolay', 'code_only' => false],
        'T4008' => ['robots' => 4, 'version' => 1, 'title' => 'Yeşil Vadi 8', 'tier' => 'kolay', 'code_only' => false],
        'T4009' => ['robots' => 4, 'version' => 1, 'title' => 'Yeşil Vadi 9', 'tier' => 'kolay', 'code_only' => false],
        'T4010' => ['robots' => 4, 'version' => 1, 'title' => 'Yeşil Vadi 10', 'tier' => 'kolay', 'code_only' => false],
        'T4011' => ['robots' => 4, 'version' => 1, 'title' => 'Zaman Köprüsü 1', 'tier' => 'kolay', 'code_only' => false],
        'T4012' => ['robots' => 4, 'version' => 1, 'title' => 'Zaman Köprüsü 2', 'tier' => 'kolay', 'code_only' => false],
        'T4013' => ['robots' => 4, 'version' => 1, 'title' => 'Zaman Köprüsü 3', 'tier' => 'kolay', 'code_only' => false],
        'T4014' => ['robots' => 4, 'version' => 1, 'title' => 'Zaman Köprüsü 4', 'tier' => 'kolay', 'code_only' => false],
        'T4015' => ['robots' => 4, 'version' => 1, 'title' => 'Zaman Köprüsü 5', 'tier' => 'kolay', 'code_only' => false],
        'T4016' => ['robots' => 4, 'version' => 1, 'title' => 'Zaman Köprüsü 6', 'tier' => 'kolay', 'code_only' => false],
        'T4017' => ['robots' => 4, 'version' => 1, 'title' => 'Zaman Köprüsü 7', 'tier' => 'kolay', 'code_only' => false],
        'T4018' => ['robots' => 4, 'version' => 1, 'title' => 'Zaman Köprüsü 8', 'tier' => 'kolay', 'code_only' => false],
        'T4019' => ['robots' => 4, 'version' => 1, 'title' => 'Zaman Köprüsü 9', 'tier' => 'kolay', 'code_only' => false],
        'T4020' => ['robots' => 4, 'version' => 1, 'title' => 'Zaman Köprüsü 10', 'tier' => 'kolay', 'code_only' => false],
        'T4021' => ['robots' => 4, 'version' => 1, 'title' => 'Portal Ormanı 1', 'tier' => 'orta', 'code_only' => false],
        'T4022' => ['robots' => 4, 'version' => 1, 'title' => 'Portal Ormanı 2', 'tier' => 'orta', 'code_only' => false],
        'T4023' => ['robots' => 4, 'version' => 1, 'title' => 'Portal Ormanı 3', 'tier' => 'orta', 'code_only' => false],
        'T4024' => ['robots' => 4, 'version' => 1, 'title' => 'Portal Ormanı 4', 'tier' => 'orta', 'code_only' => false],
        'T4025' => ['robots' => 4, 'version' => 1, 'title' => 'Portal Ormanı 5', 'tier' => 'orta', 'code_only' => false],
        'T4026' => ['robots' => 4, 'version' => 1, 'title' => 'Portal Ormanı 6', 'tier' => 'orta', 'code_only' => false],
        'T4027' => ['robots' => 4, 'version' => 1, 'title' => 'Portal Ormanı 7', 'tier' => 'orta', 'code_only' => false],
        'T4028' => ['robots' => 4, 'version' => 1, 'title' => 'Portal Ormanı 8', 'tier' => 'orta', 'code_only' => false],
        'T4029' => ['robots' => 4, 'version' => 1, 'title' => 'Portal Ormanı 9', 'tier' => 'orta', 'code_only' => false],
        'T4030' => ['robots' => 4, 'version' => 1, 'title' => 'Portal Ormanı 10', 'tier' => 'orta', 'code_only' => true],
        'T4031' => ['robots' => 4, 'version' => 1, 'title' => 'Elmas Madeni 1', 'tier' => 'orta', 'code_only' => false],
        'T4032' => ['robots' => 4, 'version' => 1, 'title' => 'Elmas Madeni 2', 'tier' => 'orta', 'code_only' => false],
        'T4033' => ['robots' => 4, 'version' => 1, 'title' => 'Elmas Madeni 3', 'tier' => 'orta', 'code_only' => false],
        'T4034' => ['robots' => 4, 'version' => 1, 'title' => 'Elmas Madeni 4', 'tier' => 'orta', 'code_only' => false],
        'T4035' => ['robots' => 4, 'version' => 1, 'title' => 'Elmas Madeni 5', 'tier' => 'orta', 'code_only' => false],
        'T4036' => ['robots' => 4, 'version' => 1, 'title' => 'Elmas Madeni 6', 'tier' => 'orta', 'code_only' => false],
        'T4037' => ['robots' => 4, 'version' => 1, 'title' => 'Elmas Madeni 7', 'tier' => 'orta', 'code_only' => false],
        'T4038' => ['robots' => 4, 'version' => 1, 'title' => 'Elmas Madeni 8', 'tier' => 'orta', 'code_only' => false],
        'T4039' => ['robots' => 4, 'version' => 1, 'title' => 'Elmas Madeni 9', 'tier' => 'orta', 'code_only' => false],
        'T4040' => ['robots' => 4, 'version' => 1, 'title' => 'Elmas Madeni 10', 'tier' => 'orta', 'code_only' => false],
        'T4041' => ['robots' => 4, 'version' => 1, 'title' => 'Canavar Geçidi 1', 'tier' => 'orta', 'code_only' => false],
        'T4042' => ['robots' => 4, 'version' => 1, 'title' => 'Canavar Geçidi 2', 'tier' => 'orta', 'code_only' => false],
        'T4043' => ['robots' => 4, 'version' => 1, 'title' => 'Canavar Geçidi 3', 'tier' => 'orta', 'code_only' => false],
        'T4044' => ['robots' => 4, 'version' => 1, 'title' => 'Canavar Geçidi 4', 'tier' => 'orta', 'code_only' => false],
        'T4045' => ['robots' => 4, 'version' => 1, 'title' => 'Canavar Geçidi 5', 'tier' => 'orta', 'code_only' => false],
        'T4046' => ['robots' => 4, 'version' => 1, 'title' => 'Canavar Geçidi 6', 'tier' => 'orta', 'code_only' => false],
        'T4047' => ['robots' => 4, 'version' => 1, 'title' => 'Canavar Geçidi 7', 'tier' => 'orta', 'code_only' => false],
        'T4048' => ['robots' => 4, 'version' => 1, 'title' => 'Canavar Geçidi 8', 'tier' => 'orta', 'code_only' => false],
        'T4049' => ['robots' => 4, 'version' => 1, 'title' => 'Canavar Geçidi 9', 'tier' => 'orta', 'code_only' => false],
        'T4050' => ['robots' => 4, 'version' => 1, 'title' => 'Canavar Geçidi 10', 'tier' => 'orta', 'code_only' => true],
        'T4051' => ['robots' => 4, 'version' => 1, 'title' => 'Gece Kalesi 1', 'tier' => 'zor', 'code_only' => false],
        'T4052' => ['robots' => 4, 'version' => 1, 'title' => 'Gece Kalesi 2', 'tier' => 'zor', 'code_only' => false],
        'T4053' => ['robots' => 4, 'version' => 1, 'title' => 'Gece Kalesi 3', 'tier' => 'zor', 'code_only' => false],
        'T4054' => ['robots' => 4, 'version' => 1, 'title' => 'Gece Kalesi 4', 'tier' => 'zor', 'code_only' => false],
        'T4055' => ['robots' => 4, 'version' => 1, 'title' => 'Gece Kalesi 5', 'tier' => 'zor', 'code_only' => false],
        'T4056' => ['robots' => 4, 'version' => 1, 'title' => 'Gece Kalesi 6', 'tier' => 'zor', 'code_only' => true],
        'T4057' => ['robots' => 4, 'version' => 1, 'title' => 'Gece Kalesi 7', 'tier' => 'zor', 'code_only' => true],
        'T4058' => ['robots' => 4, 'version' => 1, 'title' => 'Gece Kalesi 8', 'tier' => 'zor', 'code_only' => true],
        'T4059' => ['robots' => 4, 'version' => 1, 'title' => 'Gece Kalesi 9', 'tier' => 'zor', 'code_only' => true],
        'T4060' => ['robots' => 4, 'version' => 1, 'title' => 'Gece Kalesi 10', 'tier' => 'zor', 'code_only' => true],
        'T4061' => ['robots' => 4, 'version' => 1, 'title' => 'Işık Tüneli 1', 'tier' => 'zor', 'code_only' => false],
        'T4062' => ['robots' => 4, 'version' => 1, 'title' => 'Işık Tüneli 2', 'tier' => 'zor', 'code_only' => false],
        'T4063' => ['robots' => 4, 'version' => 1, 'title' => 'Işık Tüneli 3', 'tier' => 'zor', 'code_only' => false],
        'T4064' => ['robots' => 4, 'version' => 1, 'title' => 'Işık Tüneli 4', 'tier' => 'zor', 'code_only' => true],
        'T4065' => ['robots' => 4, 'version' => 1, 'title' => 'Işık Tüneli 5', 'tier' => 'zor', 'code_only' => true],
        'T4066' => ['robots' => 4, 'version' => 1, 'title' => 'Işık Tüneli 6', 'tier' => 'zor', 'code_only' => true],
        'T4067' => ['robots' => 4, 'version' => 1, 'title' => 'Işık Tüneli 7', 'tier' => 'zor', 'code_only' => true],
        'T4068' => ['robots' => 4, 'version' => 1, 'title' => 'Işık Tüneli 8', 'tier' => 'zor', 'code_only' => true],
        'T4069' => ['robots' => 4, 'version' => 1, 'title' => 'Işık Tüneli 9', 'tier' => 'zor', 'code_only' => true],
        'T4070' => ['robots' => 4, 'version' => 1, 'title' => 'Işık Tüneli 10', 'tier' => 'zor', 'code_only' => true],
        'T4071' => ['robots' => 4, 'version' => 1, 'title' => 'Kristal Şehri 1', 'tier' => 'zor', 'code_only' => true],
        'T4072' => ['robots' => 4, 'version' => 1, 'title' => 'Kristal Şehri 2', 'tier' => 'zor', 'code_only' => true],
        'T4073' => ['robots' => 4, 'version' => 1, 'title' => 'Kristal Şehri 3', 'tier' => 'zor', 'code_only' => true],
        'T4074' => ['robots' => 4, 'version' => 1, 'title' => 'Kristal Şehri 4', 'tier' => 'zor', 'code_only' => true],
        'T4075' => ['robots' => 4, 'version' => 1, 'title' => 'Kristal Şehri 5', 'tier' => 'zor', 'code_only' => true],
        'T4076' => ['robots' => 4, 'version' => 1, 'title' => 'Kristal Şehri 6', 'tier' => 'zor', 'code_only' => true],
        'T4077' => ['robots' => 4, 'version' => 1, 'title' => 'Kristal Şehri 7', 'tier' => 'zor', 'code_only' => true],
        'T4078' => ['robots' => 4, 'version' => 1, 'title' => 'Kristal Şehri 8', 'tier' => 'zor', 'code_only' => true],
        'T4079' => ['robots' => 4, 'version' => 1, 'title' => 'Kristal Şehri 9', 'tier' => 'zor', 'code_only' => true],
        'T4080' => ['robots' => 4, 'version' => 1, 'title' => 'Kristal Şehri 10', 'tier' => 'zor', 'code_only' => true],
        'T4081' => ['robots' => 4, 'version' => 1, 'title' => 'Uzman Labirenti 1', 'tier' => 'uzman', 'code_only' => true],
        'T4082' => ['robots' => 4, 'version' => 1, 'title' => 'Uzman Labirenti 2', 'tier' => 'uzman', 'code_only' => true],
        'T4083' => ['robots' => 4, 'version' => 1, 'title' => 'Uzman Labirenti 3', 'tier' => 'uzman', 'code_only' => true],
        'T4084' => ['robots' => 4, 'version' => 1, 'title' => 'Uzman Labirenti 4', 'tier' => 'uzman', 'code_only' => true],
        'T4085' => ['robots' => 4, 'version' => 1, 'title' => 'Uzman Labirenti 5', 'tier' => 'uzman', 'code_only' => true],
        'T4086' => ['robots' => 4, 'version' => 1, 'title' => 'Uzman Labirenti 6', 'tier' => 'uzman', 'code_only' => true],
        'T4087' => ['robots' => 4, 'version' => 1, 'title' => 'Uzman Labirenti 7', 'tier' => 'uzman', 'code_only' => true],
        'T4088' => ['robots' => 4, 'version' => 1, 'title' => 'Uzman Labirenti 8', 'tier' => 'uzman', 'code_only' => true],
        'T4089' => ['robots' => 4, 'version' => 1, 'title' => 'Uzman Labirenti 9', 'tier' => 'uzman', 'code_only' => true],
        'T4090' => ['robots' => 4, 'version' => 1, 'title' => 'Uzman Labirenti 10', 'tier' => 'uzman', 'code_only' => true],
        'T4091' => ['robots' => 4, 'version' => 1, 'title' => 'Büyük Final 1', 'tier' => 'uzman', 'code_only' => true],
        'T4092' => ['robots' => 4, 'version' => 1, 'title' => 'Büyük Final 2', 'tier' => 'uzman', 'code_only' => true],
        'T4093' => ['robots' => 4, 'version' => 1, 'title' => 'Büyük Final 3', 'tier' => 'uzman', 'code_only' => true],
        'T4094' => ['robots' => 4, 'version' => 1, 'title' => 'Büyük Final 4', 'tier' => 'uzman', 'code_only' => true],
        'T4095' => ['robots' => 4, 'version' => 1, 'title' => 'Büyük Final 5', 'tier' => 'uzman', 'code_only' => true],
        'T4096' => ['robots' => 4, 'version' => 1, 'title' => 'Büyük Final 6', 'tier' => 'uzman', 'code_only' => true],
        'T4097' => ['robots' => 4, 'version' => 1, 'title' => 'Büyük Final 7', 'tier' => 'uzman', 'code_only' => true],
        'T4098' => ['robots' => 4, 'version' => 1, 'title' => 'Büyük Final 8', 'tier' => 'uzman', 'code_only' => true],
        'T4099' => ['robots' => 4, 'version' => 1, 'title' => 'Büyük Final 9', 'tier' => 'uzman', 'code_only' => true],
        'T4100' => ['robots' => 4, 'version' => 1, 'title' => 'Büyük Final 10', 'tier' => 'uzman', 'code_only' => true],
    ];

    public const MIN_TEAM = 2;
    public const MAX_TEAM = 4;

    /** Robot sayısı n olan bölümlerin kimlikleri (sırayla). */
    public static function idsFor(int $robots): array
    {
        return array_keys(array_filter(self::LEVELS, fn ($l) => $l['robots'] === $robots));
    }

    public static function countFor(int $robots): int
    {
        return count(self::idsFor($robots));
    }

    /**
     * Ekibin oynayacağı bölüm listesi: robot sayısı ekip büyüklüğüne eşit bölümler, odanın bölüm aralığıyla (1 tabanlı) kırpılır.
     * Dönen dizinin her elemanı ['index' => 0.., 'id' => 'T01', 'no' => oda içindeki bölüm numarası].
     */
    public static function planFor(int $robots, int $levelFrom, int $levelTo): array
    {
        $ids = self::idsFor($robots);
        if (! $ids) {
            return [];
        }
        $from = max(1, min($levelFrom, count($ids)));
        $to = max($from, min($levelTo, count($ids)));
        $plan = [];
        for ($n = $from; $n <= $to; $n++) {
            $plan[] = ['index' => $n - $from, 'id' => $ids[$n - 1], 'no' => $n];
        }

        return $plan;
    }

    /** Bu bölümde blok kullanılamıyor mu (yalnızca Python)? */
    public static function isCodeOnly(string $id): bool
    {
        return (bool) (self::LEVELS[$id]['code_only'] ?? false);
    }

    public static function level(string $id): ?array
    {
        return isset(self::LEVELS[$id]) ? self::LEVELS[$id] + ['id' => $id] : null;
    }

    /** Yarışmadaki bölüm XP tablosu (competition-play ekranıyla aynı): 1-5 → 40 · 6-10 → 60 · 11-20 → 80 · 21-40 → 120 · 41-70 → 160 · 71+ → 200 */
    public static function xpForLevelNo(int $n): int
    {
        return $n <= 5 ? 40 : ($n <= 10 ? 60 : ($n <= 20 ? 80 : ($n <= 40 ? 120 : ($n <= 70 ? 160 : 200))));
    }

    /** Yıldıza göre XP: 3★ tam, 2★ 2/3, 1★ 1/3 (yuvarlanır). */
    public static function starXp(int $base, int $stars): int
    {
        $stars = max(0, min(3, $stars));

        return (int) round(max(0, $base) * $stars / 3);
    }
}
