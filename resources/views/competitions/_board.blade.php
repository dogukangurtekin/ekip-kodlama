{{--
    Canlı yarışma sıralama panosu (öğretmen/admin odası). Canlı quiz panosuyla aynı görsel dil:
    mor degrade pano, madalyalı ilk üç kart, parlayan lider, XP sayaç animasyonu, "+XP" baloncukları,
    yukarı çıkanda yeşil halka ve sıra değişiminde FLIP kayma animasyonu.
    Kullanım: @include('competitions._board', ['boardRows' => $rows, 'boardKey' => $room->id])
    Güncelleme: window.CompBoard.render(rows)  (ek istek atmaz; oda durum yoklamasının verisini kullanır)
--}}
<style>
.cb{margin-top:14px;border-radius:18px;padding:16px;background:radial-gradient(circle at 15% 0%,#7c3aed,#4c1d95 55%,#2e1065);color:#fff;border:1px solid rgba(255,255,255,.18);box-shadow:0 10px 30px rgba(46,16,101,.35)}
.cb-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;flex-wrap:wrap}
.cb-title{margin:0;font-size:22px;font-weight:950;letter-spacing:.3px;display:flex;align-items:center;gap:10px;color:#fff}
.cb-live{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:900;padding:4px 10px;border-radius:999px;background:rgba(239,68,68,.9)}
.cb-live::before{content:"";width:8px;height:8px;border-radius:50%;background:#fff;animation:cbBlink 1.1s ease-in-out infinite}
.cb-done{display:inline-flex;align-items:center;font-size:12px;font-weight:900;padding:4px 10px;border-radius:999px;background:rgba(100,116,139,.9)}
.cb-count{font-size:13px;font-weight:800;opacity:.85}
.cb-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px}
.cb-card{position:relative;border-radius:14px;padding:10px 10px 12px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);min-height:118px;display:grid;align-content:space-between;gap:6px;overflow:hidden;will-change:transform}
.cb-card.rank-1{background:linear-gradient(145deg,#fbbf24,#f59e0b 55%,#ea580c);border-color:#fde68a}
.cb-card.rank-2{background:linear-gradient(145deg,#e2e8f0,#94a3b8 60%,#64748b);border-color:#f1f5f9;color:#0f172a}
.cb-card.rank-3{background:linear-gradient(145deg,#fdba74,#d97706 60%,#92400e);border-color:#fed7aa}
.cb-card.rank-1::after{content:"";position:absolute;inset:-60% -40%;background:linear-gradient(115deg,transparent 40%,rgba(255,255,255,.45) 50%,transparent 60%);animation:cbShine 3.2s ease-in-out infinite;pointer-events:none}
.cb-card.is-finished{border-color:#86efac;box-shadow:0 0 0 2px rgba(134,239,172,.45)}
.cb-rank{position:absolute;top:8px;right:8px;min-width:28px;height:28px;padding:0 6px;border-radius:999px;display:grid;place-items:center;font-size:13px;font-weight:950;background:rgba(0,0,0,.28)}
.cb-card.rank-1 .cb-rank,.cb-card.rank-2 .cb-rank,.cb-card.rank-3 .cb-rank{background:rgba(255,255,255,.55);color:#111827;font-size:15px}
.cb-who{display:flex;align-items:center;gap:8px;padding-right:34px;min-width:0}
.cb-av{width:34px;height:34px;border-radius:10px;object-fit:cover;background:rgba(0,0,0,.25);flex:none;display:grid;place-items:center;font-weight:900}
.cb-name{font-size:14px;font-weight:900;line-height:1.15;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.cb-xp{font-size:24px;font-weight:950;line-height:1}
.cb-xp small{font-size:12px;font-weight:800;opacity:.8;margin-left:3px}
.cb-bar{height:8px;border-radius:999px;background:rgba(0,0,0,.28);overflow:hidden}
.cb-bar i{display:block;height:100%;width:0;border-radius:999px;background:linear-gradient(90deg,#ef4444,#f87171);transition:width .8s cubic-bezier(.2,.8,.2,1)}
.cb-bar i.mid{background:linear-gradient(90deg,#f59e0b,#fbbf24)}
.cb-bar i.full{background:linear-gradient(90deg,#16a34a,#4ade80)}
.cb-meta{display:flex;justify-content:space-between;gap:8px;font-size:12px;font-weight:800;opacity:.95}
.cb-gain{position:absolute;left:10px;bottom:26px;font-size:15px;font-weight:950;color:#bbf7d0;text-shadow:0 2px 6px rgba(0,0,0,.45);animation:cbGain 1.6s ease-out forwards;pointer-events:none}
.cb-card.rank-2 .cb-gain{color:#166534;text-shadow:none}
.cb-card.moved-up{animation:cbUp 1.1s ease-out}
.cb-card.is-new{animation:cbNew .6s cubic-bezier(.2,.8,.2,1) both}
.cb-card.bump .cb-xp{animation:cbBump .6s ease-out}
.cb-kick{position:absolute;right:8px;top:40px;width:24px;height:24px;border-radius:50%;border:0;background:rgba(0,0,0,.4);color:#fff;font-size:11px;line-height:1;cursor:pointer;opacity:0;transition:opacity .15s,background .15s;z-index:4;display:grid;place-items:center}
.cb-card:hover .cb-kick,.cb-kick:focus-visible{opacity:1}.cb-kick:hover{background:#ef4444}
@media (hover:none){.cb-kick{opacity:.85}}
.cb-card.busy{opacity:.5;pointer-events:none}
.cb-empty{grid-column:1/-1;text-align:center;padding:18px;font-weight:800;opacity:.85}
@keyframes cbBlink{50%{opacity:.25}}
@keyframes cbShine{0%,60%{transform:translateX(-60%)}100%{transform:translateX(60%)}}
@keyframes cbGain{0%{opacity:0;transform:translateY(10px) scale(.8)}20%{opacity:1;transform:translateY(0) scale(1.15)}100%{opacity:0;transform:translateY(-26px) scale(1)}}
@keyframes cbUp{0%{box-shadow:0 0 0 0 rgba(74,222,128,.9)}100%{box-shadow:0 0 0 18px rgba(74,222,128,0)}}
@keyframes cbNew{from{opacity:0;transform:scale(.7)}to{opacity:1;transform:scale(1)}}
@keyframes cbBump{0%{transform:scale(1)}35%{transform:scale(1.35)}100%{transform:scale(1)}}
@media (max-width:1280px){.cb-grid{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media (max-width:900px){.cb-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:560px){.cb-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.cb-title{font-size:18px}}
@media (prefers-reduced-motion:reduce){.cb *,.cb-card{animation:none!important}.cb-bar i{transition:none}}
</style>

<section class="cb" id="cbBoard" aria-label="Canlı sıralama">
    <div class="cb-head">
        <h2 class="cb-title">🏆 Canlı Sıralama @if(($boardLive ?? true))<span class="cb-live">CANLI</span>@else<span class="cb-done">BİTTİ</span>@endif</h2>
        <span class="cb-count" id="cbCount"></span>
    </div>
    <div class="cb-grid" id="cbGrid"></div>
</section>

@push('scripts')
<script>
window.CompBoard = (() => {
    const grid = document.getElementById('cbGrid');
    const countEl = document.getElementById('cbCount');
    const storeKey = 'cbBoard:' + @json((string) ($boardKey ?? 'x'));
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const KICK_URL = @json($kickUrl ?? null);   // doluysa öğretmen kartın üstündeki ✕ ile öğrenciyi atabilir
    const CSRF = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
    const cards = new Map();   // student_user_id -> element
    const state = new Map();   // student_user_id -> { rank, xp }
    let firstPaint = true;

    function build() {
        const el = document.createElement('div');
        el.className = 'cb-card is-new';
        el.innerHTML = '<span class="cb-rank"></span>' +
            '<div class="cb-who"><span class="cb-av" data-av></span><div class="cb-name"></div></div>' +
            '<div class="cb-xp"><span data-xp>0</span><small>XP</small></div>' +
            '<div class="cb-bar"><i></i></div>' +
            '<div class="cb-meta"><span data-pct></span><span data-state></span></div>';
        if (KICK_URL) {
            const kb = document.createElement('button');
            kb.type = 'button'; kb.className = 'cb-kick'; kb.textContent = '✕'; kb.title = 'Öğrenciyi yarışmadan at';
            kb.addEventListener('click', async (ev) => {
                ev.stopPropagation();
                const name = el.querySelector('.cb-name')?.textContent || 'Bu öğrenci';
                const text = name + ' yarışmadan atılsın mı? Aynı odaya tekrar katılamaz.';
                const ok = window.AppDialog?.confirm ? await window.AppDialog.confirm(text) : window.confirm(text);
                if (!ok) return;
                el.classList.add('busy');
                try {
                    const res = await fetch(KICK_URL.replace('__UID__', String(el.dataset.uid)), { method: 'POST', credentials: 'same-origin', headers: { 'Accept': 'application/json', 'X-CSRF-TOKEN': CSRF, 'X-Requested-With': 'XMLHttpRequest' } });
                    const j = await res.json().catch(() => ({}));
                    if (!res.ok || !j.ok) { el.classList.remove('busy'); alert(j.error || 'Öğrenci atılamadı.'); return; }
                    el.remove(); cards.delete(Number(el.dataset.uid)); state.delete(Number(el.dataset.uid));
                } catch (e) { el.classList.remove('busy'); alert('Bağlantı sorunu, tekrar deneyin.'); }
            });
            el.appendChild(kb);
        }
        el.addEventListener('animationend', (e) => {
            if (e.target === el) el.classList.remove('is-new', 'moved-up');
        });
        return el;
    }

    function countUp(node, from, to) {
        if (reduceMotion || from === to) { node.textContent = String(to); return; }
        const start = performance.now();
        const dur = 700;
        const step = (now) => {
            const t = Math.min(1, (now - start) / dur);
            node.textContent = String(Math.round(from + (to - from) * (1 - Math.pow(1 - t, 3))));
            if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    }

    function setAvatar(box, url, name) {
        const cur = box.dataset.url || '';
        if (cur === (url || '')) return;
        box.dataset.url = url || '';
        box.replaceChildren();
        if (url) {
            const img = document.createElement('img');
            img.alt = '';
            img.src = url;
            img.style.width = '100%';
            img.style.height = '100%';
            img.style.borderRadius = 'inherit';
            box.appendChild(img);
        } else {
            box.textContent = (name || '?').trim().charAt(0).toUpperCase() || '?';
        }
    }

    function paint(rows, animate) {
        // FLIP: önce eski konumları kaydet
        const first = new Map();
        cards.forEach((el, id) => first.set(id, el.getBoundingClientRect()));

        const seen = new Set();
        rows.forEach((row) => {
            const id = Number(row.student_user_id);
            seen.add(id);
            let el = cards.get(id);
            const prev = state.get(id);
            if (!el) {
                el = build();
                cards.set(id, el);
                if (!animate) el.classList.remove('is-new');
            }
            el.dataset.uid = String(id);
            el.className = el.className.replace(/\brank-\d+\b/g, '').trim();
            if (row.rank <= 3) el.classList.add('rank-' + row.rank);
            el.classList.toggle('is-finished', !!row.finished);
            el.querySelector('.cb-rank').textContent = row.rank <= 3 ? ['🥇', '🥈', '🥉'][row.rank - 1] : '#' + row.rank;
            el.querySelector('.cb-name').textContent = row.name || 'Öğrenci';
            setAvatar(el.querySelector('[data-av]'), row.avatar_url, row.name);

            const pct = Math.max(0, Math.min(100, Number(row.progress_percent) || 0));
            const bar = el.querySelector('.cb-bar i');
            bar.style.width = pct + '%';
            bar.className = row.finished ? 'full' : (pct >= 50 ? 'mid' : '');
            el.querySelector('[data-pct]').textContent = '%' + Math.round(pct);
            el.querySelector('[data-state]').textContent = row.finished
                ? '✅' + (row.completed_seconds != null ? ' ' + row.completed_seconds + ' sn' : '')
                : '';

            const xp = Number(row.xp_earned) || 0;
            const xpNode = el.querySelector('[data-xp]');
            const oldXp = prev ? prev.xp : 0;
            if (animate && prev && xp > oldXp) {
                countUp(xpNode, oldXp, xp);
                el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
                const gain = document.createElement('span');
                gain.className = 'cb-gain';
                gain.textContent = '+' + (xp - oldXp);
                el.appendChild(gain);
                setTimeout(() => gain.remove(), 1700);
            } else {
                xpNode.textContent = String(xp);
            }
            if (animate && prev && row.rank < prev.rank) {
                el.classList.remove('moved-up'); void el.offsetWidth; el.classList.add('moved-up');
            }
            state.set(id, { rank: row.rank, xp: xp });
            grid.appendChild(el); // DOM sırası = sıralama
        });

        cards.forEach((el, id) => {
            if (!seen.has(id)) { el.remove(); cards.delete(id); state.delete(id); }
        });

        const empty = grid.querySelector('.cb-empty');
        if (!rows.length) {
            if (!empty) {
                const e = document.createElement('div');
                e.className = 'cb-empty';
                e.textContent = 'Henüz ilerleme verisi yok.';
                grid.appendChild(e);
            }
        } else if (empty) {
            empty.remove();
        }
        countEl.textContent = rows.length ? rows.length + ' öğrenci' : '';

        // FLIP: yeni konumlara kayma animasyonu
        if (animate && !reduceMotion) {
            cards.forEach((el, id) => {
                const a = first.get(id);
                if (!a) return;
                const b = el.getBoundingClientRect();
                const dx = a.left - b.left, dy = a.top - b.top;
                if (!dx && !dy) return;
                el.animate(
                    [{ transform: 'translate(' + dx + 'px,' + dy + 'px)', zIndex: 5 }, { transform: 'translate(0,0)', zIndex: 5 }],
                    { duration: 800, easing: 'cubic-bezier(.2,.8,.2,1)' }
                );
            });
        }
    }

    function render(rows) {
        if (!Array.isArray(rows)) return;
        const normalized = rows.map((r, i) => Object.assign({ progress_percent: 0, xp_earned: 0 }, r, { rank: i + 1 }));
        if (firstPaint) {
            firstPaint = false;
            paint(normalized, false);
        } else {
            paint(normalized, true);
        }
        try { sessionStorage.setItem(storeKey, JSON.stringify(normalized.length)); } catch (e) { /* kullanılamıyor */ }
    }

    render(@json($boardRows ?? []));
    return { render };
})();
</script>
@endpush
