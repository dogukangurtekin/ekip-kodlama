/* Algoritma Adaları - Ekip Görevi bölümleri (2-4 robot). Elle yazılmış T01-T12 + team-levels-gen.js'teki üretilmiş bölümler.
   Harita karakterleri için team-engine.js başlığına bakın. Her bölümde örnek ekip çözümü (solution) vardır;
   parTicks bu çözümün adım sayısından hesaplanır ve tests/js/team-levels.test.js her bölümün çözülebildiğini doğrular.
   Bölüm verisi değişirse version artırılmalıdır (programların hash'i version'a bağlıdır). */
(function (root) {
    'use strict';
    var T = root.AATeam || (typeof require !== 'undefined' ? require('./team-engine.js') : null);

    var L = [
        { id: 'T01', version: 1, robots: 2, concept: 'sıra', title: 'Paralel Yollar',
          story: 'İki robot yan yana iki yolda. Aynı anda yola çıkın, kristalleri toplayıp kendi portalınıza girin.',
          grid: ['1.c.W', '#####', '2c..X'], startDirs: [1, 1],
          hints: ['Her robot yalnızca kendi yolunu düşünsün.', 'Kristalin üstüne gelince topla() kullan.', '1. robot: 2 ileri, topla, 2 ileri. 2. robot: 1 ileri, topla, 3 ileri.'],
          solution: ['ileri()\nileri()\ntopla()\nileri()\nileri()', 'ileri()\ntopla()\nileri()\nileri()\nileri()'] },

        { id: 'T02', version: 1, robots: 2, concept: 'zamanlama', title: 'Kavşak',
          story: 'İki yol ortadaki kavşakta birleşiyor. Aynı anda girerseniz çarpışırsınız! Kim önce geçecek?',
          grid: ['1.#', '..G', '2.#'], startDirs: [1, 1],
          hints: ['Kavşak tek kişilik. Biriniz geçerken öteki beklemeli.', 'bekle() bir adım bekler, bekle(2) iki adım.', '2. robot ilk dönüşten sonra bekle(2) kullanabilir.'],
          solution: ['ileri()\nsaga_don()\nileri()\nsola_don()\nileri()', 'ileri()\nsola_don()\nbekle(2)\nileri()\nsaga_don()\nileri()'] },

        { id: 'T03', version: 1, robots: 2, concept: 'zamanlama', title: 'Plaka Nöbeti',
          story: 'Kapı yalnızca basınç plakasına basılıyken açılır. Biriniz plakada nöbet tutarken öteki kapıdan geçsin.',
          grid: ['1p...W', '######', '2P...X'], startDirs: [1, 1],
          hints: ['2. robot plakaya çıkıp biraz beklemeli.', 'Kapalı kapıya yürüyen robot çarpar. 1. robot kapı açılınca yürümeli.', '1. robot önce bir adım beklemeli: bekle(). Kapı ancak 2. robot plakaya çıktıktan sonra açılır.'],
          solution: ['bekle()\nileri()\nileri()\nileri()\nileri()\nileri()', 'ileri()\nbekle(3)\nileri()\nileri()\nileri()\nileri()'] },

        { id: 'T04', version: 1, robots: 2, concept: 'paylaşım', title: 'Ortak Anahtar',
          story: 'Anahtar 1. robotun yolunda, kilitli kapı 2. robotun yolunda. Toplanan anahtar tüm ekibindir!',
          grid: ['k..1W#', '######', '2..D.X'], startDirs: [3, 1],
          hints: ['1. robot önce geri gidip anahtarı almalı.', 'anahtar_sayisi() ekibin elindeki anahtar sayısını söyler.', '2. robot: while anahtar_sayisi() == 0: bekle()'],
          solution: ['ileri()\nileri()\nileri()\ntopla()\nsola_don()\nsola_don()\nfor i in range(4):\n    ileri()',
                     'ileri()\nileri()\nwhile anahtar_sayisi() == 0:\n    bekle()\nileri()\nileri()\nileri()'] },

        { id: 'T05', version: 1, robots: 2, concept: 'sinyal', title: 'Işıkla Haberleşme',
          story: 'Plaka uzakta. 1. robot plakaya ulaşınca sinyal versin; 2. robot kapıdan geçince sinyali indirsin.',
          grid: ['1...PW', '######', '2.p..X'], startDirs: [1, 1],
          hints: ['sinyal_ver() ekibin ışığını yakar, sinyal_var() yanıyor mu diye bakar.', 'Beklemek için: while not sinyal_var(): bekle()', '2. robot kapıyı geçince sinyali_indir() desin; 1. robot ışık sönene kadar plakada kalsın.'],
          solution: ['for i in range(4):\n    ileri()\nsinyal_ver()\nwhile sinyal_var():\n    bekle()\nileri()',
                     'while not sinyal_var():\n    bekle()\nileri()\nileri()\nsinyali_indir()\nileri()\nileri()\nileri()'] },

        { id: 'T06', version: 1, robots: 2, concept: 'koşul', title: 'Değişen Koridorlar',
          story: 'Bu bölüm birden çok haritada denenir ve koridorların uzunluğu değişir. Adım saymayın, sensörlere güvenin!',
          grids: [['1..PW', '#####', '2p.X#'], ['1....PW', '#######', '2p...X#'], ['1.PW#', '#####', '2p..X']], startDirs: [1, 1],
          hints: ['plakada() robot plakanın üstündeyse True olur.', 'kapi_acik() önündeki kapı açık mı diye bakar.', '1. robot: while not plakada(): ileri()  —  2. robot: while not kapi_acik(): bekle()'],
          solution: ['while not plakada():\n    ileri()\nwhile not sinyal_var():\n    bekle()\nileri()',
                     'while not kapi_acik():\n    bekle()\nileri()\nsinyal_ver()\nwhile onu_bos():\n    ileri()'] },

        { id: 'T07', version: 1, robots: 3, concept: 'zamanlama', title: 'Çifte Plaka',
          story: 'Büyük kapı ancak iki plakaya AYNI ANDA basılınca açılır. İki robot nöbet tutsun, üçüncüsü geçsin.',
          grid: ['1P..W', '2P..X', '3p.cY'], startDirs: [1, 1, 1],
          hints: ['Plakalardan biri boşsa kapı kapalıdır.', '3. robot kapı açılana kadar bir adım beklemeli.', '1. ve 2. robot: ileri, bekle(2), sonra portala.'],
          solution: ['ileri()\nbekle(2)\nileri()\nileri()\nileri()', 'ileri()\nbekle(2)\nileri()\nileri()\nileri()', 'bekle()\nileri()\nileri()\nileri()\ntopla()\nileri()'] },

        { id: 'T08', version: 1, robots: 3, concept: 'sıra', title: 'Tek Şerit',
          story: 'Üç robot tek şeritli yola sırayla girmeli. Öndeki ilerlerken arkadaki boşalan yere geçebilir.',
          grid: ['1.....G', '2######', '3######'], startDirs: [1, 0, 0],
          hints: ['Önündeki robot aynı adımda ilerliyorsa sen de onun yerine geçebilirsin.', 'Dönen robot o adımda yerinde kalır; arkasındaki beklemeli.', 'arkadas_onde() önünde robot var mı diye bakar.'],
          solution: ['for i in range(6):\n    ileri()', 'ileri()\nsaga_don()\nfor i in range(6):\n    ileri()', 'ileri()\nbekle()\nileri()\nsaga_don()\nfor i in range(6):\n    ileri()'] },

        { id: 'T09', version: 1, robots: 3, concept: 'paylaşım', title: 'Anahtar Zinciri',
          story: 'Bir anahtar bir kapıyı açar ve harcanır. 2. robotun kapısının arkasında ikinci anahtar var. Kim önce kullanacak?',
          grid: ['1k..W#', '######', '2Dk..X', '######', '3..D.Y'], startDirs: [1, 1, 1],
          hints: ['İki robot aynı anda tek anahtarla kapıya girerse yalnızca biri geçer.', '3. robot ikinci anahtarı beklemeli. 2. robot anahtarı alınca sinyal versin.', '3. robot: while not sinyal_var(): bekle()'],
          solution: ['ileri()\ntopla()\nileri()\nileri()\nileri()',
                     'while anahtar_sayisi() == 0:\n    bekle()\nileri()\nileri()\ntopla()\nsinyal_ver()\nileri()\nileri()\nileri()',
                     'ileri()\nileri()\nwhile not sinyal_var():\n    bekle()\nileri()\nileri()\nileri()'] },

        { id: 'T10', version: 1, robots: 3, concept: 'sinyal', title: 'Nöbet Değişimi',
          story: '1. robot 2. robotun kapısını, 2. robot da 3. robotun kapısını açar. Nöbeti doğru anda devredin!',
          grid: ['1P..W#', '######', '2.pQ.X', '######', '3..q.Y'], startDirs: [1, 1, 1],
          hints: ['P plakası p kapısını, Q plakası q kapısını açar.', '2. robot Q plakasına çıkınca sinyal versin; 1. robot sinyali görünce plakadan ayrılsın.', '3. robot: while not kapi_acik(): bekle()'],
          solution: ['ileri()\nwhile not sinyal_var():\n    bekle()\nileri()\nileri()\nileri()',
                     'ileri()\nileri()\nileri()\nsinyal_ver()\nileri()\nileri()',
                     'ileri()\nileri()\nwhile not kapi_acik():\n    bekle()\nileri()\nileri()\nileri()'] },

        { id: 'T11', version: 1, robots: 4, concept: 'zamanlama', title: 'İki Takım',
          story: 'Dört robot iki çift oldu. Her çiftte biri plakada nöbet tutar, öteki kapıdan geçer.',
          grid: ['1P..W', '#####', '2p..X', '#####', '3Q..Y', '#####', '4q..Z'], startDirs: [1, 1, 1, 1],
          hints: ['P plakası p kapısını, Q plakası q kapısını açar.', 'Kapıdan geçen robot bir adım beklemeli.', 'Nöbetçiler: ileri, bekle(2), sonra portala.'],
          solution: ['ileri()\nbekle(2)\nileri()\nileri()\nileri()', 'bekle()\nileri()\nileri()\nileri()\nileri()',
                     'ileri()\nbekle(2)\nileri()\nileri()\nileri()', 'bekle()\nileri()\nileri()\nileri()\nileri()'] },

        { id: 'T12', version: 1, robots: 4, concept: 'paylaşım', title: 'Büyük Kapı',
          story: 'Son görev! İki nöbetçi, bir kristal avcısı ve bir anahtar taşıyıcısı. Herkes kendi işini doğru anda yapmalı.',
          grid: ['1P...W', '2P...X', '3p..cY', 'k4..DZ'], startDirs: [1, 1, 1, 3],
          hints: ['4. robot önce geri dönüp anahtarı almalı.', '3. robot kapı açılınca geçsin, kristali almayı unutmasın.', 'Nöbetçiler 3. robot kapıdan çıkana kadar plakada kalmalı.'],
          solution: ['ileri()\nbekle(2)\nfor i in range(4):\n    ileri()', 'ileri()\nbekle(2)\nfor i in range(4):\n    ileri()',
                     'bekle()\nfor i in range(4):\n    ileri()\ntopla()\nileri()',
                     'ileri()\ntopla()\nsola_don()\nsola_don()\nfor i in range(5):\n    ileri()'] }
    ];

    // Üretilen bölümler (tools/gen-team-levels.cjs): ekip büyüklüğü başına toplam 100 bölüme tamamlar. Çözümleri tarayıcıya gönderilmez.
    var GEN = root.AATeamLevelsGen || [];
    if (!GEN.length && typeof require !== 'undefined') { try { GEN = require('./team-levels-gen.js'); } catch (e) { GEN = []; } }
    L = L.concat(GEN);

    var cache = null;
    /** Bölümler; parTicks örnek çözümden hesaplanır (motor yüklüyse). */
    function levels() {
        if (cache) return cache;
        cache = L.map(function (lv, i) {
            var o = {}; for (var k in lv) o[k] = lv[k];
            o.no = i + 1;
            if (T && !o.parTicks) {
                var r = T.simulateLevel(o, o.solution.map(function (c) { return { lang: 'python', code: c }; }));
                o.parTicks = r.success ? r.ticks : 0;
            }
            return o;
        });
        return cache;
    }
    function byId(id) { var a = levels(); for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; }
    /** Ekip büyüklüğüne uyan bölümler (oda aralığı bunlardan seçilir). */
    function forTeamSize(n) { return levels().filter(function (l) { return l.robots === Number(n); }); }

    var AATeamLevels = { levels: levels, byId: byId, forTeamSize: forTeamSize, raw: L, manualCount: 12 };
    if (typeof module !== 'undefined' && module.exports) module.exports = AATeamLevels;
    root.AATeamLevels = AATeamLevels;
})(typeof window !== 'undefined' ? window : globalThis);
