/* Algoritma Adaları - Ekip Görevi öğrenci ekranı.
   Sunucuyla HTTP yoklamasıyla konuşur (socket gerekmez). Herkes "Hazırım" deyince sunucu bir çalıştırma (run_seq) açar;
   her istemci aynı programları team-engine.js ile AYNI sonuca götürür, sonucu hash ile bildirir ve tekrar oynatır.
   window.TEAM_CFG = { roomId, csrf, urls: { state, program, result, message, back } } */
(function () {
    'use strict';
    var CFG = window.TEAM_CFG || {};
    var T = window.AATeam, LV = window.AATeamLevels, I = window.AAInterp;
    var root = document.getElementById('teamApp');
    if (!root || !T || !LV || !I) return;

    var COLORS = ['#2563eb', '#dc2626', '#16a34a', '#d97706'];
    var NAMES = ['1', '2', '3', '4'];
    var POLL_MS = 2000, POLL_HIDDEN_MS = 10000, AUTOSAVE_MS = 1500;

    var S = {
        state: null, serverOffset: 0, level: null, levelIndex: -1, lang: 'blocks', blocks: null,
        code: '', version: 0, ready: false, dirty: false, saving: false, saveTimer: null,
        lastSeq: 0, knownPrograms: {}, playing: null, hintsShown: 0, error: null, pollTimer: null, finishedShown: false
    };

    // ------------------------------------------------------------------ yardımcılar
    function el(tag, attrs) {
        var n = document.createElement(tag);
        if (attrs) Object.keys(attrs).forEach(function (k) {
            var v = attrs[k];
            if (v === null || v === undefined || v === false) return;
            if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v; else if (k === 'html') n.innerHTML = v;
            else if (k.slice(0, 2) === 'on' && typeof v === 'function') n.addEventListener(k.slice(2), v);
            else n.setAttribute(k, v === true ? '' : v);
        });
        for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c == null) continue; n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }
        return n;
    }
    function $(id) { return document.getElementById(id); }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function now() { return Date.now() + S.serverOffset; }
    function api(method, url, body) {
        return fetch(url, {
            method: method, credentials: 'same-origin',
            headers: Object.assign({ Accept: 'application/json' }, body ? { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': CFG.csrf } : {}),
            body: body ? JSON.stringify(body) : undefined
        }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.__status = r.status; return j; }); });
    }
    function toast(text, kind) {
        var t = $('tmToast'); if (!t) return;
        t.textContent = text; t.className = 'tm-toast show ' + (kind || '');
        clearTimeout(toast._t); toast._t = setTimeout(function () { t.className = 'tm-toast'; }, 3200);
    }
    function stars(n) { return '★'.repeat(n || 0) + '☆'.repeat(3 - (n || 0)); }
    function team() { return S.state && S.state.team; }
    function mySlot() { return team() ? team().my_slot : 0; }

    // kod ve oyun tek ekranda: ana alan pencere yüksekliğine sığar (sayfayı sürekli kaydırmak gerekmez)
    function fitMain() {
        var m = $('tmMain'); if (!m || m.hidden) return;
        if (window.innerWidth < 1100) { m.style.height = ''; return; }
        var top = m.getBoundingClientRect().top + (window.scrollY || 0) - (window.scrollY || 0);
        var avail = window.innerHeight - m.getBoundingClientRect().top - 78;
        m.style.height = Math.max(520, Math.round(avail)) + 'px';
    }
    window.addEventListener('resize', function () { fitMain(); });
    // ------------------------------------------------------------------ iskelet
    root.innerHTML = '';
    root.appendChild(el('div', { class: 'tm-top' },
        el('div', { class: 'tm-title' }, el('b', { id: 'tmTeam', text: 'Ekip Görevi' }), el('span', { id: 'tmLevel', class: 'tm-level' })),
        el('div', { id: 'tmMembers', class: 'tm-members', 'aria-label': 'Ekip arkadaşları' }),
        el('div', { class: 'tm-top-r' }, el('span', { id: 'tmStars', class: 'tm-stars', title: 'Bu bölümdeki en iyi yıldız' }), el('span', { id: 'tmTimer', class: 'tm-timer', 'aria-live': 'off' }))));
    root.appendChild(el('div', { id: 'tmReadyBar', class: 'tm-readybar', hidden: true }));
    root.appendChild(el('div', { id: 'tmNotice', class: 'tm-notice', hidden: true }));
    var main = el('div', { id: 'tmMain', class: 'tm-main', hidden: true });
    root.appendChild(main);

    // sol: editör
    var editorCol = el('section', { class: 'tm-col tm-editor', 'aria-label': 'Robotunun programı' },
        el('div', { class: 'tm-ed-head' },
            el('span', { id: 'tmMyRobot', class: 'tm-robot-badge' }),
            el('div', { class: 'tm-tabs', role: 'tablist' },
                el('button', { id: 'tmTabBlocks', class: 'tm-tab on', type: 'button', role: 'tab', onclick: function () { setLang('blocks'); } }, '🧩 Blok'),
                el('button', { id: 'tmTabPy', class: 'tm-tab', type: 'button', role: 'tab', onclick: function () { setLang('python'); } }, '🐍 Python'))),
        el('div', { id: 'tmBlockly', class: 'tm-blockly' }),
        el('textarea', { id: 'tmPy', class: 'tm-py', spellcheck: 'false', hidden: true, 'aria-label': 'Python programı', placeholder: 'ileri()\nbekle()\n…' }),
        el('div', { id: 'tmSyntax', class: 'tm-syntax', role: 'status' }),
        el('div', { class: 'tm-ed-actions' },
            el('button', { id: 'tmTry', class: 'tm-btn', type: 'button', onclick: tryAlone, title: 'Kendi programını, arkadaşlarının son bilinen programlarıyla dene (XP vermez)' }, '🧪 Yalnız dene'),
            el('button', { id: 'tmReady', class: 'tm-btn primary', type: 'button', onclick: toggleReady }, '✅ Hazırım')),
        el('p', { class: 'tm-save', id: 'tmSave' }));
    // orta: harita + oynatıcı
    var stageCol = el('section', { class: 'tm-col tm-stage', 'aria-label': 'Ortak harita' },
        el('p', { id: 'tmStory', class: 'tm-story' }),
        el('div', { id: 'tmRules', class: 'tm-rules', style: 'display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px' }),
        el('div', { class: 'tm-canvas-wrap', id: 'tmCanvasWrap' },
            el('canvas', { id: 'tmCanvas', width: 640, height: 400, role: 'img', 'aria-label': 'Ortak harita ve robotlar' }),
            el('div', { id: 'tm3d', class: 'tm-3d', hidden: true, role: 'img', 'aria-label': '3B ortak harita ve robotlar' }),
            el('div', { id: 'tm3dHint', class: 'tm-3d-hint', hidden: true, text: '🖱 Sürükle: döndür · Tekerlek: yakınlaştır · Çift tık: sıfırla' })),
        el('div', { id: 'tmPlayer', class: 'tm-player', hidden: true },
            el('button', { class: 'tm-ic', type: 'button', title: 'Başa sar', onclick: function () { seek(0); } }, '⏮'),
            el('button', { class: 'tm-ic', type: 'button', title: 'Bir adım geri', onclick: function () { seek(curTick() - 1); } }, '◀'),
            el('button', { id: 'tmPlay', class: 'tm-ic', type: 'button', title: 'Oynat / duraklat', onclick: togglePlay }, '⏯'),
            el('button', { class: 'tm-ic', type: 'button', title: 'Bir adım ileri', onclick: function () { seek(curTick() + 1); } }, '▶'),
            el('select', { id: 'tmSpeed', class: 'tm-speed', 'aria-label': 'Hız' },
                el('option', { value: '0.5' }, '0.5×'), el('option', { value: '1', selected: true }, '1×'), el('option', { value: '2' }, '2×'), el('option', { value: '4' }, '4×')),
            el('span', { id: 'tmTick', class: 'tm-tick' })),
        el('div', { id: 'tmTimeline', class: 'tm-timeline', hidden: true, role: 'slider', tabindex: '0', 'aria-label': 'Zaman çizelgesi' }),
        el('div', { id: 'tmEvents', class: 'tm-events', 'aria-live': 'polite' }),
        el('div', { id: 'tmResult', class: 'tm-result', hidden: true }));
    // ipucu ve rehber düğmeleri editör sütununda; ekip mesajları ekranın altındaki yüzen çubukta (oyun ve kod alanı geniş kalsın)
    (function () {
        var bar = root.querySelector('#tmReadyBar');
        bar.appendChild(el('div', { id: 'tmReadyInfo', class: 'tm-ready-info' }));
        bar.appendChild(el('div', { class: 'tm-ed-tools' },
            el('button', { id: 'tmHintBtn', class: 'tm-tool', type: 'button', onclick: showHint }, '💡 İpucu'),
            el('button', { class: 'tm-tool', type: 'button', onclick: openGuide }, '📘 Komut rehberi'),
            el('button', { class: 'tm-tool', type: 'button', onclick: function () { openGuide('sss'); } }, '❓ Ne olur?')));
    })();
    (function () { var acts = editorCol.querySelector('.tm-ed-actions'), topR = root.querySelector('.tm-top-r'); acts.classList.add('tm-top-actions'); topR.insertBefore(acts, topR.firstChild); })();
    editorCol.appendChild(el('div', { id: 'tmHints', class: 'tm-hints' }));
    editorCol.appendChild(el('details', { id: 'tmTeamCode', class: 'tm-teamcode', hidden: true }, el('summary', { text: 'Ekibin son çalıştırmadaki programları' }), el('div', { id: 'tmTeamCodeBody' })));
    stageCol.querySelector('#tmRules').after(el('div', { id: 'tmLegend', class: 'tm-legend' }));
    stageCol.querySelector('#tmCanvasWrap').appendChild(el('button', { id: 'tm3dFollow', class: 'tm-3d-btn', type: 'button', hidden: true, onclick: toggleFollow, title: 'Kamera robotunu takip etsin / tüm haritayı göstersin' }, '🎥 Takip: kapalı'));
    stageCol.insertBefore(el('button', { id: 'tmTheaterClose', class: 'tm-theater-close', type: 'button', hidden: true, onclick: function () { closePlayback(); } }, '✕ Küçült'), stageCol.firstChild);
    main.appendChild(editorCol); main.appendChild(stageCol);
    root.appendChild(el('div', { id: 'tmDock', class: 'tm-dock', hidden: true, 'aria-label': 'Ekibine haber ver' },
        el('span', { class: 'tm-dock-t', text: '💬 Ekibine haber ver (1 hak)' }),
        el('div', { id: 'tmQuick', class: 'tm-quick' }),
        el('button', { id: 'tmFeedBtn', class: 'tm-dock-hist', type: 'button', title: 'Son mesajlar', onclick: toggleFeed }, '📜'),
        el('div', { id: 'tmFeed', class: 'tm-feed tm-feed-pop', hidden: true, 'aria-live': 'polite' })));
    root.appendChild(el('div', { id: 'tmToast', class: 'tm-toast', role: 'status' }));
    // mobil: hazır mesajlar sol alttaki ⋮ menüsünde + "telefonu yan çevir" uyarısı
    (function () {
        var dock = root.querySelector('#tmDock');
        function show(on) {
            dock.classList.toggle('open', on);
            more.setAttribute('aria-expanded', on ? 'true' : 'false');
            if (!on) dock.querySelector('#tmFeed').hidden = true;
        }
        var more = el('button', { class: 'tm-dock-more', type: 'button', title: 'Hazır mesajlar', 'aria-label': 'Hazır mesajlar', 'aria-expanded': 'false', onclick: function () { show(!dock.classList.contains('open')); } }, '⋮');
        dock.appendChild(more);
        dock.querySelector('#tmQuick').addEventListener('click', function (e) { if (e.target.closest('.tm-qbtn')) show(false); });
        document.addEventListener('click', function (e) { if (!dock.contains(e.target)) show(false); });
        var turn = el('div', { class: 'tm-turn', role: 'status' },
            el('i', { 'aria-hidden': 'true', text: '📱' }),
            el('span', { text: 'Daha rahat oynamak için ekranı yana çevir' }),
            el('button', { type: 'button', onclick: function () { turn.hidden = true; } }, 'Tamam'));
        root.appendChild(turn);
    })();
    // mobil: yüzen düğme ile tam ekran editör + yan çevir uyarısı
    (function () {
        var mq = window.matchMedia('(max-width: 900px), (max-height: 520px) and (pointer: coarse)');
        var rot = el('div', { id: 'tmRotate', class: 'tm-rotate', hidden: true }, el('span', { text: '📱↻ Daha rahat oynamak için telefonu yan çevir' }),
            el('button', { type: 'button', onclick: function () { rot.hidden = true; } }, 'Tamam'));
        function sync() {
            document.body.classList.toggle('tm-portrait', window.innerHeight > window.innerWidth);
            if (S.blocks) setTimeout(function () { try { S.blocks.resize(); } catch (e) { /* */ } }, 60);
        }
        function open(on) {
            editorCol.classList.toggle('tm-ed-full', on);
            document.body.classList.toggle('tm-ed-open', on);
            if (on) { rot.hidden = false; setLang(S.lang, true); }
            sync();
        }
        root.appendChild(el('button', { id: 'tmEdFab', class: 'tm-ed-fab', type: 'button', 'aria-label': 'Kod editörünü aç', onclick: function () { open(true); } }, '✏️', el('small', { text: 'Kod' })));
        root.appendChild(rot);
        var closeB = el('button', { class: 'tm-ed-close', type: 'button', onclick: function () { open(false); } }, '✕ Kapat');
        editorCol.querySelector('.tm-ed-head').appendChild(closeB);
        window.addEventListener('resize', sync); window.addEventListener('orientationchange', sync);
        mq.addEventListener && mq.addEventListener('change', function () { if (!mq.matches) open(false); });
        sync();
    })();
    root.appendChild(el('div', { id: 'tmCenter', class: 'tm-center' }, el('div', { id: 'tmBubbles', class: 'tm-bubbles', 'aria-live': 'polite' })));
    root.appendChild(el('div', { id: 'tmTeacherHint', class: 'tm-teacher-hint', hidden: true, role: 'alert' }));

    $('tmPy').addEventListener('input', function () { onCodeChange(); });
    $('tmSpeed').addEventListener('change', function () { if (S.playing) S.playing.speed = Number($('tmSpeed').value) || 1; });
    $('tmTimeline').addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') { seek(curTick() - 1); e.preventDefault(); }
        else if (e.key === 'ArrowRight') { seek(curTick() + 1); e.preventDefault(); }
        else if (e.key === ' ') { togglePlay(); e.preventDefault(); }
    });
    window.addEventListener('resize', function () { draw(); if (S.blocks) S.blocks.resize(); });

    // ------------------------------------------------------------------ editör
    function ensureBlocks() {
        if (S.blocks || !window.AABlocks) return;
        S.blocks = window.AABlocks.create($('tmBlockly'), 5, function () { if (S.lang === 'blocks') onCodeChange(); }, true, true);
    }
    function currentCode() {
        if (S.lang === 'blocks' && S.blocks) return S.blocks.generate().code;
        return $('tmPy').value;
    }
    function setLang(lang, silent, skipAsk) {
        if (lang === S.lang && !silent) return;
        if (!window.AABlocks) lang = 'python';
        if (!silent && !skipAsk && lang === 'blocks' && S.lang === 'python' && $('tmPy').value.trim()) {
            tmConfirm('Bloklara dönülsün mü?', 'Python\'da yazdığın kod bloklara aktarılamaz. Bloklara dönersen blok programın görünür.', 'Bloklara dön').then(function (ok) { if (ok) setLang('blocks', false, true); });
            return;
        }
        if (!silent && lang === 'python' && S.blocks) $('tmPy').value = S.blocks.generate().code;
        S.lang = lang;
        if (!silent) { try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* gizli pencere */ } }
        $('tmTabBlocks').classList.toggle('on', lang === 'blocks');
        $('tmTabPy').classList.toggle('on', lang === 'python');
        $('tmBlockly').hidden = lang !== 'blocks';
        $('tmPy').hidden = lang !== 'python';
        if (lang === 'blocks') { ensureBlocks(); setTimeout(function () { if (S.blocks) S.blocks.resize(); }, 30); }
        if (!silent) onCodeChange();
    }
    function checkSyntax(code) {
        try { I.parse(code); $('tmSyntax').textContent = ''; return true; }
        catch (e) { $('tmSyntax').textContent = '⚠ ' + (e.line ? e.line + '. satır: ' : '') + (e.message || e); return false; }
    }
    function onCodeChange() {
        var code = currentCode();
        if (code === S.code) return;
        S.code = code; S.dirty = true;
        checkSyntax(code);
        updateLimit();
        if (S.ready) { S.ready = false; renderReady(); }
        clearTimeout(S.saveTimer);
        S.saveTimer = setTimeout(function () { save(false); }, AUTOSAVE_MS);
        $('tmSave').textContent = 'Kaydedilmedi…';
    }
    function save(ready) {
        if (!team() || S.levelIndex < 0 || S.saving) return Promise.resolve(null);
        clearTimeout(S.saveTimer);
        S.saving = true;
        var body = { level_index: S.levelIndex, lang: S.lang, code: currentCode(), ready: !!ready };
        if (S.lang === 'blocks' && S.blocks) { try { body.blocks_xml = JSON.stringify(S.blocks.save()); } catch (e) { /* boş */ } }
        return api('POST', CFG.urls.program, body).then(function (r) {
            S.saving = false;
            if (!r.ok) { toast(r.error || 'Kaydedilemedi.', 'bad'); if (ready) { S.ready = false; renderReady(); } return r; }
            S.dirty = false; S.version = r.version || S.version;
            $('tmSave').textContent = ready ? 'Hazır olduğunu ekibine bildirdin.' : 'Kaydedildi ✓';
            if (r.run_seq) poll();
            return r;
        }).catch(function () { S.saving = false; toast('Bağlantı sorunu, tekrar denenecek.', 'bad'); });
    }
    function gameOver() { return !!(S.state && (S.state.status === 'finished' || (S.state.team && S.state.team.finished))); }
    function toggleReady() {
        if (!team() || gameOver()) return;
        if (S.ready) { S.ready = false; renderReady(); save(false); return; }
        if (!checkSyntax(currentCode())) { toast('Önce programdaki hatayı düzelt.', 'bad'); return; }
        S.ready = true; renderReady(); save(true);
        ding('ready');
        centerPop({ id: 'me-ready', icon: '✅', title: 'Hazır oldun!', sub: 'Ekibine bildirildi; arkadaşlarının ekranında görünüyor.', color: COLORS[mySlot()], ms: 2600, tone: 'ready' });
    }
    function renderReady() {
        var b = $('tmReady');
        b.textContent = S.ready ? '✓ Hazırsın (geri al)' : '✅ Hazırım';
        b.classList.toggle('waiting', S.ready);
        renderMsgRight();
    }
    // Bölüm kuralları: sadece-kod, komut sınırı, elmas bonusu, kademe
    var TIER_LABEL = { kolay: 'Kolay', orta: 'Orta', zor: 'Zor', uzman: 'Uzman' };
    var TIER_COLOR = { kolay: '#16a34a', orta: '#2563eb', zor: '#d97706', uzman: '#dc2626' };
    function chip(text, col, title) {
        return el('span', { title: title || '', style: 'background:' + col + ';color:#fff;border-radius:999px;padding:2px 10px;font-size:12px;font-weight:700' }, text);
    }
    function lineCount(code) { return T.countLines(code); }
    function updateLimit() {
        var lv = S.level, b = $('tmLimit');
        if (!b) return;
        if (!lv || !lv.maxLines) { b.hidden = true; return; }
        var n = lineCount(currentCode()), over = n > lv.maxLines;
        b.hidden = false; b.textContent = 'Komut: ' + n + ' / ' + lv.maxLines;
        b.style.background = over ? '#dc2626' : '#0f766e';
        b.title = over ? 'Komut sınırı aşıldı: program çalışmaz. Tekrarları döngüyle kısalt.' : 'Bu bölümde en çok ' + lv.maxLines + ' satır komut yazabilirsin.';
    }
    function applyRules() {
        var lv = S.level, box = $('tmRules');
        if (!box) return;
        box.innerHTML = '';
        if (!lv) return;
        if (lv.tier) box.appendChild(chip((TIER_LABEL[lv.tier] || lv.tier) + (lv.world ? ' · ' + lv.world + '. dünya' : ''), TIER_COLOR[lv.tier] || '#475569', 'Bölümün zorluk seviyesi'));
        if (lv.codeOnly) box.appendChild(chip('⌨ Sadece kod', '#7c3aed', 'Bu bölümde blok kullanılamaz; Python kodu yazmalısın.'));
        if (lv.maxLines) { var lim = chip('', '#0f766e'); lim.id = 'tmLimit'; box.appendChild(lim); }
        var f = lv.features || [];
        if (f.indexOf('portal') >= 0) box.appendChild(chip('🌀 Portal', '#8b5cf6', 'Işınlanma kapısına giren aynı renkli ikizinden çıkar.'));
        if (f.indexOf('canavar') >= 0) box.appendChild(chip('👾 Canavar', '#b91c1c', 'Canavarlar yolu keser; yakalanırsan bölüm başarısız olur.'));
        if (f.indexOf('elmas') >= 0) box.appendChild(chip('💠 Elmas bonusu', '#0891b2', 'Elmaslar zorunlu değil ama 3 yıldız için hepsi toplanmalı.'));
        $('tmTabBlocks').hidden = !!lv.codeOnly; $('tmTabBlocks').style.display = lv.codeOnly ? 'none' : '';
        if (lv.codeOnly && S.lang === 'blocks') setLang('python', true);
        updateLimit();
    }
    var LANG_KEY = 'aa_team_lang';
    function preferredLang() { try { return localStorage.getItem(LANG_KEY) || 'blocks'; } catch (e) { return 'blocks'; } }
    function loadMyProgram(p) {
        S.ready = !!(p && p.ready);
        // Kayıtlı program yoksa öğrencinin son seçtiği dil (Blok/Python) korunur.
        var lang = p ? p.lang : preferredLang();
        if (S.level && S.level.codeOnly) lang = 'python';
        if (lang === 'blocks' && window.AABlocks) {
            setLang('blocks', true); ensureBlocks();
            var st = null; try { st = p && p.blocks_xml ? JSON.parse(p.blocks_xml) : null; } catch (e) { st = null; }
            S.blocks.load(st);
            if (!st && p && p.code) { setLang('python', true); $('tmPy').value = p.code; }
        } else {
            setLang('python', true); $('tmPy').value = p ? p.code : '';
            if (S.blocks) S.blocks.load(null);
        }
        S.code = currentCode(); S.dirty = false;
        checkSyntax(S.code); renderReady();
        $('tmSave').textContent = p ? 'Kayıtlı program yüklendi.' : '';
    }

    // ------------------------------------------------------------------ çizim
    var canvas = $('tmCanvas'), ctx = canvas.getContext('2d');
    var view = { level: null, map: null, frame: null, events: [], anim: 0 };
    // 3B sahne (three.js). WebGL yoksa ya da yüklenemezse eski 2B çizim kullanılır.
    var R3 = null, R3key = '';
    if (window.AATeam3D && window.AATeam3D.supported()) {
        window.AATeam3D.create($('tm3d')).then(function (r) {
            R3 = r;
            $('tm3d').hidden = false; $('tm3dHint').hidden = false; canvas.style.display = 'none'; $('tmCanvasWrap').classList.add('has3d');
            R3.resize(); updateFollowBtn(); draw();
        }).catch(function () { /* 2B çizime devam */ });
    }
    function draw3d() {
        if (!view.map || !view.frame) return;
        var key = (view.level && view.level.id) + ':' + view.map.w + 'x' + view.map.h + ':' + view.map.tiles.map(function (r) { return r.join(''); }).join('/');
        if (key !== R3key) { R3.setMap(view.map); R3key = key; }
        R3.setMy(mySlot());
        R3.setFrame(view.frame, view.anim || 0);
        view.anim = 0;
    }
    function setView(level, frame) {
        view.level = level;
        view.map = level ? T.parseTeamMap(level.grid || level.grids[0], level.robots) : null;
        view.frame = frame || (level ? new T.TeamWorld(Object.assign({}, level, { grid: level.grid || level.grids[0] }), level.robots).snapshot(0) : null);
        draw();
    }
    function draw() {
        if (R3) { draw3d(); return; }
        if (!view.map || !view.frame) return;
        var m = view.map, f = view.frame;
        var wrap = canvas.parentNode, W = Math.max(240, wrap.clientWidth || 600);
        var cell = Math.max(18, Math.min(64, Math.floor(W / m.w)));
        var dpr = window.devicePixelRatio || 1;
        canvas.style.width = (cell * m.w) + 'px'; canvas.style.height = (cell * m.h) + 'px';
        canvas.width = cell * m.w * dpr; canvas.height = cell * m.h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cell * m.w, cell * m.h);
        var opened = {}; (f.opened || []).forEach(function (k) { opened[k] = true; });
        var items = {}; (f.items || []).forEach(function (s) { var p = s.split(','); items[p[0] + ',' + p[1]] = p[2]; });
        for (var y = 0; y < m.h; y++) for (var x = 0; x < m.w; x++) {
            var t = m.tiles[y][x], px = x * cell, py = y * cell, k = x + ',' + y;
            if (t === ' ') continue;
            ctx.fillStyle = t === '#' ? '#64748b' : (t === 'L' ? '#ef4444' : '#e2e8f0');
            ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
            if (t === 'L') { ctx.fillStyle = '#fca5a5'; ctx.fillRect(px + cell * 0.2, py + cell * 0.55, cell * 0.25, cell * 0.12); ctx.fillRect(px + cell * 0.55, py + cell * 0.3, cell * 0.25, cell * 0.12); }
            if (t === 'P' || t === 'Q') { ctx.fillStyle = t === 'P' ? '#a855f7' : '#0ea5e9'; ctx.fillRect(px + cell * 0.18, py + cell * 0.18, cell * 0.64, cell * 0.64); label(t === 'P' ? 'P' : 'Q', px, py, cell, '#fff'); }
            if (t === 'p' || t === 'q') {
                var open = f.gates && f.gates[t];
                ctx.fillStyle = t === 'p' ? '#a855f7' : '#0ea5e9';
                if (open) { ctx.globalAlpha = 0.25; ctx.fillRect(px + 2, py + 2, cell - 4, cell - 4); ctx.globalAlpha = 1; }
                else { for (var b = 0; b < 3; b++) ctx.fillRect(px + cell * (0.18 + b * 0.25), py + 3, cell * 0.12, cell - 6); }
            }
            if (t === 'D' && !opened[k]) { ctx.fillStyle = '#92400e'; ctx.fillRect(px + 3, py + 3, cell - 6, cell - 6); label('🔒', px, py, cell); }
            if (items[k] === 'c') label('💎', px, py, cell);
            if (items[k] === 'k') label('🔑', px, py, cell);
            if (items[k] === 'e') label('💠', px, py, cell);
        }
        var PCOL = ['#8b5cf6', '#06b6d4', '#f97316', '#64748b', '#84cc16', '#eab308'];
        (m.tpList || []).forEach(function (p) { portal(p.x, p.y, PCOL[p.pair % PCOL.length], '🌀'); });
        m.shared.forEach(function (g) { portal(g.x, g.y, '#14b8a6', 'G'); });
        m.goals.forEach(function (g, s) { if (g) portal(g.x, g.y, COLORS[s], NAMES[s]); });
        (f.robots || []).forEach(function (r) { if (!r.arrived) robot(r); });
        (f.monsters || []).forEach(function (q) { label('👾', q.x * cell, q.y * cell, cell); });
        if (f.signal) { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(cell * m.w - 14, 14, 9, 0, Math.PI * 2); ctx.fill(); }
        function label(s, px, py, c, col) { ctx.fillStyle = col || '#0f172a'; ctx.font = Math.floor(c * 0.5) + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, px + c / 2, py + c / 2 + 1); }
        function portal(x, y, col, txt) {
            var px = x * cell, py = y * cell;
            ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, cell * 0.08);
            ctx.beginPath(); ctx.arc(px + cell / 2, py + cell / 2, cell * 0.36, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = col; ctx.font = 'bold ' + Math.floor(cell * 0.3) + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, px + cell / 2, py + cell / 2 + 1);
        }
        function robot(r) {
            var cx = r.x * cell + cell / 2, cy = r.y * cell + cell / 2, rad = cell * 0.34;
            ctx.fillStyle = r.dead ? '#7f1d1d' : COLORS[r.slot];
            ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fill();
            if (r.slot === mySlot()) { ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3; ctx.stroke(); }
            var DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
            ctx.fillStyle = '#fff';
            ctx.beginPath(); ctx.arc(cx + DX[r.dir] * rad * 0.62, cy + DY[r.dir] * rad * 0.62, rad * 0.22, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.floor(cell * 0.32) + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(NAMES[r.slot], cx - DX[r.dir] * rad * 0.15, cy - DY[r.dir] * rad * 0.15 + 1);
        }
    }

    // ------------------------------------------------------------------ oynatıcı
    function describe(e) {
        var who = (e.robot + 1) + '. robot';
        switch (e.outcome) {
            case 'move': return null;
            case 'turn': return null;
            case 'wait': return null;
            case 'collect': return who + (e.item === 'k' ? ' anahtarı aldı 🔑' : (e.item === 'e' ? ' elması aldı 💠' : ' kristali aldı 💎'));
            case 'teleport': return '🌀 ' + who + ' ışınlandı';
            case 'caught': return '👾 ' + (e.message || (who + ' canavara yakalandı'));
            case 'arrive': return who + ' portala girdi 🎉';
            case 'collision': return '💥 ' + who + ' çarpıştı';
            case 'blocked': return e.warn ? '⚠ ' + e.warn : null;
            case 'signal_on': return '💡 ' + who + ' sinyal verdi';
            case 'signal_off': return '🌑 ' + who + ' sinyali indirdi';
            case 'print': return '🖨 ' + who + ': ' + e.message;
            default: return e.message ? '❌ ' + e.message : null;
        }
    }
    function startPlayback(result, level, onDone) {
        stopPlayback();
        var v = result.variants ? result.variants[result.variants.length - 1] : result;
        var lv = Object.assign({}, level, { grid: (level.grids && level.grids.length) ? level.grids[v.variant || 0] : level.grid });
        view.level = lv; view.map = T.parseTeamMap(lv.grid, lv.robots);
        if (R3) { S.follow = true; R3.setFollow(true); updateFollowBtn(); }
        S.playing = { frames: v.frames, events: v.events, tick: 0, speed: Number($('tmSpeed').value) || 1, timer: null, onDone: onDone, done: false, result: result };
        $('tmPlayer').hidden = false; $('tmTimeline').hidden = false; $('tmResult').hidden = true;
        buildTimeline(v);
        seek(0); play();
    }
    function buildTimeline(v) {
        var tl = $('tmTimeline'); tl.innerHTML = '';
        var n = Math.max(1, v.frames.length - 1);
        tl.appendChild(el('div', { id: 'tmTlFill', class: 'tm-tl-fill' }));
        v.events.forEach(function (e) {
            var cls = e.outcome === 'collision' ? 'bad' : (e.warn ? 'warn' : (e.outcome === 'arrive' ? 'good' : (/(bump|fall|lava|error|nothing|caught)/.test(e.outcome) ? 'bad' : null)));
            if (!cls) return;
            tl.appendChild(el('button', { class: 'tm-tl-mark ' + cls, type: 'button', style: 'left:' + (e.tick / n * 100) + '%', title: e.tick + '. adım: ' + (describe(e) || e.outcome), onclick: function (ev) { ev.stopPropagation(); pause(); seek(e.tick); } }));
        });
        tl.onclick = function (ev) { var r = tl.getBoundingClientRect(); pause(); seek(Math.round((ev.clientX - r.left) / r.width * n)); };
    }
    function curTick() { return S.playing ? S.playing.tick : 0; }
    function seek(t) {
        var P = S.playing; if (!P) return;
        t = Math.max(0, Math.min(P.frames.length - 1, t));
        var prevT = P.tick, animated = !!R3 && t === prevT + 1;
        P.tick = t;
        view.frame = P.frames[t];
        view.anim = animated ? Math.round(450 / (P.speed || 1) * 0.92) : 0;
        draw();
        if (animated) R3.playEvents(P.events.filter(function (e) { return e.tick === t; }));
        $('tmTick').textContent = t + ' / ' + (P.frames.length - 1) + '. adım';
        var fill = $('tmTlFill'); if (fill) fill.style.width = (t / Math.max(1, P.frames.length - 1) * 100) + '%';
        var lines = P.events.filter(function (e) { return e.tick === t; }).map(describe).filter(Boolean);
        $('tmEvents').textContent = lines.join(' · ');
        if (t >= P.frames.length - 1 && !P.done) {
            P.done = true; pause();
            // başarıda son adım (portala girişler) görünsün: kutlama kartı ~3 sn sonra gelir
            var holdMs = P.result && P.result.success ? 3200 : 0;
            setTimeout(function () { if (S.playing === P && P.onDone) P.onDone(P.result); }, holdMs);
        }
    }
    function play() {
        var P = S.playing; if (!P) return;
        if (P.tick >= P.frames.length - 1) seek(0);
        pause();
        P.timer = setInterval(function () { seek(P.tick + 1); }, Math.round(450 / (P.speed || 1)));
        $('tmPlay').textContent = '⏸';
    }
    function pause() { var P = S.playing; if (P && P.timer) { clearInterval(P.timer); P.timer = null; } $('tmPlay').textContent = '⏯'; }
    function togglePlay() { var P = S.playing; if (!P) return; if (P.timer) pause(); else play(); }
    function stopPlayback() { pause(); S.playing = null; }

    // ------------------------------------------------------------------ çalıştırma
    function programsFor(run) {
        return (run.programs || []).map(function (p) { return { lang: p.lang, code: p.code || '' }; });
    }
    function handleRun(run) {
        var level = LV.byId(run.level_id);
        if (!level || !run.programs) return;
        S.lastSeq = run.seq;
        closePop('waitme'); closePop('waitfriends'); closePop('me-ready');
        ding('all');
        var res = T.simulateLevel(level, programsFor(run), { passiveSlots: run.passive || [] });
        if (res.hash !== run.hash) {
            toast('Programlar sunucudakiyle eşleşmedi; sayfayı yenile.', 'bad');
            return;
        }
        if (!run.resolved) {
            api('POST', CFG.urls.result, { run_seq: run.seq, hash: res.hash, success: res.success, ticks: res.ticks, collisions: res.collisions, stars: res.stars || 0 })
                .then(function () { setTimeout(poll, 600); });
        }
        S.knownPrograms[run.level_index] = run.programs;
        showTeamCode(run);
        enterTheater();
        startPlayback(res, level, function (r) { showResult(r, true); });
    }
    function showResult(r, fromRun) {
        var box = $('tmResult'); box.innerHTML = '';
        var delayed = !r.success && !!fromRun;
        box.hidden = delayed; clearTimeout(S.failShow);
        box.className = 'tm-result fancy ' + (r.success ? 'good' : 'bad') + (delayed ? ' fail-bottom' : '');
        var tmx = team(), total = tmx ? tmx.plan.length : 0, isLast = !!fromRun && S.levelIndex + 1 >= total;
        if (r.success && r.mineOnly) {
            box.appendChild(el('div', { class: 'tm-rs-fail', text: '✅' }));
            box.appendChild(el('h3', { class: 'tm-rs-title', text: 'Senin robotun hedefe ulaştı' }));
            box.appendChild(el('p', { class: 'tm-rs-reason', text: 'Senin kodun bu denemede çalıştı. Bölümün geçmesi için arkadaşlarının robotları da hedefe ulaşmalı.' }));
            box.appendChild(el('p', { class: 'tm-rs-note', text: (r.crystalsLeft > 0 ? 'Haritada hâlâ kristal var: kendi yolundakileri topladığından emin ol. ' : '') + 'Hazır olunca "Hazırım" düğmesine bas; herkes hazır olunca ekip birlikte çalışır.' }));
        } else if (r.success) {
            var st = r.stars || 0;
            var head = !fromRun ? 'Deneme başarılı' : (st === 3 ? 'Mükemmel ekip!' : (st === 2 ? 'Harika iş!' : 'Başardınız!'));
            if (fromRun && st >= 2) {
                var cf = el('div', { class: 'tm-rs-confetti', 'aria-hidden': 'true' }), cc = ['#facc15', '#818cf8', '#38bdf8', '#4ade80', '#fb923c', '#a78bfa'];
                for (var i = 0; i < 26; i++) cf.appendChild(el('i', { style: 'left:' + ((i * 41) % 100) + '%;background:' + cc[i % cc.length] + ';animation-delay:' + ((i % 9) * 0.25).toFixed(2) + 's;animation-duration:' + (2.6 + (i % 4) * 0.5).toFixed(1) + 's' }));
                box.appendChild(cf);
            }
            var starRow = el('div', { class: 'tm-rs-stars', 'aria-label': st + ' yıldız' });
            for (var s2 = 0; s2 < 3; s2++) starRow.appendChild(el('span', { class: 'star' + (s2 < st ? ' on' : ''), style: 'animation-delay:' + (0.25 + s2 * 0.35) + 's', text: '★' }));
            box.appendChild(starRow);
            box.appendChild(el('h3', { class: 'tm-rs-title', text: head + (fromRun ? ' 🎉' : '') }));
            var badges = el('div', { class: 'tm-rs-badges' },
                el('span', { class: 'b', text: '⏱ ' + r.ticks + ' adım' }),
                el('span', { class: 'b' + (r.collisions ? ' warn' : ' ok'), text: r.collisions ? '💥 ' + r.collisions + ' çarpışma' : '✔ çarpışmasız' }));
            if (r.bonusTotal > 0) badges.appendChild(el('span', { class: 'b' + (r.bonusLeft > 0 ? ' warn' : ' ok'), text: '💠 ' + (r.bonusTotal - r.bonusLeft) + '/' + r.bonusTotal + ' elmas' }));
            box.appendChild(badges);
            box.appendChild(el('p', { class: 'tm-rs-note', text: st < 3
                ? '3 yıldız için ' + (r.bonusLeft > 0 ? 'tüm elmasları topla, ' : '') + 'çarpışmadan ve en çok ' + (S.level && S.level.parTicks) + ' adımda bitirin.'
                : 'Kusursuz ekip çalışması! Daha iyisi olamazdı.' }));
            if (fromRun) { ding(st === 3 ? 'all' : 'ready'); }
        } else {
            box.appendChild(el('div', { class: 'tm-rs-fail', text: '💥' }));
            box.appendChild(el('h3', { class: 'tm-rs-title', text: fromRun ? 'Bu sefer olmadı' : (r.mineOnly && !r.mineFailed ? 'Tek başına tamamlanamadı' : 'Deneme başarısız') }));
            if (r.mineOnly && !r.mineFailed) box.appendChild(el('p', { class: 'tm-rs-note', text: 'Bu bölümde kapı, plaka ya da anahtar için arkadaşının robotu gerekebilir; kodun yanlış olmayabilir.' }));
            box.appendChild(el('p', { class: 'tm-rs-reason', text: r.reason || 'Görev tamamlanamadı.' }));
            var marked = document.querySelectorAll('#tmTimeline .tm-tl-mark.bad, #tmTimeline .tm-tl-mark.warn').length > 0;
            box.appendChild(el('p', { class: 'tm-rs-note', text: (marked ? 'Zaman çizelgesindeki kırmızı/turuncu işaretlere tıklayıp ne olduğunu incele. ' : 'Robotların yolunu adım adım oynatıp incele. ') + 'Programını düzelt ve yeniden “Hazırım” de.' }));
        }
        var acts = el('div', { class: 'tm-rs-actions' });
        if (r.success && fromRun) {
            acts.appendChild(el('button', { class: 'tm-next', type: 'button', onclick: closePlayback },
                el('span', { class: 'lbl', text: isLast ? '🏆 Görevi tamamla' : 'Sonraki bölüme geç' }),
                isLast ? null : el('span', { class: 'sub', text: (S.levelIndex + 2) + '. bölüm seni bekliyor' }),
                isLast ? null : el('span', { class: 'arrow', text: '▶' })));
        } else {
            acts.appendChild(el('button', { class: 'tm-next ghost', type: 'button', onclick: closePlayback },
                el('span', { class: 'lbl', text: fromRun ? '🛠 Programa dön' : 'Kapat' })));
        }
        if (delayed) {
            // önce hata anındaki sahne ~2,5 sn görünür; sonra kart ortanın altında belirir, kısa süre sonra ekran küçülür
            clearTimeout(S.failTimer);
            S.failShow = setTimeout(function () { box.hidden = false; S.failTimer = setTimeout(function () { closePlayback(); }, 6500); }, 2500);
        }
        acts.appendChild(el('button', { class: 'tm-rs-again', type: 'button', onclick: function () { clearTimeout(S.failTimer); clearTimeout(S.failShow); if (S.playing) { S.playing.done = true; seek(0); play(); } } }, '🔁 Tekrar oynat'));
        box.appendChild(acts);
    }
    function closePlaybackQuiet() {
        exitTheater();
        stopPlayback();
        $('tmPlayer').hidden = true; $('tmTimeline').hidden = true; $('tmResult').hidden = true; $('tmEvents').textContent = '';
    }
    function closePlayback() {
        clearTimeout(S.failTimer); clearTimeout(S.failShow);
        exitTheater();
        if (R3) { S.follow = false; R3.setFollow(false); updateFollowBtn(); }
        stopPlayback();
        $('tmPlayer').hidden = true; $('tmTimeline').hidden = true; $('tmResult').hidden = true; $('tmEvents').textContent = '';
        if (S.level) setView(S.level);
        if (S.state) apply(S.state);
    }
    function showTeamCode(run) {
        var vis = S.state && S.state.code_visibility;
        var d = $('tmTeamCode');
        if (vis === 'hidden') { d.hidden = true; return; }
        var body = $('tmTeamCodeBody'); body.innerHTML = '';
        (run.programs || []).forEach(function (p) {
            body.appendChild(el('div', { class: 'tm-code-item' },
                el('b', { style: 'color:' + COLORS[p.slot], text: (p.slot + 1) + '. robot · ' + (p.name || '') }),
                el('pre', { text: p.code || '(boş / bağlantısı yok)' })));
        });
        d.hidden = false;
    }
    /** Ekip denemesi olmadıysa yalnız kendi robotuna bakılır: arkadaşın eksik ya da yanlış kodu "senin kodun yanlış" sayılmaz. */
    function judgeMine(programs, passive, mine) {
        var res = T.simulateLevel(S.level, programs, { passiveSlots: passive, soloSlot: mine });
        if (!res.success) {
            var others = [], alone = programs.map(function (p, i) { if (i === mine) return p; others.push(i); return { lang: 'python', code: '' }; });
            var solo = T.simulateLevel(S.level, alone, { passiveSlots: others, soloSlot: mine });
            if (solo.success) res = solo;
        }
        res.mineOnly = true;
        res.mineFailed = !res.success && res.failRobot === mine;
        return res;
    }
    function tryAlone() {
        if (gameOver()) return;
        var tm = team(); if (!tm || !S.level) return;
        if (!checkSyntax(currentCode())) { toast('Önce programdaki hatayı düzelt.', 'bad'); return; }
        var known = S.knownPrograms[S.levelIndex] || [];
        var programs = [], passive = [];
        for (var s = 0; s < S.level.robots; s++) {
            if (s === tm.my_slot) { programs.push({ lang: S.lang, code: currentCode() }); continue; }
            var m = (tm.members || []).filter(function (x) { return x.slot === s; })[0];
            var code = m && m.code != null ? m.code : ((known.filter(function (p) { return p.slot === s; })[0] || {}).code);
            if (code == null || code === '') { passive.push(s); programs.push({ lang: 'python', code: '' }); }
            else programs.push({ lang: 'python', code: code });
        }
        var res = T.simulateLevel(S.level, programs, { passiveSlots: passive });
        if (!res.success && S.level.robots > 1) res = judgeMine(programs, passive, tm.my_slot);
        if (passive.length) toast('Programı bilinmeyen arkadaşların robotu bekliyor: ' + passive.map(function (x) { return x + 1; }).join(', ') + '. robot.', '');
        startPlayback(res, S.level, function (r) { showResult(r, false); });
    }

    // ------------------------------------------------------------------ tiyatro modu, kamera takibi, rehber
    function toggleFeed() { var f = $('tmFeed'); f.hidden = !f.hidden; }
    function toggleFollow() {
        if (!R3) return;
        S.follow = !S.follow; R3.setFollow(S.follow); updateFollowBtn();
    }
    function updateFollowBtn() {
        var b = $('tm3dFollow'); if (!b) return;
        b.hidden = !R3; b.textContent = S.follow ? '🎥 Takip: açık' : '🗺 Tüm harita';
        b.classList.toggle('on', !!S.follow);
    }
    /** Hazır olunca oyun ekranı büyüyerek ortaya gelir (FLIP animasyonu). Hata olursa eski yerine küçülür, doğruysa sonuç ortada görünür. */
    function enterTheater() {
        if (S.theater) return;
        var st = stageCol, r = st.getBoundingClientRect();
        var ph = el('div', { class: 'tm-stage-ph', style: 'height:' + Math.round(r.height) + 'px' });
        st.parentNode.insertBefore(ph, st);
        var back = el('div', { class: 'tm-theater-back' });
        root.appendChild(back);
        st.classList.add('tm-theater');
        st.style.cssText = 'position:fixed;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;margin:0;z-index:95;';
        void st.offsetWidth;
        var vw = window.innerWidth, vh = window.innerHeight, tw = Math.min(vw * 0.95, 1560), th = Math.min(vh * 0.94, 940);
        st.style.transition = 'left .6s cubic-bezier(.2,.9,.2,1), top .6s cubic-bezier(.2,.9,.2,1), width .6s cubic-bezier(.2,.9,.2,1), height .6s cubic-bezier(.2,.9,.2,1)';
        st.style.left = ((vw - tw) / 2) + 'px'; st.style.top = ((vh - th) / 2) + 'px'; st.style.width = tw + 'px'; st.style.height = th + 'px';
        requestAnimationFrame(function () { back.classList.add('on'); });
        $('tmTheaterClose').hidden = false;
        S.theater = { ph: ph, back: back };
        document.body.classList.add('tm-noscroll', 'tm-theater-on');
        Object.keys(POPS).forEach(closePop);
        var bb = $('tmBubbles'); if (bb) bb.innerHTML = '';
        if (R3) { R3.resize(); }
    }
    function exitTheater() {
        var t = S.theater; if (!t) return;
        S.theater = null;
        var st = stageCol, r = t.ph.getBoundingClientRect();
        t.back.classList.remove('on');
        $('tmTheaterClose').hidden = true;
        st.style.left = r.left + 'px'; st.style.top = r.top + 'px'; st.style.width = r.width + 'px'; st.style.height = r.height + 'px';
        setTimeout(function () {
            st.classList.remove('tm-theater'); st.style.cssText = '';
            if (t.ph.parentNode) t.ph.parentNode.removeChild(t.ph);
            if (t.back.parentNode) t.back.parentNode.removeChild(t.back);
            document.body.classList.remove('tm-noscroll', 'tm-theater-on');
            if (R3) R3.resize();
        }, 640);
    }

    // ---- harita rehberi: bu bölümde hangi nesneler var, ne işe yarar
    var LEGEND = {
        k: ['🔑', 'Anahtar', 'Üstüne gelip topla() de. Tüm ekibin olur; her anahtar bir kilitli kapıyı açar ve harcanır.'],
        D: ['🔒', 'Kilitli kapı', 'Ekipte anahtar varsa içinden geçilir (anahtar harcanır). Yoksa robot çarpar.'],
        P: ['🟣', 'Basınç plakası', 'Üstünde dururken aynı renkli kapı açıktır; plakadan inersen kapı kapanır.'],
        Q: ['🔵', 'Basınç plakası', 'Üstünde dururken aynı renkli kapı açıktır; plakadan inersen kapı kapanır.'],
        p: ['🚧', 'Plaka kapısı', 'Yalnızca aynı renkli plakada biri dururken açık. Kapalıyken çarparsın; kapi_acik() ile bak, bekle().'],
        q: ['🚧', 'Plaka kapısı', 'Yalnızca aynı renkli plakada biri dururken açık. Kapalıyken çarparsın; kapi_acik() ile bak, bekle().'],
        L: ['🔥', 'Lav', 'Üstüne basan robot yanar ve görev başarısız olur. Etrafından dolan ya da portal kullan.'],
        n: ['👾', 'Canavar', 'Yolu belli bir ritimle keser. Aynı kareye gelirsen yakalanırsın; bekle() ile doğru anı kolla.'],
        m: ['👾', 'Canavar', 'Yolu belli bir ritimle keser. Aynı kareye gelirsen yakalanırsın; bekle() ile doğru anı kolla.'],
        c: ['💎', 'Kristal', 'ZORUNLU: bölüm bitmeden hepsi topla() ile alınmalı.'],
        E: ['💠', 'Elmas', 'İsteğe bağlı bonus: hepsini toplarsan 3 yıldız alabilirsin.'],
        G: ['⭐', 'Ortak portal', 'Herhangi bir robot girebilir; hepsi içeri girince bölüm biter.']
    };
    function legendFor(lv) {
        if (!lv) return [];
        var grid = lv.grid || (lv.grids && lv.grids[0]) || [], seen = {}, out = [];
        function add(k, v) { if (!seen[k]) { seen[k] = 1; out.push(v); } }
        grid.forEach(function (row) {
            for (var i = 0; i < row.length; i++) {
                var ch = row.charAt(i);
                if (LEGEND[ch]) add(ch === 'Q' ? 'P' : (ch === 'q' ? 'p' : (ch === 'm' ? 'n' : ch)), LEGEND[ch]);
                else if (T.PORTAL_A && (T.PORTAL_A.indexOf(ch) >= 0 || T.PORTAL_B.indexOf(ch) >= 0)) add('tp', ['🌀', 'Işınlanma halkası', 'Bir halkaya girince aynı renkli eşinden çıkarsın; arası lav ya da duvar olsa da geçersin. Çıkış doluysa girişte kalırsın.']);
                else if ('WXYZ'.indexOf(ch) >= 0) add('goal', ['⭕', 'Hedef portal', 'Robotunun renginde ve numarasında bir portal var: kendi portalına gir. Tüm robotlar girince bölüm biter.']);
            }
        });
        if (lv.maxLines) out.push(['📏', 'Komut sınırı', 'Her robot en çok ' + lv.maxLines + ' satır komut yazabilir. Tekrarlar için döngü kullan.']);
        if (lv.codeOnly) out.push(['⌨', 'Sadece kod', 'Bu bölümde blok yok; Python yazmalısın.']);
        return out;
    }
    function renderLegend() {
        var box = $('tmLegend'); if (!box) return;
        box.innerHTML = '';
        var items = legendFor(S.level);
        if (!items.length) { box.hidden = true; return; }
        box.hidden = false;
        var d = el('details', { class: 'tm-legend-d' }, el('summary', { text: '🗺 Bu haritada neler var? (' + items.length + ')' }));
        var g = el('div', { class: 'tm-legend-g' });
        items.forEach(function (it) { g.appendChild(el('div', { class: 'tm-lg' }, el('b', { text: it[0] }), el('div', {}, el('strong', { text: it[1] }), el('span', { text: it[2] })))); });
        d.appendChild(g); box.appendChild(d);
    }

    // ---- komut rehberi ve sık sorulan sorular
    var GUIDE = [
        { id: 'komut', title: '🏃 Hareket ve eşya komutları', rows: [
            ['ileri()', '⬆ ileri git', 'Baktığın yönde 1 kare ilerler. Önünde duvar, boşluk ya da kapalı kapı varsa robot ÇARPAR ya da düşer ve görev başarısız olur; lav varsa yanar. Başka robot varsa ikiniz de o adım yerinizde kalırsınız (çarpışma, 3 yıldızı götürür).'],
            ['sola_don() / saga_don()', '↺ ↻ dön', 'Olduğun yerde 90° döner, ilerlemez. Dönmek de 1 adım sürer.'],
            ['geri_don()', '⮌ geri dön', 'Olduğun yerde arkanı dönersin (180°), ilerlemez. 1 adım sürer.'],
            ['topla()', '💎 topla', 'Üstünde durduğun karedeki kristali, anahtarı ya da elması alır. O karede eşya yoksa hata verir, o yüzden önce üstüne yürü.'],
            ['bekle() / bekle(3)', '⏳ N adım bekle', 'Yerinde durur; zamanlama için kullanılır (arkadaşın plakada beklesin, canavar geçsin).']] },
        { id: 'sensor', title: '👀 Sensörler (koşullarda kullan)', rows: [
            ['onu_bos()', 'önü boş', 'Önündeki kare yürünebilir mi? (duvar, kapalı plaka kapısı ve anahtarsız kilitli kapı = boş değil)'],
            ['kapi_acik()', 'önümdeki kapı açık', 'Önündeki plaka kapısı şu an açık mı?'],
            ['anahtar_sayisi()', 'ekipte anahtar var', 'Ekibin elindeki anahtar sayısı. Kilitli kapı için: while anahtar_sayisi() == 0: bekle()'],
            ['plakada()', 'plakadayım', 'Şu an bir basınç plakasının üstünde misin?'],
            ['arkadas_onde()', 'önümde arkadaşım var', 'Hemen önünde başka robot var mı? (çarpışmayı önler)'],
            ['sinyal_var()', 'sinyal yanıyor', 'Ekibin ortak ışığı yanıyor mu? sinyal_ver() ve sinyali_indir() ile yakıp söndürürsünüz.'],
            ['canavar_onde()', '—', 'Hemen önündeki karede canavar var mı?']] }
    ];
    var SSS = [
        ['🔑 Anahtarı toplayınca ne olur?', 'Anahtar kimin aldığına bakılmaksızın TÜM EKİBİN envanterine girer. Kilitli kapıya (🔒) giren robot bir anahtar harcar ve kapı kalıcı olarak açılır. Her anahtar yalnızca bir kapı açar. Anahtarı almayan robot kapıda: while anahtar_sayisi() == 0: bekle()'],
        ['🧱 Önüme engel (duvar) çıkarsa robot zıplar mı?', 'Hayır. Robot zıplamaz ya da yolunu bulmaz: duvara çarpar, o robotun programı hatayla durur ve ekip başarısız olur. Önce onu_bos() ile bak ya da sola_don() / saga_don() ile yönünü değiştir.'],
        ['🕳 Boşluğa ya da 🔥 lava basarsam?', 'Boşluğa düşer, lavda yanar: ikisinde de görev başarısız olur. Lavın yanında yürü ya da 🌀 ışınlanma halkasını kullan.'],
        ['💥 Başka robotla çarpışırsam?', 'İkiniz de o adımda yerinizde kalırsınız, program devam eder ama adım boşa gider. Çarpışma varsa 3 yıldız alınamaz. bekle() ile sırayla geçin.'],
        ['🟣 Plaka ve kapı nasıl çalışır?', 'Plakada duran robot aynı renkli kapıyı açık tutar. Plakadan inerse kapı kapanır; kapıdan geçen robot kapıdayken kapı açık kalır. Yani plakadaki arkadaşın, sen geçene kadar plakada kalmalı.'],
        ['🌀 Işınlanma halkası?', 'Birine girince aynı renkli eşinden çıkarsın (aynı yöne bakarak). Çıkış karesinde başka robot varsa girişte kalırsın.'],
        ['👾 Canavar?', 'Yolu sürekli aynı ritimle keser. Aynı kareye gelirsen ya da yer değiştirirseniz yakalanırsın. Haritayı oynatıp ritmini say, bekle(1) ya da bekle(2) ile zamanla.'],
        ['⭕ Bölüm ne zaman biter?', 'Her robot kendi rengindeki hedef portala girince VE tüm kristaller (💎) toplanmış olunca. 💠 Elmaslar zorunlu değil ama 3 yıldız için gerekli.'],
        ['✅ "Hazırım" ne yapar?', 'Programının bittiğini ekibe bildirir. Herkes hazır olunca programların hepsi AYNI ANDA çalışır. Hazırken değişiklik yaparsan hazırlığın bozulur.'],
        ['⭐ Yıldızlar nasıl verilir?', '3★: çarpışmasız, en çok "par" adımda ve tüm elmaslar toplanmış. 2★: en çok 2 çarpışma. 1★: görevi bitirmek.']
    ];
    function openGuide(tab) {
        var back = el('div', { class: 'tm-dlg-back', role: 'dialog', 'aria-modal': 'true' });
        function close() { if (back.parentNode) back.parentNode.removeChild(back); }
        var box = el('div', { class: 'tm-guide' });
        var tabs = el('div', { class: 'tm-guide-tabs' }), body = el('div', { class: 'tm-guide-body' });
        function show(which) {
            tabs.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === which); });
            body.innerHTML = '';
            if (which === 'sss') {
                SSS.forEach(function (q) { body.appendChild(el('details', { class: 'tm-q', open: false }, el('summary', { text: q[0] }), el('p', { text: q[1] }))); });
            } else {
                GUIDE.forEach(function (g) {
                    var tbl = el('div', { class: 'tm-gsec' }, el('h5', { text: g.title }));
                    g.rows.forEach(function (r) { tbl.appendChild(el('div', { class: 'tm-grow' }, el('code', { text: r[0] }), el('div', {}, el('b', { text: r[1] }), el('p', { text: r[2] })))); });
                    body.appendChild(tbl);
                });
            }
        }
        [['komut', '📘 Komutlar'], ['sss', '❓ Ne olur? (sık sorulanlar)']].forEach(function (t) {
            tabs.appendChild(el('button', { type: 'button', 'data-t': t[0], class: 'tm-gtab', onclick: function () { show(t[0]); } }, t[1]));
        });
        box.appendChild(el('div', { class: 'tm-guide-head' }, el('h4', { text: 'Ekip Görevi Rehberi' }), el('button', { type: 'button', class: 'tm-btn', onclick: close }, '✕ Kapat')));
        box.appendChild(tabs); box.appendChild(body);
        back.appendChild(box);
        back.addEventListener('click', function (e) { if (e.target === back) close(); });
        document.body.appendChild(back);
        show(tab === 'sss' ? 'sss' : 'komut');
    }
    // ------------------------------------------------------------------ ses, ekran ortası bildirimleri, hazır takibi
    var AC = null;
    function ding(kind) {
        try {
            AC = AC || new (window.AudioContext || window.webkitAudioContext)();
            if (AC.state === 'suspended') AC.resume();
            var seq = kind === 'all' ? [523, 659, 784, 1047] : (kind === 'ready' ? [660, 880] : (kind === 'wait' ? [440, 392] : [740])), t = AC.currentTime;
            seq.forEach(function (f, i) {
                var o = AC.createOscillator(), g = AC.createGain(), at = t + i * 0.11;
                o.type = 'triangle'; o.frequency.value = f;
                g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.07, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.24);
                o.connect(g); g.connect(AC.destination); o.start(at); o.stop(at + 0.27);
            });
        } catch (e) { /* ses yok */ }
    }
    var POPS = {};
    function closePop(id) {
        var p = POPS[id]; if (!p) return;
        delete POPS[id];
        p.el.classList.add('out');
        setTimeout(function () { if (p.el.parentNode) p.el.parentNode.removeChild(p.el); }, 320);
        if (p.timer) clearTimeout(p.timer);
        if (p.dock) clearTimeout(p.dock);
    }
    /** Ekranın ortasında kısa süre görünen büyük bildirim. o: { id, icon, title, sub, color, ms, sticky, tone, progress:{done,total}, actions:[{label,primary,fn}] } */
    function centerPop(o) {
        if (S.theater) return;   // oyun ekibin hazır olmasıyla başladığında oyun ekranı dışında hiçbir şey görünmez
        if (POPS[o.id]) closePop(o.id);
        var host = $('tmCenter'); if (!host) return;
        var kids = [el('div', { class: 'tm-pop-ic', text: o.icon || '✨' }), el('div', { class: 'tm-pop-body' }, el('b', { class: 'tm-pop-title', text: o.title }), o.sub ? el('span', { class: 'tm-pop-sub', text: o.sub }) : null)];
        var card = el('div', { class: 'tm-pop tone-' + (o.tone || 'info') + (o.sticky ? ' sticky' : ''), role: 'status', style: o.color ? '--pc:' + o.color : null }, el('div', { class: 'tm-pop-row' }, kids[0], kids[1]));
        if (o.progress) {
            var seg = el('div', { class: 'tm-pop-seg' });
            for (var i = 0; i < o.progress.total; i++) seg.appendChild(el('i', { class: i < o.progress.done ? 'on' : '' }));
            card.appendChild(seg);
        }
        if (o.actions && o.actions.length) {
            var row = el('div', { class: 'tm-pop-actions' });
            o.actions.forEach(function (a) { row.appendChild(el('button', { type: 'button', class: 'tm-pop-btn' + (a.primary ? ' primary' : ''), onclick: function () { closePop(o.id); if (a.fn) a.fn(); } }, a.label)); });
            card.appendChild(row);
        }
        host.appendChild(card);
        POPS[o.id] = { el: card, timer: null };
        if (o.dockAfter) POPS[o.id].dock = setTimeout(function () { card.classList.add('docked'); }, o.dockAfter);
        if (o.ms) POPS[o.id].timer = setTimeout(function () { closePop(o.id); }, o.ms);
        return card;
    }
    function nameOf(m) { return (m.name || 'Arkadaşın') + ' · ' + (m.slot + 1) + '. robot'; }
    /** Hazır durumlarını izler: arkadaş hazır olunca herkesin ekranının ortasında bildirim, herkes hazırken sen değilsen belirgin çağrı. */
    function trackReady(tm) {
        var act = tm.members.filter(function (m) { return m.active; });
        var total = act.length, done = act.filter(function (m) { return m.ready; }).length;
        var me = tm.members.filter(function (m) { return m.is_me; })[0];
        var prev = S.prevReady || {}, first = !S.readyInit, changed = false;
        S.readyInit = true;
        act.forEach(function (m) {
            if (!!prev[m.slot] !== !!m.ready) changed = true;
            if (!first && !m.is_me && m.ready && !prev[m.slot]) {
                ding('ready');
                centerPop({ id: 'ready-' + m.slot, icon: '✅', title: m.name + ' hazır!', sub: nameOf(m) + ' programını bitirdi', color: COLORS[m.slot], ms: 2300, tone: 'ready', progress: { done: done, total: total } });
            }
        });
        var cur = {}; act.forEach(function (m) { cur[m.slot] = !!m.ready; });
        S.prevReady = cur;
        if (changed) S.dismissWait = false;
        var meReady = !!(me && me.ready), others = act.filter(function (m) { return !m.is_me; });
        var othersAll = others.length > 0 && others.every(function (m) { return m.ready; });
        // herkes hazır, sen değilsin: belirgin çağrı
        if (me && me.active && !meReady && othersAll && !S.dismissWait) {
            if (!POPS.waitme) {
                ding('wait');
                centerPop({ id: 'waitme', icon: '⏳', title: 'Herkes hazır, herkes seni bekliyor!', sub: 'Programın tamamsa “Hazırım”a bas; hep birlikte başlayalım.', tone: 'call', sticky: true, dockAfter: 2600, progress: { done: done, total: total },
                    actions: [{ label: '✅ Hazırım', primary: true, fn: toggleReady }, { label: 'Biraz daha', fn: function () { S.dismissWait = true; } }] });
            }
        } else closePop('waitme');
        // sen hazırsın, arkadaşların bekleniyor
        if (meReady && done < total) {
            var waiting = act.filter(function (m) { return !m.ready; }).map(function (m) { return m.name; }).join(', ');
            centerPop({ id: 'waitfriends', icon: '🕒', title: 'Hazırsın! Arkadaşların bekleniyor', sub: waiting + ' henüz hazır değil', tone: 'strip', sticky: true, progress: { done: done, total: total } });
        } else closePop('waitfriends');
    }
    // ------------------------------------------------------------------ iletişim ve ipucu
    // Hazır kalıplar: büyük emoji + net cümle. Karşı tarafa kim, ne dediği ve ne yapması gerektiği açıkça gider.
    var QMETA = {
        lead:  { emoji: '🏃', full: 'Ben önden gidiyorum, arkamdan gel', short: 'Önden gidiyorum', color: '#2563eb' },
        wait:  { emoji: '✋', full: 'Bekle! Henüz hareket etme', short: 'Bekle!', color: '#dc2626' },
        go:    { emoji: '👉', full: 'Sen geç, ben bekliyorum', short: 'Sen geç', color: '#16a34a' },
        plate: { emoji: '🟣', full: 'Plakanın üstündeyim, kapı açık', short: 'Plakadayım', color: '#7c3aed' },
        key:   { emoji: '🔑', full: 'Anahtarı aldım, kapıyı açabilirsin', short: 'Anahtarı aldım', color: '#d97706' },
        ready: { emoji: '✅', full: 'Hazırım, programımı bitirdim', short: 'Hazırım', color: '#0d9488' },
        help:  { emoji: '🆘', full: 'Yardım lazım, takıldım', short: 'Yardım lazım', color: '#e11d48' }
    };
    function qmeta(key, fallbackText) { return QMETA[key] || { emoji: '💬', full: fallbackText || key, short: fallbackText || key, color: '#475569' }; }
    function memberBySlot(slot) { var t = team(); return t ? (t.members || []).filter(function (m) { return m.slot === slot; })[0] : null; }
    function ago(ms) { var s = Math.max(0, Math.round((now() - ms) / 1000)); return s < 6 ? 'az önce' : (s < 60 ? s + ' sn önce' : Math.round(s / 60) + ' dk önce'); }
    // Mesaj hakkı: her denemede (bölüm + ekip çalıştırması) bir kez, "Hazırım"dan önce. Hata sonrası yeniden açılır.
    var msgRun = 0;
    function msgKey() { return 'tm-msg:' + CFG.urls.message + ':' + S.levelIndex + ':' + msgRun; }
    function msgUsed() { try { return localStorage.getItem(msgKey()) === '1'; } catch (e) { return S.msgUsed === msgKey(); } }
    function setMsgUsed(v) {
        S.msgUsed = v ? msgKey() : null;
        try { if (v) localStorage.setItem(msgKey(), '1'); else localStorage.removeItem(msgKey()); } catch (e) { /* depolama kapalı */ }
        renderMsgRight();
    }
    function renderMsgRight() {
        var d = $('tmDock'); if (!d) return;
        var off = !!S.ready || msgUsed();
        if (d.classList.contains('used') === off) return;
        if (off) d.classList.remove('open');
        d.classList.toggle('used', off); d.classList.toggle('back', !off);
    }
    /** Uyarı kutuları "Yalnız Dene" / "Hazırım" düğmelerini kapatmasın: düğmelerin altından başlar. */
    function placeNotices() {
        var b = $('tmReady'); if (!b) return;
        var r = b.getBoundingClientRect(), top = r.height && r.bottom > 0 && r.bottom < window.innerHeight / 2 ? Math.round(r.bottom + 12) : 12;
        document.documentElement.style.setProperty('--tm-notice-top', top + 'px');
    }
    window.addEventListener('scroll', placeNotices, true);
    window.addEventListener('resize', placeNotices);
    function renderQuick(msgs) {
        var q = $('tmQuick'); if (q.childNodes.length) return;
        Object.keys(msgs || {}).forEach(function (k) {
            var m = qmeta(k, msgs[k]);
            var b = el('button', { class: 'tm-qbtn', type: 'button', style: '--qc:' + m.color, title: m.full }, el('span', { class: 'qe', text: m.emoji }), el('span', { class: 'qt', text: m.short }));
            b.addEventListener('click', function () {
                if (S.ready || msgUsed()) return;
                b.classList.remove('sent'); void b.offsetWidth; b.classList.add('sent');
                setMsgUsed(true);
                api('POST', CFG.urls.message, { key: k }).then(function (r) {
                    if (r.ok) { toast('Gönderildi ✓  Ekibine: “' + m.full + '”'); poll(); } else { setMsgUsed(false); toast('Mesaj gönderilemedi.', 'bad'); }
                });
            });
            q.appendChild(b);
        });
    }
    function renderFeed(list) {
        var f = $('tmFeed'); f.innerHTML = '';
        var arr = (list || []).slice(-4).reverse();
        if (!arr.length) { f.appendChild(el('p', { class: 'tm-feed-empty', text: 'Henüz mesaj yok. Yukarıdaki düğmelerle ekibine haber ver.' })); return; }
        arr.forEach(function (m) {
            var mem = memberBySlot(m.slot), q = qmeta(m.key, m.text), mine = mem && mem.is_me;
            f.appendChild(el('div', { class: 'tm-msg' + (mine ? ' mine' : ''), style: '--c:' + COLORS[m.slot] },
                el('i', { class: 'av', text: String(m.slot + 1) }),
                el('div', { class: 'bd' },
                    el('div', { class: 'who' }, (mem ? mem.name : (m.slot + 1) + '. robot') + (mine ? ' (sen)' : ''), el('small', { text: ' · ' + ago(m.at || 0) })),
                    el('div', { class: 'tx' }, q.emoji + ' ' + q.full))));
        });
    }
    /** Arkadaşından gelen yeni mesajı ekranın üstünde büyük balon olarak gösterir. */
    function trackMessages(list) {
        var arr = list || [], maxAt = 0;
        arr.forEach(function (m) { if ((m.at || 0) > maxAt) maxAt = m.at || 0; });
        if (S.msgSeen == null) { S.msgSeen = maxAt; return; }
        arr.forEach(function (m) {
            if ((m.at || 0) <= S.msgSeen || m.slot === mySlot()) return;
            var mem = memberBySlot(m.slot), q = qmeta(m.key, m.text);
            ding('msg');
            msgBubble({ id: 'm' + m.at + '-' + m.slot, color: COLORS[m.slot], who: (mem ? mem.name : (m.slot + 1) + '. robot'), slot: m.slot, emoji: q.emoji, text: q.full });
        });
        S.msgSeen = Math.max(S.msgSeen, maxAt);
    }
    function msgBubble(o) {
        var host = $('tmBubbles'); if (!host) return;
        var b = el('div', { class: 'tm-bubble', style: '--c:' + o.color },
            el('i', { class: 'av', text: String(o.slot + 1) }),
            el('div', { class: 'bd' }, el('b', { text: o.who + ' diyor ki:' }), el('span', { text: o.emoji + '  ' + o.text })));
        host.appendChild(b);
        while (host.children.length > 3) host.removeChild(host.firstChild);
        setTimeout(function () { b.classList.add('out'); setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 350); }, 5200);
    }
    function showHint() {
        if (!S.level) return;
        if (S.hintsShown < S.level.hints.length) S.hintsShown++;
        var h = $('tmHints'); h.innerHTML = '';
        S.level.hints.slice(0, S.hintsShown).forEach(function (t, i) { h.appendChild(el('p', { text: (i + 1) + '. ' + t })); });
        $('tmHintBtn').disabled = S.hintsShown >= S.level.hints.length;
    }
    function renderTeacherHint(h) {
        var box = $('tmTeacherHint');
        if (h && h.text) { box.textContent = '👩‍🏫 Öğretmenden ipucu: ' + h.text; box.hidden = false; } else box.hidden = true;
    }

    // ------------------------------------------------------------------ durum
    function renderMembers(tm) {
        var box = $('tmMembers'); box.innerHTML = '';
        var act = tm.members.filter(function (m) { return m.active; }), done = act.filter(function (m) { return m.ready; }).length;
        tm.members.forEach(function (m) {
            var cls = 'tm-member' + (m.is_me ? ' me' : '') + (!m.active ? ' off' : (m.ready ? ' ready' : ''));
            var title = (m.is_me ? 'Sen: ' : '') + (m.slot + 1) + '. robot' + (!m.active ? ' · bağlantısı koptu, robotu bekleyecek' : (m.ready ? ' · hazır' : ''));
            var kids = [el('i', { text: String(m.slot + 1) }), el('span', { class: 'nm', text: m.name })];
            if (m.is_me) kids.push(el('span', { class: 'me-badge', text: 'SEN' }));
            if (!m.active) kids.push(el('em', { class: 'st off', text: '🔌 koptu' }));
            else if (m.ready) kids.push(el('em', { class: 'st ok' }, el('b', { text: '✓' }), ' HAZIR'));
            box.appendChild(el.apply(null, ['span', { class: cls, title: title, style: '--c:' + COLORS[m.slot] }].concat(kids)));
        });
        var bar = $('tmReadyBar'), info = $('tmReadyInfo');
        if (bar && info) {
            bar.hidden = false; info.innerHTML = '';
            var all = act.length > 0 && done === act.length;
            bar.className = 'tm-readybar' + (all ? ' all' : (done ? ' some' : ''));
            info.hidden = act.length < 2;
            var seg = el('div', { class: 'seg' });
            act.forEach(function (m) { seg.appendChild(el('i', { class: m.ready ? 'on' : '', style: '--c:' + COLORS[m.slot], title: m.name })); });
            info.appendChild(el('span', { class: 'lb', text: all ? '🚀 Herkes hazır!' : '⚡ ' + done + '/' + act.length + ' hazır' }));
            info.appendChild(seg);
        }
    }
    /** Site yerel confirm()'ü kapattığı için (hep false) kendi onay penceremiz. */
    function tmConfirm(title, text, okLabel) {
        return new Promise(function (resolve) {
            var back = el('div', { class: 'tm-dlg-back', role: 'dialog', 'aria-modal': 'true' });
            function done(v) { if (back.parentNode) back.parentNode.removeChild(back); resolve(v); }
            back.appendChild(el('div', { class: 'tm-dlg' }, el('h4', { text: title }), el('p', { text: text }),
                el('div', { class: 'row' }, el('button', { type: 'button', class: 'tm-btn', onclick: function () { done(false); } }, 'Vazgeç'), el('button', { type: 'button', class: 'tm-btn primary', onclick: function () { done(true); } }, okLabel || 'Tamam'))));
            back.addEventListener('click', function (e) { if (e.target === back) done(false); });
            document.body.appendChild(back);
        });
    }
    // ------------------------------------------------------------------ durum kartları (bekleme, bitiş, hata)
    var TIPS = [
        'Robotlar aynı anda hareket eder: zamanlamayı ekip arkadaşlarınla konuş.',
        'Takılırsan "Yalnız dene" ile arkadaşlarının son programlarıyla birlikte oynatıp izleyebilirsin.',
        'bekle() robotu durdurur; sensörler (kapi_acik(), sinyal_var()) beklemeyi akıllı yapar.',
        'Haritayı kamerayı sürükleyerek döndürüp farklı açılardan inceleyebilirsin.',
        'Üç yıldız için çarpışmadan, en az adımda ve tüm elmasları toplayarak bitir.'
    ];
    function totalStars(tm) { return Object.keys(tm.level_stats || {}).reduce(function (s, k) { return s + (tm.level_stats[k].stars || 0); }, 0); }
    function card(o) {
        var h = '<div class="tm-card tone-' + o.tone + '">';
        if (o.tone === 'win') {
            var cc = ['#facc15', '#818cf8', '#38bdf8', '#4ade80', '#fb923c', '#a78bfa'];
            h += '<div class="tm-confetti" aria-hidden="true">';
            for (var i = 0; i < 30; i++) h += '<i style="left:' + ((i * 37) % 100) + '%;background:' + cc[i % cc.length] + ';animation-delay:' + ((i % 10) * 0.35).toFixed(2) + 's;animation-duration:' + (3.2 + (i % 5) * 0.5).toFixed(1) + 's"></i>';
            h += '</div>';
        }
        h += '<div class="tm-card-ic" aria-hidden="true"><span class="ring"></span><span class="ring r2"></span><b>' + o.icon + '</b></div>';
        h += '<h2>' + o.title + '</h2>';
        if (o.text) h += '<p class="tm-card-text">' + o.text + '</p>';
        if (o.members && o.members.length) {
            h += '<div class="tm-card-members">';
            o.members.forEach(function (m) {
                h += '<span class="tm-bub' + (m.is_me ? ' me' : '') + (m.active ? '' : ' off') + '" style="--c:' + COLORS[m.slot] + '"><i>' + (m.slot + 1) + '</i>' + esc(m.name) + (m.is_me ? ' (sen)' : '') + '<em>' + (!m.active ? '🔌' : (m.ready ? '✓' : '⏳')) + '</em></span>';
            });
            h += '</div>';
        }
        if (o.stats) {
            h += '<div class="tm-card-stats">';
            o.stats.forEach(function (s) { h += '<div class="stat"><b>' + s.value + '</b><span>' + s.label + '</span></div>'; });
            h += '</div>';
        }
        if (o.levels) {
            h += '<div class="tm-card-levels" aria-label="Bölüm yıldızları">';
            o.levels.forEach(function (l) { h += '<span class="lv s' + l.stars + '" title="' + l.no + '. bölüm: ' + l.stars + ' yıldız">' + (l.stars ? '★' : '·') + '</span>'; });
            h += '</div>';
        }
        if (o.dots) h += '<div class="tm-card-dots" aria-hidden="true"><i></i><i></i><i></i><i></i></div>';
        if (o.tip) h += '<p class="tm-card-tip">💡 ' + o.tip + '</p>';
        if (o.href) h += '<a class="tm-card-btn" href="' + esc(o.href) + '">' + o.label + '</a>';
        return h + '</div>';
    }
    function tipOf(seed) { return TIPS[Math.abs(seed | 0) % TIPS.length]; }
    function levelChips(tm) {
        var out = [];
        for (var i = 0; i < tm.plan.length; i++) out.push({ no: i + 1, stars: ((tm.level_stats || {})[String(i)] || {}).stars || 0 });
        return out;
    }
    function notice(html) { var n = $('tmNotice'); if (n._last !== html) { n._last = html; n.innerHTML = html; } n.classList.toggle('has-card', html.indexOf('tm-card') >= 0); n.hidden = !html; main.hidden = !!html; var dk = $('tmDock'); if (dk) dk.hidden = !!html; if (!html) fitMain(); }

    function apply(st) {
        S.state = st;
        if (st.server_now_ms) S.serverOffset = st.server_now_ms - Date.now();
        renderQuick(st.quick_messages);
        var tm = st.team;
        if (st.status === 'lobby') {
            notice(card({ tone: 'wait', icon: '🚀', title: 'Ekip Görevi birazdan başlıyor', text: 'Öğretmenin <b>“Herkese başlat”</b> demesini bekle. Başlayınca ekibinle aynı anda göreve çıkacaksın.', members: tm ? tm.members : null, dots: true, tip: tipOf(CFG.roomId) }));
            return;
        }
        if (!tm) { notice(card({ tone: 'lock', icon: '🧩', title: 'Henüz bir ekibe atanmadın', text: 'Öğretmenin seni bir ekibe eklemesini bekle. Eklenince bu ekran kendiliğinden açılır.', dots: true })); return; }
        var ended = st.status === 'finished' || !!tm.finished;
        root.classList.toggle('tm-ended', ended);
        if (ended) { closePop('waitme'); closePop('waitfriends'); closePop('me-ready'); }
        $('tmTeam').textContent = tm.no + '. Ekip';
        renderMembers(tm);
        renderFeed(st.messages);
        trackReady(tm);
        trackMessages(st.messages);
        renderTeacherHint(st.hint);
        $('tmMyRobot').textContent = (tm.my_slot + 1) + '. robotun';
        $('tmMyRobot').style.background = COLORS[tm.my_slot];

        if (st.status === 'finished') {
            if (S.playing) closePlaybackQuiet();
            notice(card({ tone: 'end', icon: '🏁', title: 'Yarışma bitti', text: 'Emeğine sağlık! Sonuçlar öğretmen ekranında görüntüleniyor.', stats: [{ value: tm.levels_done + ' / ' + tm.plan.length, label: 'bölüm tamamlandı' }, { value: totalStars(tm) + ' ★', label: 'toplam yıldız' }], levels: tm.plan.length <= 60 ? levelChips(tm) : null, href: CFG.urls.back, label: 'Yarışmalara dön' }));
        } else if (tm.finished && !S.playing) {
            var perfect = levelChips(tm).filter(function (l) { return l.stars === 3; }).length;
            notice(card({ tone: 'win', icon: '🏆', title: 'Tebrikler, tüm ekip bölümleri bitti!', text: 'Harika bir ekip çalışması! Diğer ekipler bitirene ya da süre dolana kadar bekle; sıralama öğretmen ekranında canlı güncelleniyor.', stats: [{ value: totalStars(tm) + ' ★', label: 'toplam yıldız' }, { value: tm.plan.length, label: 'bölüm' }, { value: perfect, label: '3 yıldızlı bölüm' }], levels: tm.plan.length <= 60 ? levelChips(tm) : null, dots: true }));
        } else {
            notice('');
        }

        // bölüm değişti mi? (Oynatma sürerken değiştirilmez: oynatma kapanınca closePlayback yeniden uygular.)
        if (!tm.finished && tm.current_level !== S.levelIndex && !S.playing) {
            var item = tm.plan[tm.current_level];
            S.levelIndex = tm.current_level;
            S.level = item ? LV.byId(item.id) : null;
            S.hintsShown = 0; $('tmHints').innerHTML = ''; $('tmHintBtn').disabled = false;
            if (S.level) {
                $('tmLevel').textContent = (tm.current_level + 1) + '/' + tm.plan.length + ' · ' + S.level.title;
                applyRules();
                renderLegend();
                $('tmStory').onclick = function () { this.classList.toggle('open'); setTimeout(fitMain, 30); };
        $('tmStory').textContent = S.level.story + (S.level.grids ? ' (Program ' + S.level.grids.length + ' farklı haritada denenir.)' : '');
                if (!S.playing) setView(S.level);
                loadMyProgram(st.my_program && st.my_program.level_index === S.levelIndex ? st.my_program : null);
            }
        }
        var ls = (tm.level_stats || {})[String(S.levelIndex)];
        $('tmStars').textContent = ls && ls.stars ? stars(ls.stars) : '';
        // sunucudaki hazır bilgisi (ör. çalıştırma sonrası sıfırlandı)
        var me = tm.members.filter(function (m) { return m.is_me; })[0];
        if (me && !S.saving && !S.dirty && S.ready !== me.ready) { S.ready = me.ready; renderReady(); }
        if (st.run) msgRun = Math.max(msgRun, st.run.seq);
        renderMsgRight(); placeNotices();

        if (st.run && st.run.seq > S.lastSeq && st.run.programs) {
            // Sayfa ilk açıldığında (yenileme/geri dönüş) çoktan kesinleşmiş eski çalıştırma yeniden oynatılmaz.
            if (!S.loaded && st.run.resolved) {
                S.lastSeq = st.run.seq;
                S.knownPrograms[st.run.level_index] = st.run.programs;
                showTeamCode(st.run);
            } else handleRun(st.run);
        } else if (st.run && st.run.seq > S.lastSeq && !st.run.programs) S.lastSeq = st.run.seq;
        S.loaded = true;
        fitMain();
    }

    function tickTimer() {
        var st = S.state; var t = $('tmTimer');
        if (!st || !st.ends_at_ms || st.status !== 'live') { t.textContent = ''; return; }
        var left = Math.max(0, Math.round((st.ends_at_ms - now()) / 1000));
        t.textContent = '⏱ ' + Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2);
        t.classList.toggle('low', left <= 60);
    }
    function poll() {
        clearTimeout(S.pollTimer);
        var url = CFG.urls.state + (CFG.urls.state.indexOf('?') >= 0 ? '&' : '?') + 'since_seq=' + S.lastSeq;
        return api('GET', url).then(function (st) {
            if (st.__status === 200) apply(st);
            else if (st.__status === 403 || st.__status === 404) notice(card({ tone: 'lock', icon: '🔒', title: 'Bu ekip ekranına erişimin yok', text: 'Bu yarışmaya katılmamış olabilirsin ya da oda kapanmış olabilir.', href: CFG.urls.back, label: 'Yarışmalara dön' }));
        }).catch(function () { /* geçici ağ hatası */ }).then(function () {
            S.pollTimer = setTimeout(poll, document.hidden ? POLL_HIDDEN_MS : POLL_MS);
        });
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) poll(); });
    window.addEventListener('beforeunload', function () { if (S.dirty) save(false); });
    setInterval(tickTimer, 500);
    poll();
})();
