/* Algoritma Adaları - küçük, güvenli bir Python alt kümesi yorumlayıcısı.
   Desteklenen: atama (=, +=, -=, *=), if/elif/else, while, for .. in range(..), def (parametreli), return,
   break, continue, pass, print, and/or/not, karşılaştırmalar, + - * / // %, True/False/None, metin.
   Program adım adım (generator) çalışır; her ifade ve robot komutu bir olay üretir, böylece animasyon ve
   satır vurgusu yapılabilir. Hata mesajları Türkçe ve satır numaralıdır. */
(function (root) {
    'use strict';

    function PyError(msg, line) { this.message = msg; this.line = line || 0; }
    PyError.prototype.toString = function () { return (this.line ? this.line + '. satır: ' : '') + this.message; };

    var KEYWORDS = ['if', 'elif', 'else', 'while', 'for', 'in', 'def', 'return', 'break', 'continue', 'pass',
        'and', 'or', 'not', 'True', 'False', 'None'];

    // ---------------------------------------------------------------- sözcük çözümleyici
    function tokenize(src) {
        var toks = [];
        var lines = String(src).replace(/\r\n?/g, '\n').split('\n');
        var indents = [0];
        var depth = 0; // parantez derinliği (satır birleştirme)
        for (var ln = 0; ln < lines.length; ln++) {
            var raw = lines[ln].replace(/\t/g, '    ');
            var lineNo = ln + 1;
            var i = 0;
            if (depth === 0) {
                var m = /^( *)/.exec(raw);
                var ind = m[1].length;
                var rest = raw.slice(ind);
                if (rest === '' || rest.charAt(0) === '#') continue; // boş / yorum satırı
                var top = indents[indents.length - 1];
                if (ind > top) {
                    indents.push(ind);
                    toks.push({ t: 'INDENT', line: lineNo });
                } else if (ind < top) {
                    while (ind < indents[indents.length - 1]) {
                        indents.pop();
                        toks.push({ t: 'DEDENT', line: lineNo });
                    }
                    if (ind !== indents[indents.length - 1]) {
                        throw new PyError('Girinti hatası: satır başındaki boşluklar üstteki satırlarla uyuşmuyor.', lineNo);
                    }
                }
                i = ind;
            }
            while (i < raw.length) {
                var c = raw.charAt(i);
                if (c === ' ') { i++; continue; }
                if (c === '#') break;
                var rest2 = raw.slice(i);
                var mm;
                if ((mm = /^[0-9]+(\.[0-9]+)?/.exec(rest2))) {
                    toks.push({ t: 'NUM', v: Number(mm[0]), line: lineNo });
                    i += mm[0].length; continue;
                }
                if ((mm = /^[A-Za-z_À-ɏ][A-Za-z0-9_À-ɏ]*/.exec(rest2))) {
                    var w = mm[0];
                    toks.push({ t: KEYWORDS.indexOf(w) >= 0 ? 'KW' : 'NAME', v: w, line: lineNo });
                    i += w.length; continue;
                }
                if (c === '"' || c === "'") {
                    var j = i + 1, s = '';
                    while (j < raw.length && raw.charAt(j) !== c) {
                        if (raw.charAt(j) === '\\' && j + 1 < raw.length) { j++; var e = raw.charAt(j); s += e === 'n' ? '\n' : e; } else s += raw.charAt(j);
                        j++;
                    }
                    if (j >= raw.length) throw new PyError('Metin (tırnak) kapatılmamış.', lineNo);
                    toks.push({ t: 'STR', v: s, line: lineNo });
                    i = j + 1; continue;
                }
                var two = raw.substr(i, 2);
                if (['==', '!=', '<=', '>=', '//', '+=', '-=', '*=', '**'].indexOf(two) >= 0) {
                    toks.push({ t: 'OP', v: two, line: lineNo }); i += 2; continue;
                }
                if ('+-*/%<>=(),:'.indexOf(c) >= 0) {
                    if (c === '(') depth++;
                    if (c === ')') depth = Math.max(0, depth - 1);
                    toks.push({ t: 'OP', v: c, line: lineNo }); i++; continue;
                }
                if (c === '[' || c === ']' || c === '{' || c === '}') {
                    throw new PyError('Bu oyunda liste/sözlük kullanılmıyor: "' + c + '"', lineNo);
                }
                throw new PyError('Anlaşılmayan karakter: "' + c + '"', lineNo);
            }
            if (depth === 0) toks.push({ t: 'NL', line: lineNo });
        }
        if (depth > 0) throw new PyError('Açılan parantez kapatılmamış.', lines.length);
        while (indents.length > 1) { indents.pop(); toks.push({ t: 'DEDENT', line: lines.length }); }
        toks.push({ t: 'EOF', line: lines.length });
        return toks;
    }

    // ---------------------------------------------------------------- ayrıştırıcı
    function Parser(toks) { this.toks = toks; this.p = 0; }
    Parser.prototype.peek = function (o) { return this.toks[this.p + (o || 0)]; };
    Parser.prototype.next = function () { return this.toks[this.p++]; };
    Parser.prototype.is = function (t, v) { var k = this.peek(); return k.t === t && (v === undefined || k.v === v); };
    Parser.prototype.accept = function (t, v) { if (this.is(t, v)) return this.next(); return null; };
    Parser.prototype.expect = function (t, v, msg) {
        if (this.is(t, v)) return this.next();
        var k = this.peek();
        throw new PyError(msg || ('Beklenen "' + (v || t) + '" bulunamadı.'), k.line);
    };

    Parser.prototype.program = function () {
        var body = [];
        while (!this.is('EOF')) {
            if (this.accept('NL')) continue;
            if (this.is('INDENT')) throw new PyError('Gereksiz girinti: bu satır sola yaslanmalı.', this.peek().line);
            body.push(this.statement());
        }
        return { type: 'Program', body: body };
    };

    Parser.prototype.block = function (headLine) {
        if (!this.accept('NL')) {
            // tek satırlık blok:  if x: ileri()
            var st = this.simple();
            return [st];
        }
        if (!this.accept('INDENT')) throw new PyError('İki nokta (:) sonrası alt satır içeri girintili olmalı (4 boşluk).', headLine + 1);
        var body = [];
        while (!this.is('DEDENT') && !this.is('EOF')) {
            if (this.accept('NL')) continue;
            body.push(this.statement());
        }
        this.accept('DEDENT');
        return body;
    };

    Parser.prototype.statement = function () {
        var k = this.peek();
        if (k.t === 'KW') {
            if (k.v === 'if') return this.ifStmt();
            if (k.v === 'while') {
                this.next();
                var cond = this.expr();
                this.expect('OP', ':', '"while" satırının sonuna iki nokta (:) koy.');
                return { type: 'While', test: cond, body: this.block(k.line), line: k.line };
            }
            if (k.v === 'for') return this.forStmt();
            if (k.v === 'def') return this.defStmt();
            if (k.v === 'elif' || k.v === 'else') throw new PyError('"' + k.v + '" bir "if" bloğunun hemen altında olmalı.', k.line);
        }
        var s = this.simple();
        return s;
    };

    Parser.prototype.simple = function () {
        var k = this.peek();
        var st;
        if (k.t === 'KW' && k.v === 'pass') { this.next(); st = { type: 'Pass', line: k.line }; }
        else if (k.t === 'KW' && k.v === 'break') { this.next(); st = { type: 'Break', line: k.line }; }
        else if (k.t === 'KW' && k.v === 'continue') { this.next(); st = { type: 'Continue', line: k.line }; }
        else if (k.t === 'KW' && k.v === 'return') {
            this.next();
            var val = (this.is('NL') || this.is('EOF')) ? null : this.expr();
            st = { type: 'Return', value: val, line: k.line };
        } else if (k.t === 'NAME' && this.peek(1).t === 'OP' && ['=', '+=', '-=', '*='].indexOf(this.peek(1).v) >= 0) {
            this.next(); var op = this.next().v;
            st = { type: 'Assign', name: k.v, op: op, value: this.expr(), line: k.line };
        } else {
            var e = this.expr();
            if (this.is('OP', '=')) throw new PyError('Yalnızca bir değişkene değer atanabilir.', k.line);
            if (e.type !== 'Call') {
                if (e.type === 'Name' && this.is('NL')) {
                    throw new PyError('"' + e.name + '" tek başına bir şey yapmaz. Komut çağırmak için parantez ekle: ' + e.name + '()', k.line);
                }
                throw new PyError('Bu satır bir şey yapmıyor. Bir komut çağırmalısın, örn. ileri()', k.line);
            }
            st = { type: 'Expr', expr: e, line: k.line };
        }
        if (!this.is('EOF') && !this.is('DEDENT')) this.expect('NL', undefined, 'Bir satıra yalnızca bir komut yazılır.');
        return st;
    };

    Parser.prototype.ifStmt = function () {
        var k = this.next();
        var test = this.expr();
        this.expect('OP', ':', '"if" satırının sonuna iki nokta (:) koy.');
        var body = this.block(k.line);
        var node = { type: 'If', test: test, body: body, orelse: [], line: k.line };
        var cur = node;
        while (true) {
            var e = this.peek();
            if (e.t === 'KW' && e.v === 'elif') {
                this.next();
                var t2 = this.expr();
                this.expect('OP', ':', '"elif" satırının sonuna iki nokta (:) koy.');
                var n2 = { type: 'If', test: t2, body: this.block(e.line), orelse: [], line: e.line, elif: true };
                cur.orelse = [n2];
                cur = n2;
                continue;
            }
            if (e.t === 'KW' && e.v === 'else') {
                this.next();
                this.expect('OP', ':', '"else" kelimesinden sonra iki nokta (:) koy.');
                cur.orelse = this.block(e.line);
            }
            break;
        }
        return node;
    };

    Parser.prototype.forStmt = function () {
        var k = this.next();
        var v = this.expect('NAME', undefined, '"for" kelimesinden sonra bir değişken adı yaz (örn. for i in range(3):).');
        this.expect('KW', 'in', '"for ' + v.v + '" sonrasında "in" gelmeli.');
        var it = this.expr();
        if (it.type !== 'Call' || it.fn.type !== 'Name' || it.fn.name !== 'range') {
            throw new PyError('Bu oyunda "for" döngüsü range(...) ile kullanılır. Örn: for i in range(4):', k.line);
        }
        this.expect('OP', ':', '"for" satırının sonuna iki nokta (:) koy.');
        return { type: 'For', name: v.v, args: it.args, body: this.block(k.line), line: k.line };
    };

    Parser.prototype.defStmt = function () {
        var k = this.next();
        var name = this.expect('NAME', undefined, '"def" sonrasında fonksiyon adı yaz.').v;
        this.expect('OP', '(', 'Fonksiyon adından sonra parantez aç: def ' + name + '():');
        var params = [];
        if (!this.is('OP', ')')) {
            do { params.push(this.expect('NAME', undefined, 'Parametre adı bekleniyordu.').v); } while (this.accept('OP', ','));
        }
        this.expect('OP', ')', 'Parantezi kapat: def ' + name + '():');
        this.expect('OP', ':', 'Fonksiyon satırının sonuna iki nokta (:) koy.');
        return { type: 'Def', name: name, params: params, body: this.block(k.line), line: k.line };
    };

    // ifadeler
    Parser.prototype.expr = function () { return this.orExpr(); };
    Parser.prototype.orExpr = function () {
        var l = this.andExpr();
        while (this.is('KW', 'or')) { var k = this.next(); l = { type: 'Bool', op: 'or', l: l, r: this.andExpr(), line: k.line }; }
        return l;
    };
    Parser.prototype.andExpr = function () {
        var l = this.notExpr();
        while (this.is('KW', 'and')) { var k = this.next(); l = { type: 'Bool', op: 'and', l: l, r: this.notExpr(), line: k.line }; }
        return l;
    };
    Parser.prototype.notExpr = function () {
        if (this.is('KW', 'not')) { var k = this.next(); return { type: 'Not', v: this.notExpr(), line: k.line }; }
        return this.compare();
    };
    Parser.prototype.compare = function () {
        var l = this.arith();
        while (this.is('OP') && ['==', '!=', '<', '>', '<=', '>='].indexOf(this.peek().v) >= 0) {
            var k = this.next();
            l = { type: 'Cmp', op: k.v, l: l, r: this.arith(), line: k.line };
        }
        return l;
    };
    Parser.prototype.arith = function () {
        var l = this.term();
        while (this.is('OP', '+') || this.is('OP', '-')) { var k = this.next(); l = { type: 'Bin', op: k.v, l: l, r: this.term(), line: k.line }; }
        return l;
    };
    Parser.prototype.term = function () {
        var l = this.unary();
        while (this.is('OP') && ['*', '/', '//', '%'].indexOf(this.peek().v) >= 0) { var k = this.next(); l = { type: 'Bin', op: k.v, l: l, r: this.unary(), line: k.line }; }
        return l;
    };
    Parser.prototype.unary = function () {
        if (this.is('OP', '-')) { var k = this.next(); return { type: 'Neg', v: this.unary(), line: k.line }; }
        if (this.is('OP', '+')) { this.next(); return this.unary(); }
        return this.power();
    };
    Parser.prototype.power = function () {
        var b = this.atom();
        if (this.is('OP', '**')) { var k = this.next(); return { type: 'Bin', op: '**', l: b, r: this.unary(), line: k.line }; }
        return b;
    };
    Parser.prototype.atom = function () {
        var k = this.next();
        var node;
        if (k.t === 'NUM') node = { type: 'Const', v: k.v, line: k.line };
        else if (k.t === 'STR') node = { type: 'Const', v: k.v, line: k.line };
        else if (k.t === 'KW' && (k.v === 'True' || k.v === 'False')) node = { type: 'Const', v: k.v === 'True', line: k.line };
        else if (k.t === 'KW' && k.v === 'None') node = { type: 'Const', v: null, line: k.line };
        else if (k.t === 'NAME') node = { type: 'Name', name: k.v, line: k.line };
        else if (k.t === 'OP' && k.v === '(') {
            node = this.expr();
            this.expect('OP', ')', 'Parantezi kapatmayı unuttun.');
        } else if (k.t === 'NL' || k.t === 'EOF') {
            throw new PyError('Satır yarım kalmış.', k.line);
        } else {
            throw new PyError('Burada "' + (k.v || k.t) + '" beklenmiyordu.', k.line);
        }
        while (this.is('OP', '(')) {
            var p = this.next();
            var args = [];
            if (!this.is('OP', ')')) {
                do { args.push(this.expr()); } while (this.accept('OP', ','));
            }
            this.expect('OP', ')', 'Parantezi kapatmayı unuttun.');
            node = { type: 'Call', fn: node, args: args, line: p.line };
        }
        return node;
    };

    function parse(src) {
        var p = new Parser(tokenize(src));
        return p.program();
    }

    // ---------------------------------------------------------------- komut sayımı (blok sayısıyla aynı ölçü)
    function countStatements(body) {
        var n = 0;
        (body || []).forEach(function (s) {
            if (s.type === 'Pass') return;
            n += 1;
            if (s.type === 'If') { n += countStatements(s.body) + countStatements(s.orelse); }
            else if (s.type === 'While' || s.type === 'For' || s.type === 'Def') n += countStatements(s.body);
        });
        return n;
    }
    function usesConstruct(body, type) {
        return (body || []).some(function (s) {
            if (s.type === type) return true;
            return usesConstruct(s.body, type) || usesConstruct(s.orelse, type);
        });
    }

    // ---------------------------------------------------------------- çalıştırıcı
    function BreakSig() {} function ContinueSig() {} function ReturnSig(v) { this.v = v; }

    function lev(a, b) {
        var d = []; for (var i = 0; i <= a.length; i++) { d[i] = [i]; }
        for (var j = 1; j <= b.length; j++) d[0][j] = j;
        for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) {
            d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        }
        return d[a.length][b.length];
    }

    function typeName(v) {
        if (v === null) return 'None';
        if (typeof v === 'boolean') return 'bool';
        if (typeof v === 'number') return Number.isInteger(v) ? 'int' : 'float';
        if (typeof v === 'string') return 'str';
        return 'fonksiyon';
    }
    function repr(v) {
        if (v === null || v === undefined) return 'None';
        if (v === true) return 'True'; if (v === false) return 'False';
        if (typeof v === 'number') return String(Math.round(v * 1e6) / 1e6);
        if (typeof v === 'object' && v.__fn) return '<fonksiyon ' + v.name + '>';
        return String(v);
    }
    function truthy(v) { return !(v === null || v === undefined || v === false || v === 0 || v === ''); }

    /**
     * api: { name: { kind: 'action'|'sensor', fn: function() -> sonuç/olay, help: 'açıklama' } }
     * Robot komutları sıfır argümanlıdır.
     */
    function Runner(ast, api, opts) {
        opts = opts || {};
        this.ast = ast;
        this.api = api || {};
        this.maxSteps = opts.maxSteps || 4000;
        this.steps = 0;
        this.globals = Object.create(null);
        this.output = [];
        this.depth = 0;
    }

    Runner.prototype.knownNames = function (scope) {
        var names = Object.keys(this.api).concat(['range', 'print', 'abs', 'min', 'max', 'int', 'str', 'len']);
        names = names.concat(Object.keys(this.globals));
        if (scope && scope.locals) names = names.concat(Object.keys(scope.locals));
        return names;
    };

    Runner.prototype.suggest = function (name, scope) {
        var best = null, bd = 3;
        this.knownNames(scope).forEach(function (n) { var d = lev(name.toLowerCase(), n.toLowerCase()); if (d < bd) { bd = d; best = n; } });
        return best;
    };

    Runner.prototype.lookup = function (name, scope, line) {
        if (scope.locals && name in scope.locals) return scope.locals[name];
        if (name in this.globals) return this.globals[name];
        if (this.api[name] || ['range', 'print', 'abs', 'min', 'max', 'int', 'str', 'len'].indexOf(name) >= 0) return { __builtin: name };
        var s = this.suggest(name, scope);
        throw new PyError('"' + name + '" tanımlı değil.' + (s ? ' "' + s + '" mi demek istedin?' : ''), line);
    };

    Runner.prototype.tick = function (line) {
        this.steps++;
        if (this.steps > this.maxSteps) {
            throw new PyError('Program çok uzun sürdü. Sonsuz bir döngü olabilir mi? Döngünün bir gün bitmesini sağla.', line);
        }
    };

    Runner.prototype.run = function* () {
        // önce tüm fonksiyon tanımlarını değil, sırayla çalıştır (Python davranışı)
        yield* this.execBlock(this.ast.body, { locals: null });
    };

    Runner.prototype.execBlock = function* (body, scope) {
        for (var i = 0; i < body.length; i++) {
            yield* this.exec(body[i], scope);
        }
    };

    Runner.prototype.exec = function* (s, scope) {
        this.tick(s.line);
        if (s.type !== 'Def') yield { type: 'line', line: s.line };
        switch (s.type) {
            case 'Pass': return;
            case 'Expr': { yield* this.evalGen(s.expr, scope); return; }
            case 'Assign': {
                var v = yield* this.evalGen(s.value, scope);
                var target = scope.locals ? scope.locals : this.globals;
                if (s.op === '=') { target[s.name] = v; return; }
                var cur;
                if (s.name in target) cur = target[s.name];
                else if (scope.locals && s.name in this.globals) {
                    throw new PyError('Fonksiyon içinde dışarıdaki "' + s.name + '" değişkenini değiştiremezsin. Değeri parametre olarak gönder.', s.line);
                } else throw new PyError('"' + s.name + '" değişkenine önce bir değer vermelisin (örn. ' + s.name + ' = 0).', s.line);
                var op = s.op.charAt(0);
                target[s.name] = this.binop(op, cur, v, s.line);
                return;
            }
            case 'If': {
                var t = yield* this.evalGen(s.test, scope);
                if (truthy(t)) yield* this.execBlock(s.body, scope);
                else if (s.orelse.length) yield* this.execBlock(s.orelse, scope);
                return;
            }
            case 'While': {
                while (true) {
                    this.tick(s.line);
                    var c = yield* this.evalGen(s.test, scope);
                    if (!truthy(c)) break;
                    try { yield* this.execBlock(s.body, scope); }
                    catch (e) { if (e instanceof BreakSig) break; if (e instanceof ContinueSig) continue; throw e; }
                    yield { type: 'line', line: s.line };
                }
                return;
            }
            case 'For': {
                var args = [];
                for (var a = 0; a < s.args.length; a++) args.push(yield* this.evalGen(s.args[a], scope));
                if (args.length < 1 || args.length > 3) throw new PyError('range() 1 ile 3 arasında sayı alır.', s.line);
                args.forEach(function (x) { if (typeof x !== 'number' || !Number.isInteger(x)) throw new PyError('range() içine tam sayı yazmalısın.', s.line); });
                var start = args.length > 1 ? args[0] : 0, stop = args.length > 1 ? args[1] : args[0], step = args.length > 2 ? args[2] : 1;
                if (step === 0) throw new PyError('range() adımı 0 olamaz.', s.line);
                var tgt = scope.locals ? scope.locals : this.globals;
                for (var x = start; step > 0 ? x < stop : x > stop; x += step) {
                    tgt[s.name] = x;
                    try { yield* this.execBlock(s.body, scope); }
                    catch (e2) { if (e2 instanceof BreakSig) break; if (e2 instanceof ContinueSig) continue; throw e2; }
                }
                return;
            }
            case 'Def': {
                if (this.api[s.name]) throw new PyError('"' + s.name + '" robotun kendi komutu; fonksiyonuna başka bir ad ver.', s.line);
                var target2 = scope.locals ? scope.locals : this.globals;
                target2[s.name] = { __fn: true, name: s.name, params: s.params, body: s.body, line: s.line };
                return;
            }
            case 'Return': {
                if (!scope.locals) throw new PyError('"return" yalnızca fonksiyon içinde kullanılır.', s.line);
                var rv = s.value ? (yield* this.evalGen(s.value, scope)) : null;
                throw new ReturnSig(rv);
            }
            case 'Break': throw new BreakSig();
            case 'Continue': throw new ContinueSig();
        }
        throw new PyError('Bilinmeyen komut.', s.line);
    };

    Runner.prototype.binop = function (op, a, b, line) {
        if (op === '+') {
            if (typeof a === 'string' || typeof b === 'string') {
                if (typeof a !== typeof b) throw new PyError('Metin ile sayı toplanamaz. str(...) kullan.', line);
                return a + b;
            }
        }
        if (typeof a === 'boolean') a = a ? 1 : 0;
        if (typeof b === 'boolean') b = b ? 1 : 0;
        if (typeof a !== 'number' || typeof b !== 'number') {
            if (op === '*' && typeof a === 'string' && typeof b === 'number') return a.repeat(Math.max(0, b));
            throw new PyError('"' + op + '" işlemi ' + typeName(a) + ' ve ' + typeName(b) + ' ile yapılamaz.', line);
        }
        switch (op) {
            case '+': return a + b;
            case '-': return a - b;
            case '*': return a * b;
            case '/': if (b === 0) throw new PyError('Sıfıra bölünemez.', line); return a / b;
            case '//': if (b === 0) throw new PyError('Sıfıra bölünemez.', line); return Math.floor(a / b);
            case '%': if (b === 0) throw new PyError('Sıfıra bölünemez.', line); return ((a % b) + b) % b;
            case '**': return Math.pow(a, b);
        }
        throw new PyError('Bilinmeyen işlem ' + op, line);
    };

    Runner.prototype.evalGen = function* (e, scope) {
        switch (e.type) {
            case 'Const': return e.v;
            case 'Name': {
                var v = this.lookup(e.name, scope, e.line);
                if (v && v.__builtin && this.api[v.__builtin]) {
                    // parantezsiz robot komutu: koşullarda sık yapılan hata
                    throw new PyError('"' + e.name + '" bir komut; çalışması için parantez ekle: ' + e.name + '()', e.line);
                }
                return v;
            }
            case 'Neg': { var n = yield* this.evalGen(e.v, scope); if (typeof n !== 'number') throw new PyError('Eksi işareti yalnızca sayılarla kullanılır.', e.line); return -n; }
            case 'Not': { var b = yield* this.evalGen(e.v, scope); return !truthy(b); }
            case 'Bool': {
                var l = yield* this.evalGen(e.l, scope);
                if (e.op === 'and') { if (!truthy(l)) return l; return yield* this.evalGen(e.r, scope); }
                if (truthy(l)) return l; return yield* this.evalGen(e.r, scope);
            }
            case 'Cmp': {
                var a = yield* this.evalGen(e.l, scope), c = yield* this.evalGen(e.r, scope);
                switch (e.op) {
                    case '==': return a === c;
                    case '!=': return a !== c;
                }
                if (typeof a !== typeof c || (typeof a !== 'number' && typeof a !== 'string')) {
                    throw new PyError(typeName(a) + ' ile ' + typeName(c) + ' karşılaştırılamaz.', e.line);
                }
                switch (e.op) { case '<': return a < c; case '>': return a > c; case '<=': return a <= c; case '>=': return a >= c; }
                break;
            }
            case 'Bin': {
                var x = yield* this.evalGen(e.l, scope), y = yield* this.evalGen(e.r, scope);
                return this.binop(e.op, x, y, e.line);
            }
            case 'Call': return yield* this.call(e, scope);
        }
        throw new PyError('Anlaşılmayan ifade.', e.line);
    };

    Runner.prototype.call = function* (e, scope) {
        if (e.fn.type !== 'Name') throw new PyError('Yalnızca adıyla bir komut çağrılabilir.', e.line);
        var name = e.fn.name;
        var f = this.lookup(name, scope, e.line);
        var args = [];
        for (var i = 0; i < e.args.length; i++) args.push(yield* this.evalGen(e.args[i], scope));
        if (f && f.__builtin) {
            var api = this.api[name];
            if (api) {
                // api.args: komutun alabileceği en çok parametre sayısı (ör. ekip modundaki bekle(n)); yoksa parametre alınmaz.
                var maxArgs = api.args || 0;
                if (args.length > maxArgs) {
                    if (!maxArgs) throw new PyError(name + '() parantez içine bir şey almaz. Tekrar etmek için döngü kullan.', e.line);
                    throw new PyError(name + '() en çok ' + maxArgs + ' değer alır.', e.line);
                }
                if (api.kind === 'action') {
                    var ev = api.fn.apply(null, args);
                    ev = ev || {};
                    ev.line = e.line;
                    ev.cmd = name;
                    yield ev;
                    if (ev.fail) throw new PyError(ev.message || 'Robot bunu yapamadı.', e.line);
                    return null;
                }
                return api.fn.apply(null, args);
            }
            switch (name) {
                case 'print': {
                    var txt = args.map(repr).join(' ');
                    this.output.push(txt);
                    yield { type: 'print', text: txt, line: e.line };
                    return null;
                }
                case 'abs': return Math.abs(args[0]);
                case 'min': return Math.min.apply(null, args);
                case 'max': return Math.max.apply(null, args);
                case 'int': { var iv = parseInt(args[0], 10); if (isNaN(iv)) throw new PyError('int() bir sayıya çevrilemedi.', e.line); return iv; }
                case 'str': return repr(args[0]);
                case 'len': if (typeof args[0] !== 'string') throw new PyError('len() yalnızca metinle kullanılır.', e.line); return args[0].length;
                case 'range': throw new PyError('range() yalnızca "for" döngüsünde kullanılır.', e.line);
            }
        }
        if (!f || !f.__fn) throw new PyError('"' + name + '" bir fonksiyon değil, çağrılamaz.', e.line);
        if (args.length !== f.params.length) {
            throw new PyError(name + '() ' + f.params.length + ' değer bekliyor, ' + args.length + ' verildi.', e.line);
        }
        this.depth++;
        if (this.depth > 60) throw new PyError('Fonksiyon kendini çok fazla çağırdı (sonsuz özyineleme).', e.line);
        var locals = Object.create(null);
        f.params.forEach(function (p, idx) { locals[p] = args[idx]; });
        try {
            yield* this.execBlock(f.body, { locals: locals });
        } catch (sig) {
            if (sig instanceof ReturnSig) { this.depth--; return sig.v; }
            if (sig instanceof BreakSig || sig instanceof ContinueSig) { this.depth--; throw new PyError('"break/continue" döngü dışında kullanılamaz.', e.line); }
            this.depth--;
            throw sig;
        }
        this.depth--;
        return null;
    };

    var AAInterp = {
        PyError: PyError,
        tokenize: tokenize,
        parse: parse,
        countStatements: function (ast) { return countStatements(ast.body); },
        uses: function (ast, type) { return usesConstruct(ast.body, type); },
        Runner: Runner
    };
    if (typeof module !== 'undefined' && module.exports) module.exports = AAInterp;
    root.AAInterp = AAInterp;
})(typeof window !== 'undefined' ? window : globalThis);
