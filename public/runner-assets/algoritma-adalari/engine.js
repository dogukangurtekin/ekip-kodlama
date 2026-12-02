/* Algoritma Adaları - dünya motoru (görüntüden bağımsız, test edilebilir).
   Harita karakterleri:
     ' ' boşluk (düşülür)   '#' kaya/ağaç (geçilmez)   '.' yol   'S' başlangıç   'G' hedef (portal)
     'c' kristal            'k' anahtar                'D' kilitli kapı (anahtarla açılır)   'L' lav (yanılır)
   Yönler: 0 kuzey, 1 doğu, 2 güney, 3 batı. */
(function (root) {
    'use strict';
    var DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
    var DIR_TR = ['yukarı', 'sağa', 'aşağı', 'sola'];

    function parseMap(grid) {
        var h = grid.length, w = 0, i, x, y;
        for (i = 0; i < h; i++) w = Math.max(w, grid[i].length);
        var tiles = [], start = null, goal = null, crystals = [], keys = [];
        for (y = 0; y < h; y++) {
            var row = [];
            for (x = 0; x < w; x++) {
                var ch = grid[y].charAt(x) || ' ';
                var t = ch;
                if (ch === 'S') { start = { x: x, y: y }; t = '.'; }
                else if (ch === 'G') { goal = { x: x, y: y }; t = '.'; }
                else if (ch === 'c') { crystals.push({ x: x, y: y }); t = '.'; }
                else if (ch === 'k') { keys.push({ x: x, y: y }); t = '.'; }
                row.push(t);
            }
            tiles.push(row);
        }
        return { w: w, h: h, tiles: tiles, start: start, goal: goal, crystals: crystals, keys: keys };
    }

    function World(level) {
        this.level = level;
        this.map = parseMap(level.grid);
        if (!this.map.start || !this.map.goal) throw new Error('Bölüm ' + level.id + ': başlangıç ya da hedef eksik');
        this.reset();
    }

    World.prototype.reset = function () {
        var m = this.map;
        this.x = m.start.x; this.y = m.start.y;
        this.dir = typeof this.level.dir === 'number' ? this.level.dir : 1;
        this.items = {}; // "x,y" -> 'c' | 'k'
        var self = this;
        m.crystals.forEach(function (p) { self.items[p.x + ',' + p.y] = 'c'; });
        m.keys.forEach(function (p) { self.items[p.x + ',' + p.y] = 'k'; });
        this.crystalsLeft = m.crystals.length;
        this.keysHeld = 0;
        this.opened = {};
        this.alive = true;
        this.moves = 0;
        this.visited = {}; this.visited[this.x + ',' + this.y] = true;
    };

    World.prototype.tile = function (x, y) {
        if (y < 0 || y >= this.map.h || x < 0 || x >= this.map.w) return ' ';
        var t = this.map.tiles[y][x];
        if (t === 'D' && this.opened[x + ',' + y]) return '.';
        return t;
    };

    // Yürünebilir mi (sensörler için): yol, açık kapı ya da anahtar varsa kapı
    World.prototype.passable = function (x, y) {
        var t = this.tile(x, y);
        if (t === '.') return true;
        if (t === 'D') return this.keysHeld > 0;
        return false;
    };

    World.prototype.ahead = function (turn) {
        var d = (this.dir + (turn || 0) + 4) % 4;
        return { x: this.x + DX[d], y: this.y + DY[d] };
    };

    World.prototype.forward = function () {
        var n = this.ahead(0);
        var t = this.tile(n.x, n.y);
        var from = { x: this.x, y: this.y };
        if (t === ' ') return { type: 'fall', fail: true, from: from, to: n, message: 'Robot boşluğa düşecekti! Önü boşken ilerleyemezsin.' };
        if (t === '#') return { type: 'bump', fail: true, from: from, to: n, message: 'Robot ' + this.obstacleName() + ' çarptı! Önünü kontrol et.' };
        if (t === 'D') {
            if (this.keysHeld <= 0) return { type: 'bump', fail: true, door: true, from: from, to: n, message: 'Kapı kilitli! Önce bir anahtar toplamalısın.' };
            this.keysHeld--;
            this.opened[n.x + ',' + n.y] = true;
            this.x = n.x; this.y = n.y; this.moves++;
            this.visited[n.x + ',' + n.y] = true;
            return { type: 'move', door: true, from: from, to: n };
        }
        this.x = n.x; this.y = n.y; this.moves++;
        this.visited[n.x + ',' + n.y] = true;
        if (t === 'L') { this.alive = false; return { type: 'lava', fail: true, from: from, to: n, message: 'Robot lava bastı! Lav karelerinden kaçınmalısın.' }; }
        return { type: 'move', from: from, to: n };
    };

    World.prototype.obstacleName = function () {
        var w = this.level.world || 1;
        return ['', 'ağaca', 'kayaya', 'buz duvarına', 'kaya duvarına', 'metal duvara'][w] || 'engele';
    };

    World.prototype.turn = function (delta) {
        var from = this.dir;
        this.dir = (this.dir + delta + 4) % 4;
        return { type: 'turn', from: from, to: this.dir, delta: delta };
    };

    World.prototype.collect = function () {
        var key = this.x + ',' + this.y;
        var it = this.items[key];
        if (!it) return { type: 'nothing', fail: true, message: 'Burada toplanacak bir şey yok! Kristal ya da anahtarın üstündeyken topla() kullan.' };
        delete this.items[key];
        if (it === 'c') this.crystalsLeft--; else this.keysHeld++;
        return { type: 'collect', item: it, at: { x: this.x, y: this.y } };
    };

    World.prototype.atGoal = function () { return this.x === this.map.goal.x && this.y === this.map.goal.y; };
    World.prototype.won = function () { return this.alive && this.atGoal() && this.crystalsLeft === 0; };

    World.prototype.resultMessage = function () {
        if (this.won()) return null;
        if (this.atGoal() && this.crystalsLeft > 0) return 'Hedefe vardın ama ' + this.crystalsLeft + ' kristal toplanmadı. Tüm kristalleri topla!';
        if (this.crystalsLeft > 0 && !this.atGoal()) return 'Program bitti ama robot hedefte değil. Kalan kristal: ' + this.crystalsLeft + '.';
        return 'Program bitti ama robot hedefe ulaşmadı. Hedef portala kadar git!';
    };

    /** Yorumlayıcıya verilecek robot komutları */
    World.prototype.api = function () {
        var w = this;
        return {
            ileri: { kind: 'action', fn: function () { return w.forward(); }, help: 'Bir kare ileri gider.' },
            sola_don: { kind: 'action', fn: function () { return w.turn(-1); }, help: 'Olduğu yerde sola döner.' },
            saga_don: { kind: 'action', fn: function () { return w.turn(1); }, help: 'Olduğu yerde sağa döner.' },
            topla: { kind: 'action', fn: function () { return w.collect(); }, help: 'Bulunduğu karedeki kristali ya da anahtarı alır.' },
            onu_bos: { kind: 'sensor', fn: function () { var a = w.ahead(0); return w.passable(a.x, a.y); }, help: 'Önü yürünebilir ise True.' },
            solu_bos: { kind: 'sensor', fn: function () { var a = w.ahead(-1); return w.passable(a.x, a.y); }, help: 'Solu yürünebilir ise True.' },
            sagi_bos: { kind: 'sensor', fn: function () { var a = w.ahead(1); return w.passable(a.x, a.y); }, help: 'Sağı yürünebilir ise True.' },
            kristal_var: { kind: 'sensor', fn: function () { return !!w.items[w.x + ',' + w.y]; }, help: 'Bulunduğu karede kristal ya da anahtar varsa True.' },
            hedefte: { kind: 'sensor', fn: function () { return w.atGoal(); }, help: 'Robot hedef portaldaysa True.' }
        };
    };

    var AAEngine = { World: World, parseMap: parseMap, DX: DX, DY: DY, DIR_TR: DIR_TR };
    if (typeof module !== 'undefined' && module.exports) module.exports = AAEngine;
    root.AAEngine = AAEngine;
})(typeof window !== 'undefined' ? window : globalThis);
