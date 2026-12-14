/* Algoritma Adaları - Türkçe blok kodlama (Blockly 10). Bloklar Python koduna çevrilir ve aynı yorumlayıcıyla
   çalışır; böylece blok ile Python arasında birebir köprü kurulur. Her satırın hangi bloktan geldiği tutulur
   (çalışırken o blok vurgulanır). */
(function (root) {
    'use strict';
    var B = root.Blockly;
    if (!B) return;

    // Sitenin genel stili "svg { display: block }" dediği için Blockly'nin display="none" ile gizlediği
    // kaydırma çubukları (açılır panel kapandıktan sonra) ekranda kalıyordu.
    if (typeof document !== 'undefined' && document.head) {
        var fix = document.createElement('style');
        fix.textContent = '.injectionDiv svg[display="none"], .blocklyFlyout[style*="display: none"] + .blocklyFlyoutScrollbar { display: none !important; }';
        document.head.appendChild(fix);
    }

    var COL = { move: '#2563eb', item: '#4f46e5', loop: '#f59e0b', logic: '#0891b2', fn: '#dc2626', vari: '#7c3aed' };
    var CONDS = [
        ['hedefte değil', 'not hedefte()'],
        ['önü boş', 'onu_bos()'],
        ['önü kapalı', 'not onu_bos()'],
        ['solu boş', 'solu_bos()'],
        ['sağı boş', 'sagi_bos()'],
        ['burada kristal var', 'kristal_var()'],
        ['hedefte', 'hedefte()']
    ];

    // Ekip Görevi koşulları (yalnızca ekip modundaki bloklarda; tek oyunculu açılır listeler değişmez).
    var TEAM_CONDS = [
        ['sinyal yanıyor', 'sinyal_var()'],
        ['sinyal sönük', 'not sinyal_var()'],
        ['önümdeki kapı açık', 'kapi_acik()'],
        ['ekipte anahtar var', 'anahtar_sayisi() > 0'],
        ['plakadayım', 'plakada()'],
        ['önümde arkadaşım var', 'arkadas_onde()'],
        ['önümde arkadaşım yok', 'not arkadas_onde()']
    ];
    var ALL_CONDS = CONDS.concat(TEAM_CONDS);
    COL.team = '#0d9488';

    B.defineBlocksWithJsonArray([
        { type: 'aa_bekle', message0: '⏳ %1 adım BEKLE (yerinde dur)', args0: [{ type: 'field_number', name: 'N', value: 1, min: 1, max: 20, precision: 1 }], previousStatement: null, nextStatement: null, colour: COL.team, tooltip: 'Robot hiçbir şey yapmadan verilen adım kadar yerinde durur. Arkadaşını beklemek, canavarın geçmesini beklemek için kullan.  Python: bekle(2)' },
        { type: 'aa_bekle_kadar', message0: '⏳ %1 olana kadar BEKLE', args0: [{ type: 'field_dropdown', name: 'COND', options: TEAM_CONDS.concat(CONDS.slice(1, 3)) }], previousStatement: null, nextStatement: null, colour: COL.team, tooltip: 'Koşul doğru olana kadar her adımda bekler.  Python: while not kapi_acik(): bekle()' },
        { type: 'aa_sinyal_ver', message0: '💡 SİNYAL VER (ekibe ışık yak)', previousStatement: null, nextStatement: null, colour: COL.team, tooltip: 'Ekibin ortak sinyal ışığını yakar.  Python: sinyal_ver()' },
        { type: 'aa_sinyali_indir', message0: '🌑 SİNYALİ İNDİR (ışığı söndür)', previousStatement: null, nextStatement: null, colour: COL.team, tooltip: 'Ekibin sinyal ışığını söndürür.  Python: sinyali_indir()' },
        { type: 'aa_surece_ekip', message0: '%1 sürece tekrarla %2 %3', args0: [{ type: 'field_dropdown', name: 'COND', options: ALL_CONDS }, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], previousStatement: null, nextStatement: null, colour: COL.loop, tooltip: 'Koşul doğru olduğu sürece tekrarlar (ekip koşulları dahil).' },
        { type: 'aa_eger_ekip', message0: 'eğer %1 ise %2 %3 değilse %4 %5', args0: [{ type: 'field_dropdown', name: 'COND', options: ALL_CONDS.slice(1).concat([ALL_CONDS[0]]) }, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }, { type: 'input_dummy' }, { type: 'input_statement', name: 'ELSE' }], previousStatement: null, nextStatement: null, colour: COL.logic, tooltip: 'Koşula göre ilk ya da ikinci kısmı çalıştırır (ekip koşulları dahil).' }
    ]);

    B.defineBlocksWithJsonArray([
        { type: 'aa_ileri', message0: '⬆ 1 kare İLERİ git', previousStatement: null, nextStatement: null, colour: COL.move, tooltip: 'Robot baktığı yönde 1 kare yürür. Önünde duvar, boşluk ya da kapalı kapı varsa çarpar/düşer ve görev başarısız olur; lavda yanar; başka robota denk gelirse ikiniz de yerinizde kalırsınız.  Python: ileri()' },
        { type: 'aa_sola', message0: '↺ SOLA dön (yerinde)', previousStatement: null, nextStatement: null, colour: COL.move, tooltip: 'Robot olduğu yerde sola döner.  Python: sola_don()' },
        { type: 'aa_saga', message0: '↻ SAĞA dön (yerinde)', previousStatement: null, nextStatement: null, colour: COL.move, tooltip: 'Robot olduğu yerde sağa döner.  Python: saga_don()' },
        { type: 'aa_geri', message0: '⮌ GERİ dön (arkanı dön)', previousStatement: null, nextStatement: null, colour: COL.move, tooltip: 'Robot olduğu yerde arkasını döner (180°).  Python: geri_don()' },
        { type: 'aa_topla', message0: '💎 TOPLA (bu karedeki kristal / anahtar / elmas)', previousStatement: null, nextStatement: null, colour: COL.item, tooltip: 'Üstünde durduğun karedeki kristali, anahtarı ya da elması alır; kare boşsa hata verir. Anahtar tüm ekibindir, her anahtar bir kilitli kapıyı açar ve harcanır.  Python: topla()' },
        { type: 'aa_tekrarla', message0: '%1 kez tekrarla %2 %3', args0: [{ type: 'field_number', name: 'N', value: 3, min: 1, max: 30, precision: 1 }, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], previousStatement: null, nextStatement: null, colour: COL.loop, tooltip: 'İçindeki blokları verilen sayı kadar tekrarlar.  Python: for i in range(3):' },
        { type: 'aa_tekrarla_var', message0: '%1 kez tekrarla %2 %3', args0: [{ type: 'field_input', name: 'VAR', text: 'adim' }, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], previousStatement: null, nextStatement: null, colour: COL.vari, tooltip: 'Değişkenin değeri kadar tekrarlar.  Python: for j in range(adim):' },
        { type: 'aa_surece', message0: '%1 sürece tekrarla %2 %3', args0: [{ type: 'field_dropdown', name: 'COND', options: CONDS }, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], previousStatement: null, nextStatement: null, colour: COL.loop, tooltip: 'Koşul doğru olduğu sürece tekrarlar.  Python: while not hedefte():' },
        { type: 'aa_eger', message0: 'eğer %1 ise %2 %3', args0: [{ type: 'field_dropdown', name: 'COND', options: CONDS.slice(1).concat([CONDS[0]]) }, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], previousStatement: null, nextStatement: null, colour: COL.logic, tooltip: 'Koşul doğruysa içindekileri çalıştırır.  Python: if onu_bos():' },
        { type: 'aa_eger_degilse', message0: 'eğer %1 ise %2 %3 değilse %4 %5', args0: [{ type: 'field_dropdown', name: 'COND', options: CONDS.slice(1).concat([CONDS[0]]) }, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }, { type: 'input_dummy' }, { type: 'input_statement', name: 'ELSE' }], previousStatement: null, nextStatement: null, colour: COL.logic, tooltip: 'Koşul doğruysa ilk kısmı, değilse ikinci kısmı çalıştırır.  Python: if … else:' },
        { type: 'aa_fonk', message0: 'fonksiyon %1 %2 %3', args0: [{ type: 'field_input', name: 'NAME', text: 'desen' }, { type: 'input_dummy' }, { type: 'input_statement', name: 'DO' }], colour: COL.fn, tooltip: 'Bir komut grubuna ad verir. Çalışması için "çağır" bloğunu kullan.  Python: def desen():' },
        { type: 'aa_cagir', message0: '▶ %1 çağır', args0: [{ type: 'field_input', name: 'NAME', text: 'desen' }], previousStatement: null, nextStatement: null, colour: COL.fn, tooltip: 'Tanımladığın fonksiyonu çalıştırır.  Python: desen()' },
        { type: 'aa_ata', message0: '%1 = %2', args0: [{ type: 'field_input', name: 'VAR', text: 'adim' }, { type: 'field_number', name: 'VAL', value: 1, precision: 1 }], previousStatement: null, nextStatement: null, colour: COL.vari, tooltip: 'Değişkene bir değer verir.  Python: adim = 1' },
        { type: 'aa_artir', message0: '%1 değerini %2 artır', args0: [{ type: 'field_input', name: 'VAR', text: 'adim' }, { type: 'field_number', name: 'VAL', value: 1, precision: 1 }], previousStatement: null, nextStatement: null, colour: COL.vari, tooltip: 'Değişkene sayı ekler (eksi sayı azaltır).  Python: adim += 1' }
    ]);

    var RESERVED = ['if', 'elif', 'else', 'while', 'for', 'in', 'def', 'return', 'break', 'continue', 'pass', 'and', 'or', 'not', 'True', 'False', 'None',
        'ileri', 'sola_don', 'saga_don', 'geri_don', 'topla', 'onu_bos', 'solu_bos', 'sagi_bos', 'kristal_var', 'hedefte', 'range', 'print', 'i', 'j', 'k',
        'bekle', 'sinyal_ver', 'sinyali_indir', 'sinyal_var', 'kapi_acik', 'anahtar_sayisi', 'plakada', 'arkadas_onde'];
    function ident(s, fallback) {
        var m = { 'ç': 'c', 'Ç': 'C', 'ğ': 'g', 'Ğ': 'G', 'ı': 'i', 'İ': 'I', 'ö': 'o', 'Ö': 'O', 'ş': 's', 'Ş': 'S', 'ü': 'u', 'Ü': 'U' };
        s = String(s || '').trim().replace(/[çÇğĞıİöÖşŞüÜ]/g, function (c) { return m[c]; }).replace(/[^A-Za-z0-9_]/g, '_');
        if (!s) s = fallback || 'x';
        if (!/^[A-Za-z_]/.test(s)) s = 'v_' + s;
        if (RESERVED.indexOf(s) >= 0) s += '_';
        return s;
    }

    // ---------------------------------------------------------------- Python üretici
    var gen = new B.Generator('AAPython');
    gen.INDENT = '    ';
    var LOOPVARS = ['i', 'j', 'k', 'm', 'n'];
    function loopDepth(block) {
        var d = 0, p = block.getSurroundParent();
        while (p) { if (p.type === 'aa_tekrarla' || p.type === 'aa_tekrarla_var') d++; p = p.getSurroundParent(); }
        return d;
    }
    function body(block, name) {
        var c = gen.statementToCode(block, name);
        return c && c.trim() ? c : gen.INDENT + 'pass\n';
    }
    function tag(block, line) { return line + '  #@' + block.id + '\n'; }
    gen.scrub_ = function (block, code, thisOnly) {
        var next = block.nextConnection && block.nextConnection.targetBlock();
        return code + (thisOnly || !next ? '' : gen.blockToCode(next));
    };
    var F = gen.forBlock;
    F.aa_ileri = function (b) { return tag(b, 'ileri()'); };
    F.aa_sola = function (b) { return tag(b, 'sola_don()'); };
    F.aa_saga = function (b) { return tag(b, 'saga_don()'); };
    F.aa_geri = function (b) { return tag(b, 'geri_don()'); };
    F.aa_topla = function (b) { return tag(b, 'topla()'); };
    F.aa_tekrarla = function (b) {
        var v = LOOPVARS[Math.min(loopDepth(b), LOOPVARS.length - 1)];
        return tag(b, 'for ' + v + ' in range(' + (Number(b.getFieldValue('N')) || 1) + '):') + body(b, 'DO');
    };
    F.aa_tekrarla_var = function (b) {
        var v = LOOPVARS[Math.min(loopDepth(b), LOOPVARS.length - 1)];
        return tag(b, 'for ' + v + ' in range(' + ident(b.getFieldValue('VAR'), 'adim') + '):') + body(b, 'DO');
    };
    F.aa_surece = function (b) { return tag(b, 'while ' + b.getFieldValue('COND') + ':') + body(b, 'DO'); };
    F.aa_eger = function (b) { return tag(b, 'if ' + b.getFieldValue('COND') + ':') + body(b, 'DO'); };
    F.aa_eger_degilse = function (b) { return tag(b, 'if ' + b.getFieldValue('COND') + ':') + body(b, 'DO') + 'else:\n' + body(b, 'ELSE'); };
    F.aa_fonk = function (b) { return tag(b, 'def ' + ident(b.getFieldValue('NAME'), 'desen') + '():') + body(b, 'DO') + '\n'; };
    F.aa_cagir = function (b) { return tag(b, ident(b.getFieldValue('NAME'), 'desen') + '()'); };
    F.aa_ata = function (b) { return tag(b, ident(b.getFieldValue('VAR'), 'adim') + ' = ' + (Number(b.getFieldValue('VAL')) || 0)); };
    F.aa_bekle = function (b) { var n = Math.max(1, Math.min(20, Number(b.getFieldValue('N')) || 1)); return tag(b, n === 1 ? 'bekle()' : 'bekle(' + n + ')'); };
    F.aa_bekle_kadar = function (b) { return tag(b, 'while not (' + b.getFieldValue('COND') + '):') + gen.INDENT + 'bekle()\n'; };
    F.aa_sinyal_ver = function (b) { return tag(b, 'sinyal_ver()'); };
    F.aa_sinyali_indir = function (b) { return tag(b, 'sinyali_indir()'); };
    F.aa_surece_ekip = F.aa_surece;
    F.aa_eger_ekip = F.aa_eger_degilse;
    F.aa_artir = function (b) {
        var v = Number(b.getFieldValue('VAL')) || 0;
        return tag(b, ident(b.getFieldValue('VAR'), 'adim') + (v < 0 ? ' -= ' + (-v) : ' += ' + v));
    };

    /** Çalışma alanını Python'a çevirir: { code, lineToBlock, blockCount } */
    /**
     * Ekip Görevi: program, en çok blok içeren yığındır (eşitse üstteki). Ona bağlı olmayan, kenarda kalan bloklar
     * pasif (soluk) sayılır ve çalıştırılmaz. Fonksiyon tanımları zaten ayrı durur, onlara dokunulmaz.
     */
    function markLoose(ws) {
        var main = null, best = 0;
        ws.getTopBlocks(true).forEach(function (b) {
            if (b.type === 'aa_fonk' || (b.isInsertionMarker && b.isInsertionMarker())) return;
            var n = b.getDescendants(false).length;
            if (n > best) { best = n; main = b; }
        });
        B.Events.disable();   // soluklaştırma "program değişti" sayılmasın
        try {
            ws.getAllBlocks(false).forEach(function (b) {
                var root = b.getRootBlock(), loose = root !== main && root.type !== 'aa_fonk';
                if (b.setDisabledReason) b.setDisabledReason(loose, 'aa_loose'); else b.setEnabled(!loose);
            });
        } finally { B.Events.enable(); }
    }
    function generate(ws) {
        if (ws.aaTeam) markLoose(ws);
        gen.init(ws);
        var tops = ws.getTopBlocks(true);
        var defs = tops.filter(function (b) { return b.type === 'aa_fonk'; });
        var rest = tops.filter(function (b) { return b.type !== 'aa_fonk'; });
        var raw = '';
        defs.concat(rest).forEach(function (b) { raw += gen.blockToCode(b); });
        raw = gen.finish(raw);
        var lines = raw.split('\n');
        var out = [], map = {};
        lines.forEach(function (ln) {
            var m = /^(.*?)\s*#@(\S+)\s*$/.exec(ln);
            if (m) { out.push(m[1]); map[out.length] = m[2]; } else out.push(ln);
        });
        while (out.length && out[out.length - 1].trim() === '') out.pop();
        return { code: out.join('\n'), lineToBlock: map };
    }

    // ---------------------------------------------------------------- araç kutusu (dünyaya göre)
    function toolbox(world, loops, team) {
        var cats = [];
        function blk(t, extra) { var o = { kind: 'block', type: t }; if (extra) o.fields = extra; return o; }
        if (team) {
            // Ekip Görevi: tüm kavramlar açık + ekip blokları.
            cats.push({ kind: 'category', name: 'Hareket', colour: COL.move, contents: [{ kind: 'label', text: 'Robotu yürüt, döndür, eşya al' }, blk('aa_ileri'), blk('aa_sola'), blk('aa_saga'), blk('aa_geri'), blk('aa_topla')] });
            cats.push({ kind: 'category', name: 'Ekip', colour: COL.team, contents: [{ kind: 'label', text: 'Arkadaşını bekle, ışıkla haber ver' }, blk('aa_bekle'), blk('aa_bekle_kadar'), blk('aa_sinyal_ver'), blk('aa_sinyali_indir')] });
            cats.push({ kind: 'category', name: 'Döngüler', colour: COL.loop, contents: [blk('aa_tekrarla'), blk('aa_surece_ekip')] });
            return { kind: 'categoryToolbox', contents: cats };
        }
        cats.push({ kind: 'category', name: 'Hareket', colour: COL.move, contents: [blk('aa_ileri'), blk('aa_sola'), blk('aa_saga'), blk('aa_topla')] });
        if (world >= 2 || loops) cats.push({ kind: 'category', name: 'Döngüler', colour: COL.loop, contents: [blk('aa_tekrarla')].concat(world >= 3 ? [blk('aa_surece')] : []) });
        if (world >= 3) cats.push({ kind: 'category', name: 'Koşullar', colour: COL.logic, contents: [blk('aa_eger'), blk('aa_eger_degilse')] });
        if (world >= 4) cats.push({ kind: 'category', name: 'Fonksiyonlar', colour: COL.fn, contents: [blk('aa_fonk'), blk('aa_cagir')] });
        if (world >= 5) cats.push({ kind: 'category', name: 'Değişkenler', colour: COL.vari, contents: [blk('aa_ata'), blk('aa_artir'), blk('aa_tekrarla_var')] });
        // Her zaman kategorili araç kutusu: Blockly kategorisiz kutudan kategorili kutuya geçemiyor
        // (1. dünyadan 2. dünyaya geçince döngü blokları hiç gelmiyordu).
        return { kind: 'categoryToolbox', contents: cats };
    }

    var THEME = B.Theme.defineTheme('aaTheme', {
        base: B.Themes.Classic,
        fontStyle: { family: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', weight: '700', size: 13 },
        componentStyles: { workspaceBackgroundColour: '#f8fafc', toolboxBackgroundColour: '#ffffff', toolboxForegroundColour: '#0f172a', flyoutBackgroundColour: '#eef2ff', flyoutOpacity: 0.96, scrollbarColour: '#cbd5e1', insertionMarkerColour: '#0ea5e9' }
    });

    // Çöp kutusu ve yakınlaştırma görselleri: Blockly'nin dış sunucudaki küçük PNG'si büyük ekranda pikselli;
    // aynı yerleşimli vektör dosyayla değiştirilir.
    // Hem /algoritma-adalari hem Ekip Görevi sayfasında doğru yol: bu betiğin klasörü.
    var ME = typeof document !== 'undefined' && document.currentScript;
    var ICONS = (ME ? ME.src.split('?')[0].replace(/[^/]*$/, '') : './') + 'media/sprites.svg';
    function sharpIcons(container) {
        var xlink = 'http://www.w3.org/1999/xlink';
        Array.prototype.forEach.call(container.querySelectorAll('image'), function (img) {
            var href = img.getAttributeNS(xlink, 'href') || img.getAttribute('href') || '';
            if (/sprites\.png$/.test(href)) img.setAttributeNS(xlink, 'xlink:href', ICONS);
        });
    }

    /** Kutunun boyutu pencere olayı olmadan da değişir (panel açılması, yerleşim); ölçülmezse kaydırma çubukları ortada kalır. */
    function watchSize(container, ws) {
        if (typeof ResizeObserver === 'undefined') return null;
        var ro = new ResizeObserver(function () { if (container.offsetWidth) B.svgResize(ws); });
        ro.observe(container);
        return ro;
    }

    var api = {
        create: function (container, world, onChange, loops, team) {
            var mobile = Math.min(window.innerWidth, window.innerHeight) < 600;
            var ws = B.inject(container, {
                toolbox: toolbox(world, loops, team), renderer: 'zelos', theme: THEME, trashcan: true, sounds: false,
                zoom: { controls: true, wheel: true, startScale: mobile ? 0.72 : 0.85, minScale: 0.4, maxScale: 1.6 },
                move: { scrollbars: true, drag: true, wheel: false },
                grid: { spacing: 24, length: 2, colour: '#e2e8f0', snap: true }
            });
            sharpIcons(container);
            ws.aaTeam = !!team;
            var ro = watchSize(container, ws);
            var self = {
                ws: ws,
                world: world,
                loops: !!loops,
                generate: function () { return generate(ws); },
                save: function () { return B.serialization.workspaces.save(ws); },
                load: function (state) {
                    ws.clear();
                    if (state) { try { B.serialization.workspaces.load(state, ws); } catch (e) { ws.clear(); } }
                },
                setWorld: function (w, loops) {
                    if (w === self.world && !!loops === self.loops) return;
                    self.world = w; self.loops = !!loops;
                    try { ws.updateToolbox(toolbox(w, loops)); } catch (e) { if (window.console) console.warn('Araç kutusu güncellenemedi', e); }
                },
                highlight: function (id) { try { ws.highlightBlock(id || null); } catch (e) { /* silinmiş blok */ } },
                resize: function () { B.svgResize(ws); },
                count: function () { return ws.getAllBlocks(false).length; },
                dispose: function () { if (ro) ro.disconnect(); ws.dispose(); }
            };
            ws.addChangeListener(function (e) { if (e.isUiEvent) return; if (onChange) onChange(self); });
            return self;
        },
        generate: generate,
        toolbox: toolbox
    };
    root.AABlocks = api;
})(typeof window !== 'undefined' ? window : globalThis);
