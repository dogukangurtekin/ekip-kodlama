/* Algoritma Adaları - Ekip Görevi çok robotlu motoru (görüntüden bağımsız, deterministik, test edilebilir).
   2-4 robot aynı haritada, her biri kendi programıyla, adım adım (tick) ve AYNI ANDA çalışır.

   Harita karakterleri (tek oyunculu motordakilere ek olarak):
     '1'-'4' robot başlangıcı          'W' 'X' 'Y' 'Z' robota özel hedef portalı (W → 1. robot ... Z → 4. robot)   'G' ortak portal
     'P' / 'Q' basınç plakası           'p' / 'q' plaka kapısı: grubundaki TÜM plakalara basılıyken açık
     '.' yol  '#' engel  ' ' boşluk  'L' lav  'c' kristal  'k' anahtar (ekip envanterine gider)  'D' kilitli kapı
   Yönler: 0 kuzey, 1 doğu, 2 güney, 3 batı.

   Her tick:
     1) Her robotun programı bir sonraki EYLEME kadar ilerletilir (eylem uygulanmaz, NİYET olarak toplanır).
        Sensörler tick başındaki durumu görür. Bir tick'te çok uzun "düşünen" robot (eylemsiz LINE_BUDGET satır)
        o tick'i beklemiş sayılır ve bir sonraki tick'te kaldığı yerden devam eder (bekleme döngüleri böyle çalışır).
     2) Niyetler aynı anda çözülür: aynı kareye giriş ya da yer değiştirme → çarpışma (ikisi de yerinde kalır);
        kıpırdamayan robotun karesine giriş → engellendi; zincirleme ilerleme serbest; kapalı döngü → hepsi bekler.
        Çarpışma ve engellenme programı DURDURMAZ, yalnızca o adımı boşa harcatır.
     3) Robot kendi portalına (ya da ortak portala) girince portaldan geçer ve haritadan çıkar.
   Sıra her yerde robot numarasına göredir; Math.random, saat ya da Map/Set sırası kullanılmaz. */
(function (root) {
    'use strict';
    var I = root.AAInterp || (typeof require !== 'undefined' ? require('./interp.js') : null);

    var VERSION = 1;
    var DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
    var LINE_BUDGET = 60;
    var DEFAULT_MAX_TICKS = 400;
    var ROBOT_NAMES = ['1. robot', '2. robot', '3. robot', '4. robot'];
    var GOAL_CHARS = 'WXYZ';
    // Işınlanma kapıları: PORTAL_A[i] ile PORTAL_B[i] aynı çiftin iki ucudur (en çok 6 çift).
    var PORTAL_A = 'abefhi', PORTAL_B = 'ABCFHI';

    function key(x, y) { return x + ',' + y; }

    // ------------------------------------------------------------------ harita
    function parseTeamMap(grid, robotCount) {
        var h = grid.length, w = 0, x, y;
        for (y = 0; y < h; y++) w = Math.max(w, grid[y].length);
        var tiles = [], starts = [], goals = [], shared = [], items = {}, crystals = 0;
        var plates = { P: [], Q: [] }, gates = { p: [], q: [] }, tpEnds = {}, monsters = [], bonus = 0;
        for (y = 0; y < h; y++) {
            var row = [];
            for (x = 0; x < w; x++) {
                var ch = grid[y].charAt(x) || ' ', t = ch;
                if (ch >= '1' && ch <= '4') { starts[ch.charCodeAt(0) - 49] = { x: x, y: y }; t = '.'; }
                else if (GOAL_CHARS.indexOf(ch) >= 0) { goals[GOAL_CHARS.indexOf(ch)] = { x: x, y: y }; t = '.'; }
                else if (ch === 'G') { shared.push({ x: x, y: y }); t = '.'; }
                else if (ch === 'c') { items[key(x, y)] = 'c'; crystals++; t = '.'; }
                else if (ch === 'k') { items[key(x, y)] = 'k'; t = '.'; }
                else if (ch === 'E') { items[key(x, y)] = 'e'; bonus++; t = '.'; }
                else if (PORTAL_A.indexOf(ch) >= 0 || PORTAL_B.indexOf(ch) >= 0) { tpEnds[ch] = { x: x, y: y }; t = '.'; }
                else if (ch === 'm' || ch === 'n') { monsters.push({ x: x, y: y, dir: ch === 'm' ? 1 : 2 }); t = '.'; }
                else if (ch === 'P' || ch === 'Q') plates[ch].push({ x: x, y: y });
                else if (ch === 'p' || ch === 'q') gates[ch].push({ x: x, y: y });
                else if ('.#L D'.indexOf(ch) < 0) t = '#';
                row.push(t);
            }
            tiles.push(row);
        }
        for (var s = 0; s < robotCount; s++) {
            if (!starts[s]) throw new Error('Ekip haritası: ' + ROBOT_NAMES[s] + ' için başlangıç (' + (s + 1) + ') yok.');
            if (!goals[s] && !shared.length) throw new Error('Ekip haritası: ' + ROBOT_NAMES[s] + ' için hedef portal yok.');
        }
        var tps = {}, tpList = [];
        for (var pi = 0; pi < PORTAL_A.length; pi++) {
            var pr = [PORTAL_A.charAt(pi), PORTAL_B.charAt(pi)], a = tpEnds[pr[0]], b = tpEnds[pr[1]];
            if (!a && !b) continue;
            if (!a || !b) throw new Error('Ekip haritası: ışınlanma kapısının (' + pr[0] + '/' + pr[1] + ') iki ucu da olmalı.');
            tpList.push({ x: a.x, y: a.y, pair: pi }, { x: b.x, y: b.y, pair: pi });
            tps[key(a.x, a.y)] = { x: b.x, y: b.y }; tps[key(b.x, b.y)] = { x: a.x, y: a.y };
        }
        return { w: w, h: h, tiles: tiles, starts: starts, goals: goals, shared: shared, items: items, crystals: crystals, plates: plates, gates: gates, tps: tps, tpList: tpList, monsters: monsters, bonus: bonus };
    }

    // ------------------------------------------------------------------ yardımcılar
    function errText(e) {
        if (!e) return 'Bilinmeyen hata';
        var m = e.message || String(e);
        return e.line ? e.line + '. satır: ' + m : m;
    }
    function countLines(code) {
        var n = 0, a = normCode(code).split('\n');
        for (var i = 0; i < a.length; i++) { var t = a[i].trim(); if (t && t.charAt(0) !== '#') n++; }
        return n;
    }
    /** Bölüm kuralları: sadece-kod ve komut (satır/blok) sınırı. Hata metni döner, uygunsa null. */
    function limitError(level, program, src) {
        if (level.codeOnly && program && program.lang === 'blocks') return 'Bu bölümde blok kullanılamaz: Python kodu yazmalısın.';
        if (level.maxLines) { var c = countLines(src); if (c > level.maxLines) return 'Komut sınırı aşıldı: en fazla ' + level.maxLines + ' satır kullanabilirsin (şu an ' + c + ').'; }
        return null;
    }
    function normCode(code) { return String(code == null ? '' : code).replace(/\r\n?/g, '\n'); }

    /** Programların kanonik metni: PHP tarafı (TeamProgramHash) bununla AYNI metni üretmelidir. */
    function canonical(levelId, levelVersion, programs) {
        var p = [];
        for (var s = 0; s < programs.length; s++) {
            var pr = programs[s] || {};
            p.push({ s: s, lang: pr.lang === 'blocks' ? 'blocks' : 'python', code: normCode(pr.code) });
        }
        return JSON.stringify({ e: VERSION, l: String(levelId), v: Number(levelVersion) || 1, p: p });
    }

    // SHA-256 (eşzamanlı, bağımlılıksız). Girdi UTF-8'e çevrilir.
    function utf8Bytes(str) {
        if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str);
        var s = unescape(encodeURIComponent(str)), out = new Uint8Array(s.length);
        for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
        return out;
    }
    var K256 = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
        0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
        0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
        0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
    function sha256(str) {
        var bytes = utf8Bytes(str), len = bytes.length;
        var withPad = ((len + 9 + 63) >> 6) << 6, m = new Uint8Array(withPad);
        m.set(bytes); m[len] = 0x80;
        var bitLen = len * 8;
        m[withPad - 4] = (bitLen >>> 24) & 255; m[withPad - 3] = (bitLen >>> 16) & 255; m[withPad - 2] = (bitLen >>> 8) & 255; m[withPad - 1] = bitLen & 255;
        m[withPad - 8] = Math.floor(len / 0x20000000) & 255;
        var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], W = new Array(64);
        function rotr(v, n) { return (v >>> n) | (v << (32 - n)); }
        for (var o = 0; o < withPad; o += 64) {
            for (var i = 0; i < 16; i++) W[i] = (m[o + i * 4] << 24) | (m[o + i * 4 + 1] << 16) | (m[o + i * 4 + 2] << 8) | m[o + i * 4 + 3];
            for (i = 16; i < 64; i++) {
                var s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3), s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
                W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
            }
            var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], hh = H[7];
            for (i = 0; i < 64; i++) {
                var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25), ch = (e & f) ^ (~e & g), t1 = (hh + S1 + ch + K256[i] + W[i]) | 0;
                var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22), mj = (a & b) ^ (a & c) ^ (b & c), t2 = (S0 + mj) | 0;
                hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
            }
            H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
            H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + hh) | 0;
        }
        return H.map(function (v) { return ('00000000' + (v >>> 0).toString(16)).slice(-8); }).join('');
    }
    function programsHash(levelId, levelVersion, programs) { return sha256(canonical(levelId, levelVersion, programs)); }

    // ------------------------------------------------------------------ dünya
    function TeamWorld(level, robotCount) {
        this.level = level;
        this.n = robotCount;
        this.map = parseTeamMap(level.grid, robotCount);
        var m = this.map, dirs = level.startDirs || [];
        this.items = {};
        var ik = Object.keys(m.items).sort();
        for (var i = 0; i < ik.length; i++) this.items[ik[i]] = m.items[ik[i]];
        this.crystalsLeft = m.crystals;
        this.bonusLeft = m.bonus || 0;
        this.monsters = (m.monsters || []).map(function (q) { return { x: q.x, y: q.y, dir: q.dir }; });
        this.keys = 0;
        this.opened = {};
        this.gateOpen = { p: false, q: false };
        this.signal = false;
        this.robots = [];
        for (var s = 0; s < robotCount; s++) {
            this.robots.push({ slot: s, x: m.starts[s].x, y: m.starts[s].y, dir: typeof dirs[s] === 'number' ? dirs[s] : 1,
                arrived: false, dead: false, finished: false, error: null, waitLeft: 0, blockedStreak: 0, moves: 0, collisions: 0, passive: false });
        }
        this.updateGates();
    }
    TeamWorld.prototype.tile = function (x, y) {
        if (y < 0 || y >= this.map.h || x < 0 || x >= this.map.w) return ' ';
        var t = this.map.tiles[y][x];
        if (t === 'D' && this.opened[key(x, y)]) return '.';
        return t;
    };
    TeamWorld.prototype.robotAt = function (x, y) {
        for (var i = 0; i < this.robots.length; i++) { var r = this.robots[i]; if (!r.arrived && r.x === x && r.y === y) return r; }
        return null;
    };
    /** Sensörler için yürünebilirlik (robotlar hesaba katılmaz; onlar için arkadas_onde()). */
    TeamWorld.prototype.passable = function (x, y) {
        var t = this.tile(x, y);
        if (t === '.' || t === 'P' || t === 'Q') return true;
        if (t === 'p' || t === 'q') return this.gateOpen[t];
        if (t === 'D') return this.keys > 0;
        return false;
    };
    TeamWorld.prototype.ahead = function (r, turn) { var d = (r.dir + (turn || 0) + 4) % 4; return { x: r.x + DX[d], y: r.y + DY[d] }; };
    TeamWorld.prototype.goalOf = function (r) { return this.map.goals[r.slot] || null; };
    TeamWorld.prototype.isGoalFor = function (r, x, y) {
        var g = this.goalOf(r);
        if (g && g.x === x && g.y === y) return true;
        for (var i = 0; i < this.map.shared.length; i++) if (this.map.shared[i].x === x && this.map.shared[i].y === y) return true;
        return false;
    };
    TeamWorld.prototype.updateGates = function () {
        var self = this;
        ['p', 'q'].forEach(function (g) {
            var plates = self.map.plates[g.toUpperCase()];
            var pressed = plates.length > 0 && plates.every(function (p) { var r = self.robotAt(p.x, p.y); return !!r && !r.dead; });
            // Kapı kapanacakken içinde robot varsa açık kalır (robot ezilmez).
            var held = self.map.gates[g].some(function (p) { return !!self.robotAt(p.x, p.y); });
            self.gateOpen[g] = pressed || held;
        });
    };
    TeamWorld.prototype.snapshot = function (tick) {
        return {
            t: tick,
            robots: this.robots.map(function (r) { return { slot: r.slot, x: r.x, y: r.y, dir: r.dir, arrived: r.arrived, dead: r.dead }; }),
            gates: { p: this.gateOpen.p, q: this.gateOpen.q },
            opened: Object.keys(this.opened).sort(),
            items: Object.keys(this.items).sort().map(function (k) { return k + ',' + this.items[k]; }, this),
            keys: this.keys, crystalsLeft: this.crystalsLeft, bonusLeft: this.bonusLeft, signal: this.signal,
            monsters: this.monsters.map(function (q) { return { x: q.x, y: q.y, dir: q.dir }; })
        };
    };
    TeamWorld.prototype.monsterAt = function (x, y) {
        for (var i = 0; i < this.monsters.length; i++) if (this.monsters[i].x === x && this.monsters[i].y === y) return this.monsters[i];
        return null;
    };
    /** Canavar yalnızca düz yol ve plaka karelerinde gezer (portal, hedef, kapı, lav ve duvara girmez). */
    TeamWorld.prototype.monsterCan = function (x, y) {
        var t = this.tile(x, y);
        if (t !== '.' && t !== 'P' && t !== 'Q') return false;
        var k = key(x, y), m = this.map, i;
        if (m.tps[k]) return false;
        for (i = 0; i < m.goals.length; i++) if (m.goals[i] && m.goals[i].x === x && m.goals[i].y === y) return false;
        for (i = 0; i < m.shared.length; i++) if (m.shared[i].x === x && m.shared[i].y === y) return false;
        return true;
    };
    /** Her canavar tick sonunda bir kare ilerler; önü kapalıysa yön değiştirir ve o tick yerinde kalır. */
    TeamWorld.prototype.stepMonsters = function () {
        for (var i = 0; i < this.monsters.length; i++) {
            var q = this.monsters[i], nx = q.x + DX[q.dir], ny = q.y + DY[q.dir];
            q.px = q.x; q.py = q.y;
            if (this.monsterCan(nx, ny)) { q.x = nx; q.y = ny; } else q.dir = (q.dir + 2) % 4;
        }
    };

    /** Bir robotun yorumlayıcıya verilecek komutları. Eylemler dünyayı DEĞİŞTİRMEZ, niyet döndürür. */
    TeamWorld.prototype.api = function (r) {
        var w = this;
        function intent(name, extra) { var o = { type: 'intent', intent: name, robot: r.slot }; if (extra) for (var k in extra) o[k] = extra[k]; return o; }
        return {
            ileri: { kind: 'action', fn: function () { return intent('forward'); }, help: 'Bir kare ileri gider.' },
            sola_don: { kind: 'action', fn: function () { return intent('turn', { delta: -1 }); }, help: 'Olduğu yerde sola döner.' },
            saga_don: { kind: 'action', fn: function () { return intent('turn', { delta: 1 }); }, help: 'Olduğu yerde sağa döner.' },
            geri_don: { kind: 'action', fn: function () { return intent('turn', { delta: 2 }); }, help: 'Olduğu yerde arkasını döner.' },
            topla: { kind: 'action', fn: function () { return intent('collect'); }, help: 'Bulunduğu karedeki kristali ya da anahtarı alır. Anahtar tüm ekibin olur.' },
            bekle: { kind: 'action', args: 1, fn: function (n) {
                if (n === undefined) n = 1;
                if (typeof n !== 'number' || n !== Math.floor(n) || n < 1 || n > 20) throw new I.PyError('bekle() içine 1 ile 20 arasında bir tam sayı yaz. Örnek: bekle(3)');
                return intent('wait', { n: n });
            }, help: 'Bir adım bekler. bekle(3) üç adım bekler.' },
            sinyal_ver: { kind: 'action', fn: function () { return intent('signal', { on: true }); }, help: 'Ekibin ortak sinyalini yakar.' },
            sinyali_indir: { kind: 'action', fn: function () { return intent('signal', { on: false }); }, help: 'Ekibin ortak sinyalini söndürür.' },
            onu_bos: { kind: 'sensor', fn: function () { var a = w.ahead(r, 0); return w.passable(a.x, a.y); }, help: 'Önü yürünebilir ise True.' },
            solu_bos: { kind: 'sensor', fn: function () { var a = w.ahead(r, -1); return w.passable(a.x, a.y); }, help: 'Solu yürünebilir ise True.' },
            sagi_bos: { kind: 'sensor', fn: function () { var a = w.ahead(r, 1); return w.passable(a.x, a.y); }, help: 'Sağı yürünebilir ise True.' },
            kristal_var: { kind: 'sensor', fn: function () { return !!w.items[key(r.x, r.y)]; }, help: 'Bulunduğu karede kristal ya da anahtar varsa True.' },
            hedefte: { kind: 'sensor', fn: function () { return w.isGoalFor(r, r.x, r.y); }, help: 'Robot hedef portaldaysa True.' },
            plakada: { kind: 'sensor', fn: function () { var t = w.tile(r.x, r.y); return t === 'P' || t === 'Q'; }, help: 'Robot bir basınç plakasının üstündeyse True.' },
            arkadas_onde: { kind: 'sensor', fn: function () { var a = w.ahead(r, 0); return !!w.robotAt(a.x, a.y); }, help: 'Hemen önünde başka bir robot varsa True.' },
            kapi_acik: { kind: 'sensor', fn: function () { var a = w.ahead(r, 0), t = w.tile(a.x, a.y); return (t === 'p' || t === 'q') ? w.gateOpen[t] : false; }, help: 'Önündeki plaka kapısı açıksa True.' },
            canavar_onde: { kind: 'sensor', fn: function () { var a = w.ahead(r, 0); return !!w.monsterAt(a.x, a.y); }, help: 'Hemen önündeki karede canavar varsa True.' },
            sinyal_var: { kind: 'sensor', fn: function () { return w.signal; }, help: 'Ekibin sinyali yanıyorsa True.' },
            anahtar_sayisi: { kind: 'sensor', fn: function () { return w.keys; }, help: 'Ekibin elindeki anahtar sayısı.' }
        };
    };

    // ------------------------------------------------------------------ simülasyon
    /**
     * level: { id, version, grid[], startDirs[], robots, parTicks }
     * programs: [{ lang, code }] robot sırasıyla (blok programlar önceden Python'a çevrilmiş olmalı)
     * opts: { maxTicks, passiveSlots: [slot] } - pasif (bağlantısı kopmuş) robot bekler, hedefe varması gerekmez.
     */
    function simulate(level, programs, opts) {
        opts = opts || {};
        var n = Math.max(1, Math.min(4, Number(level.robots) || programs.length));
        var maxTicks = Math.max(1, Number(opts.maxTicks) || Number(level.maxTicks) || DEFAULT_MAX_TICKS);
        var passive = {};
        (opts.passiveSlots || []).forEach(function (s) { passive[Number(s)] = true; });
        var w = new TeamWorld(level, n);
        var solo = opts && opts.soloSlot != null ? opts.soloSlot : null;   // yalnız bu robotun sonucu değerlendirilir
        var events = [], frames = [w.snapshot(0)], tick = 0, reason = null, success = false, failRobot = null, collisionCount = 0;

        // Derleme
        var gens = [];
        for (var s = 0; s < n; s++) {
            var r = w.robots[s];
            r.passive = !!passive[s];
            var src = r.passive ? '' : normCode((programs[s] || {}).code);
            try {
                var lerr = r.passive ? null : limitError(level, programs[s], src);
                if (lerr) throw new Error(lerr);
                var ast = I.parse(src);
                var runner = new I.Runner(ast, w.api(r), { maxSteps: maxTicks * LINE_BUDGET + 2000 });
                gens.push(runner.run());
            } catch (e) {
                r.error = errText(e); gens.push(null);
                events.push({ tick: 0, robot: s, outcome: 'error', message: r.error });
            }
        }
        for (s = 0; s < n; s++) if (w.robots[s].error) { reason = ROBOT_NAMES[s] + ' programında hata: ' + w.robots[s].error; failRobot = s; }

        function active(r) { return !r.arrived && !r.dead && !r.finished && !r.error; }

        while (!reason) {
            tick++;
            // 1) Niyet toplama
            var intents = [], teleporters = [];
            w.robots.forEach(function (q) { q.fx = q.x; q.fy = q.y; });
            for (s = 0; s < n; s++) {
                var rb = w.robots[s], it = { robot: s, kind: 'idle', ev: null };
                intents.push(it);
                if (!active(rb)) continue;
                if (rb.passive) { it.kind = 'wait'; continue; }
                if (rb.waitLeft > 0) { rb.waitLeft--; it.kind = 'wait'; continue; }
                var lines = 0;
                while (true) {
                    var res;
                    try { res = gens[s].next(); } catch (e) { rb.error = errText(e); it.kind = 'error'; events.push({ tick: tick, robot: s, outcome: 'error', message: rb.error }); break; }
                    if (res.done) { rb.finished = true; it.kind = 'idle'; break; }
                    var ev = res.value;
                    if (!ev) continue;
                    if (ev.type === 'line') { if (++lines >= LINE_BUDGET) { it.kind = 'think'; break; } continue; }
                    if (ev.type === 'print') { events.push({ tick: tick, robot: s, outcome: 'print', message: ev.text }); continue; }
                    if (ev.type === 'intent') { it.kind = ev.intent; it.ev = ev; break; }
                }
            }
            // 2) Hareket adayları
            var movers = [];
            var keysLeft = w.keys;
            intents.forEach(function (it) {
                if (it.kind !== 'forward') return;
                var r = w.robots[it.robot], to = w.ahead(r, 0), t = w.tile(to.x, to.y);
                it.from = { x: r.x, y: r.y }; it.to = to;
                if (t === ' ') return fail(it, 'fall', ROBOT_NAMES[r.slot] + ' boşluğa düşecekti! Önü boşken ilerleyemezsin.');
                if (t === '#') return fail(it, 'bump', ROBOT_NAMES[r.slot] + ' engele çarptı! Önünü kontrol et.');
                if ((t === 'p' || t === 'q') && !w.gateOpen[t]) return fail(it, 'bump', ROBOT_NAMES[r.slot] + ' kapalı kapıya çarptı! Plakaya basılmasını bekle (bekle() ya da kapi_acik() kullan).');
                if (t === 'D') {
                    if (keysLeft <= 0) return fail(it, 'bump', ROBOT_NAMES[r.slot] + ': Kapı kilitli ve ekipte anahtar yok! Önce bir anahtar toplanmalı.');
                    keysLeft--; it.usesKey = true;
                }
                it.cancel = null;
                movers.push(it);
            });
            function fail(it, type, msg) { it.kind = 'fail'; it.failType = type; it.message = msg; }

            // 3) Çakışma çözümü
            var byTarget = {};
            movers.forEach(function (m) { var k = key(m.to.x, m.to.y); (byTarget[k] = byTarget[k] || []).push(m); });
            Object.keys(byTarget).sort().forEach(function (k) { if (byTarget[k].length > 1) { collisionCount++; byTarget[k].forEach(function (m) { m.cancel = 'collision'; }); } });
            var moverAt = {};
            movers.forEach(function (m) { moverAt[key(m.from.x, m.from.y)] = m; });
            movers.forEach(function (m) {
                var o = moverAt[key(m.to.x, m.to.y)];
                // Yer değiştirme: her çift bir kez sayılır (küçük numaralı robot sayar).
                if (o && o !== m && o.to.x === m.from.x && o.to.y === m.from.y) { if (m.robot < o.robot && !(m.cancel && o.cancel)) collisionCount++; m.cancel = 'collision'; o.cancel = 'collision'; }
            });
            var changed = true;
            while (changed) {
                changed = false;
                movers.forEach(function (m) {
                    if (m.cancel) return;
                    var occ = w.robotAt(m.to.x, m.to.y);
                    if (!occ) return;
                    var om = moverAt[key(occ.x, occ.y)];
                    if (!om || om.cancel) { m.cancel = 'blocked'; changed = true; }
                });
                // Kapalı döngü (A→B, B→C, C→A): hepsi bekler.
                movers.forEach(function (m) {
                    if (m.cancel) return;
                    var seen = [m], cur = m;
                    while (true) {
                        var nx = moverAt[key(cur.to.x, cur.to.y)];
                        if (!nx || nx.cancel) return;
                        if (nx === m) { seen.forEach(function (q) { if (!q.cancel) { q.cancel = 'blocked'; changed = true; } }); return; }
                        if (seen.indexOf(nx) >= 0) return;
                        seen.push(nx); cur = nx;
                    }
                });
            }

            // 4) Uygula (robot sırasıyla)
            var signalNext = w.signal;
            intents.forEach(function (it) {
                var r = w.robots[it.robot], ev = it.ev, log = { tick: tick, robot: it.robot, intent: it.kind };
                if (it.kind === 'idle' || it.kind === 'error') return;
                if (it.kind === 'wait' || it.kind === 'think') {
                    if (it.kind === 'wait' && ev && ev.n > 1) r.waitLeft = ev.n - 1;
                    if (ev) ev.type = 'wait';
                    log.outcome = 'wait'; events.push(log); return;
                }
                if (it.kind === 'turn') { r.dir = (r.dir + ev.delta + 4) % 4; ev.type = 'turn'; log.outcome = 'turn'; events.push(log); return; }
                if (it.kind === 'signal') { signalNext = !!ev.on; ev.type = 'signal'; log.outcome = ev.on ? 'signal_on' : 'signal_off'; events.push(log); return; }
                if (it.kind === 'collect') {
                    var k = key(r.x, r.y), item = w.items[k];
                    if (!item) { ev.type = 'nothing'; ev.fail = true; ev.message = ROBOT_NAMES[r.slot] + ': Burada toplanacak bir şey yok! Kristal ya da anahtarın üstündeyken topla() kullan.'; r.error = ev.message; log.outcome = 'error'; log.message = ev.message; events.push(log); return; }
                    delete w.items[k];
                    if (item === 'c') w.crystalsLeft--; else if (item === 'e') w.bonusLeft--; else w.keys++;
                    ev.type = 'collect'; ev.item = item; log.outcome = 'collect'; log.item = item; events.push(log); return;
                }
                if (it.kind === 'fail') {
                    ev.type = it.failType; ev.fail = true; ev.message = it.message; r.error = it.message;
                    log.outcome = it.failType; log.message = it.message; log.from = it.from; log.to = it.to; events.push(log); return;
                }
                if (it.kind === 'forward') {
                    log.from = it.from; log.to = it.to;
                    if (it.cancel) {
                        ev.type = it.cancel; log.outcome = it.cancel;
                        if (it.cancel === 'collision') r.collisions++;
                        if (it.cancel === 'blocked') { r.blockedStreak++; if (r.blockedStreak === 3) log.warn = ROBOT_NAMES[r.slot] + ' 3 adımdır yolu tıkalı bekliyor, kilitlendi mi?'; }
                        events.push(log); return;
                    }
                    r.blockedStreak = 0;
                    var t = w.tile(it.to.x, it.to.y);
                    if (it.usesKey && t === 'D') { w.keys--; w.opened[key(it.to.x, it.to.y)] = true; log.door = true; }
                    r.x = it.to.x; r.y = it.to.y; r.moves++;
                    ev.type = 'move'; log.outcome = 'move';
                    if (t === 'L') { r.dead = true; ev.type = 'lava'; ev.fail = true; ev.message = ROBOT_NAMES[r.slot] + ' lava bastı!'; log.outcome = 'lava'; log.message = ev.message; }
                    else if (w.isGoalFor(r, r.x, r.y)) { r.arrived = true; log.outcome = 'arrive'; }
                    else if (w.map.tps[key(r.x, r.y)]) teleporters.push({ r: r, log: log });
                    events.push(log);
                }
            });
            // 4b) Işınlanma: hedef uç doluysa robot giriş ucunda kalır (robot sırasıyla)
            teleporters.forEach(function (tp) {
                var r = tp.r, dest = w.map.tps[key(r.x, r.y)];
                if (!dest || r.arrived || r.dead) return;
                var occ = w.robotAt(dest.x, dest.y);
                if (occ && occ !== r) { tp.log.tpBlocked = true; return; }
                tp.log.outcome = 'teleport'; tp.log.tpFrom = { x: r.x, y: r.y }; tp.log.tpTo = { x: dest.x, y: dest.y };
                r.x = dest.x; r.y = dest.y;
            });
            // 4c) Canavarlar ilerler; aynı kareye girdiyse ya da yer değiştirdiyse robotu yakalar
            if (w.monsters.length) {
                w.stepMonsters();
                w.robots.forEach(function (q) {
                    if (q.arrived || q.dead) return;
                    for (var mi = 0; mi < w.monsters.length; mi++) {
                        var mo = w.monsters[mi];
                        var same = mo.x === q.x && mo.y === q.y;
                        var swap = mo.x === q.fx && mo.y === q.fy && mo.px === q.x && mo.py === q.y && (q.fx !== q.x || q.fy !== q.y);
                        if (same || swap) {
                            q.dead = true; q.deathMsg = ROBOT_NAMES[q.slot] + ' canavara yakalandı! Canavarın ritmini izle, doğru anda geç.';
                            events.push({ tick: tick, robot: q.slot, outcome: 'caught', message: q.deathMsg, x: q.x, y: q.y });
                            break;
                        }
                    }
                });
            }
            w.signal = signalNext;
            w.updateGates();
            frames.push(w.snapshot(tick));

            // 5) Bitiş kontrolü
            var robotsArr = w.robots;
            for (s = 0; s < n && !reason; s++) {
                var q = robotsArr[s];
                if (solo !== null && s !== solo) continue;
                if (q.dead) { reason = q.deathMsg || (ROBOT_NAMES[s] + ' lava bastı! Lav karelerinden kaçınmalısınız.'); failRobot = s; }
                else if (q.error && !q.arrived) { reason = q.error; failRobot = s; }
                else if (q.finished && !q.arrived && !q.passive) { reason = 'Program bitti ama ' + ROBOT_NAMES[s] + ' hedefe ulaşmadı.'; failRobot = s; }
            }
            if (reason) break;
            var allIn = solo !== null ? robotsArr[solo].arrived : robotsArr.every(function (q) { return q.arrived || q.passive; });
            if (allIn) {
                if (solo === null && w.crystalsLeft > 0) { reason = 'Tüm robotlar portala girdi ama ' + w.crystalsLeft + ' kristal toplanmadı.'; break; }
                success = true; break;
            }
            if (tick >= maxTicks) { reason = 'Çok uzun sürdü (' + maxTicks + ' adım). Bir robot sonsuza kadar bekliyor olabilir mi?'; break; }
        }

        var blocked = 0, collisions = collisionCount;
        events.forEach(function (e) { if (e.outcome === 'blocked') blocked++; });
        var result = {
            success: success, reason: success ? null : reason, failRobot: success ? null : failRobot,
            ticks: tick, collisions: collisions, blockedCount: blocked, events: events, frames: frames,
            bonusLeft: w.bonusLeft, bonusTotal: w.map.bonus || 0, crystalsLeft: w.crystalsLeft,
            perRobot: w.robots.map(function (r) { return { slot: r.slot, moves: r.moves, collisions: r.collisions, arrived: r.arrived, passive: r.passive, error: r.error }; }),
            hash: programsHash(level.id, level.version, programs.slice(0, n))
        };
        result.stars = starsFor(result, level);
        return result;
    }

    /**
     * Bölümün tüm harita varyantlarında çalıştırır (level.grids varsa her biri, yoksa level.grid).
     * Başarı için programların HER varyantta başarılı olması gerekir; ilk başarısız varyantın sonucu döner.
     */
    function simulateLevel(level, programs, opts) {
        var grids = (level.grids && level.grids.length) ? level.grids : [level.grid];
        var results = [], ticks = 0, collisions = 0, last = null;
        for (var g = 0; g < grids.length; g++) {
            var lv = {}; for (var k in level) if (Object.prototype.hasOwnProperty.call(level, k)) lv[k] = level[k];
            lv.grid = grids[g];
            var r = simulate(lv, programs, opts);
            r.variant = g;
            results.push(r); last = r;
            ticks = Math.max(ticks, r.ticks); collisions += r.collisions;
            if (!r.success) break;
        }
        var ok = results.length === grids.length && results.every(function (r) { return r.success; });
        var out = { success: ok, reason: ok ? null : last.reason, failRobot: ok ? null : last.failRobot, failedVariant: ok ? null : last.variant,
            ticks: ticks, collisions: collisions, variants: results, crystalsLeft: last.crystalsLeft, hash: last.hash,
            bonusLeft: results.reduce(function (a, q) { return a + (q.bonusLeft || 0); }, 0), bonusTotal: last.bonusTotal || 0 };
        out.stars = starsFor(out, level);
        return out;
    }

    /** Ekip yıldızı: 3★ çarpışmasız ve par adım içinde, 2★ en çok 2 çarpışma ve 1.5×par, 1★ diğer başarılar. */
    function starsFor(result, level) {
        if (!result.success) return 0;
        var par = Number(level.parTicks) || 0;
        if (result.collisions === 0 && (!par || result.ticks <= par)) return result.bonusLeft > 0 ? 2 : 3;
        if (result.collisions <= 2 && (!par || result.ticks <= Math.ceil(par * 1.5))) return 2;
        return 1;
    }

    var AATeam = { VERSION: VERSION, countLines: countLines, LINE_BUDGET: LINE_BUDGET, MAX_TICKS: DEFAULT_MAX_TICKS, ROBOT_NAMES: ROBOT_NAMES,
        parseTeamMap: parseTeamMap, TeamWorld: TeamWorld, simulate: simulate, simulateLevel: simulateLevel, starsFor: starsFor,
        canonical: canonical, sha256: sha256, programsHash: programsHash, GOAL_CHARS: GOAL_CHARS, PORTAL_A: PORTAL_A, PORTAL_B: PORTAL_B };
    if (typeof module !== 'undefined' && module.exports) module.exports = AATeam;
    root.AATeam = AATeam;
})(typeof window !== 'undefined' ? window : globalThis);
