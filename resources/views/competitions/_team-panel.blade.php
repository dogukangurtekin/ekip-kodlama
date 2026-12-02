{{-- Ekip Görevi: öğretmen ekip paneli (lobide ekip kurma, canlıda ekip kartları). Durum TeamCompetitionController@teacherState'ten yoklanır. --}}
<style>
    .tp-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; margin-top: 10px; }
    .tp-card { background: #fff; color: #0f172a; border-radius: 14px; padding: 12px; border: 3px solid transparent; box-shadow: 0 2px 10px #0f172a14; }
    .tp-card.stuck { border-color: #f59e0b; background: #fffbeb; }
    .tp-card.done { border-color: #16a34a; }
    .tp-head { display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-bottom: 6px; }
    .tp-head b { font-size: 17px; }
    .tp-stars { color: #f59e0b; letter-spacing: 1px; }
    .tp-bar { height: 8px; background: #e2e8f0; border-radius: 6px; overflow: hidden; margin: 6px 0; }
    .tp-bar i { display: block; height: 100%; background: #0d9488; }
    .tp-mem { display: flex; align-items: center; gap: 6px; font-size: 14px; padding: 3px 0; }
    .tp-dot { width: 22px; height: 22px; border-radius: 50%; color: #fff; font-weight: 800; font-size: 12px; display: inline-flex; align-items: center; justify-content: center; flex: none; }
    .tp-mem.off { opacity: .55; }
    .tp-mem select { margin-left: auto; padding: 2px 4px; border-radius: 6px; border: 1px solid #cbd5e1; font-size: 13px; }
    .tp-meta { color: #475569; font-size: 13px; }
    .tp-hint { display: flex; gap: 6px; margin-top: 8px; }
    .tp-hint input { flex: 1; min-width: 0; padding: 6px 8px; border-radius: 8px; border: 1px solid #cbd5e1; }
    .tp-hint button, .tp-actions button { border-radius: 8px; border: 1px solid #cbd5e1; background: #f8fafc; padding: 6px 10px; cursor: pointer; font-weight: 700; }
    .tp-actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
    .tp-unassigned { margin-top: 10px; background: #fff7ed; color: #7c2d12; border-radius: 12px; padding: 10px; }
    .tp-err { color: #b91c1c; font-weight: 700; }
</style>
<div class="cx-panel" id="teamPanel" aria-live="polite">
    <div class="tp-actions">
        <h3 style="margin:0">🤝 Ekipler <small style="font-weight:500;opacity:.8">({{ (int) $room->team_size }} kişilik · arkadaşın kodu: {{ ['hidden' => 'gizli', 'after_run' => 'çalıştırmadan sonra', 'live' => 'yazarken'][$room->code_visibility] ?? $room->code_visibility }})</small></h3>
        <span style="flex:1"></span>
        <button type="button" id="tpShuffle" title="Ekipleri rastgele yeniden kur">🔀 Karıştır</button>
    </div>
    @if($errors->has('launch'))<p class="tp-err">{{ $errors->first('launch') }}</p>@endif
    <p id="tpError" class="tp-err" hidden></p>
    <div class="tp-grid" id="tpGrid"><p>Ekipler yükleniyor…</p></div>
    <div class="tp-unassigned" id="tpUnassigned" hidden></div>
</div>
<script>
(() => {
    const COLORS = ['#2563eb', '#db2777', '#16a34a', '#d97706'];
    const urls = {
        state: @json(route('competitions.team.state', $room)),
        assign: @json(route('competitions.team.assign', $room)),
        shuffle: @json(route('competitions.team.shuffle', $room)),
        hint: @json(route('competitions.team.hint', $room)),
    };
    const csrf = @json(csrf_token());
    const grid = document.getElementById('tpGrid'), un = document.getElementById('tpUnassigned'), errEl = document.getElementById('tpError');
    let last = null, busy = false;
    const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const stars = (n) => '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n));
    async function call(method, url, body) {
        const r = await fetch(url, { method, headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf }, body: body ? JSON.stringify(body) : undefined });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) { errEl.textContent = j.error || j.message || 'İşlem yapılamadı.'; errEl.hidden = false; setTimeout(() => { errEl.hidden = true; }, 5000); }
        return j;
    }
    function teamOptions(current, count) {
        let o = '<option value="">Ekipsiz</option>';
        for (let t = 1; t <= count + 1; t++) o += `<option value="${t}" ${t === current ? 'selected' : ''}>${t}. ekip${t === count + 1 ? ' (yeni)' : ''}</option>`;
        return o;
    }
    function render(d) {
        last = d;
        const count = d.teams.reduce((m, t) => Math.max(m, t.team_no), 0);
        if (!d.teams.length) grid.innerHTML = '<p>Öğrenciler katıldıkça ekipler burada kurulur.</p>';
        else grid.innerHTML = d.teams.map((t, rank) => {
            const pct = t.level_count ? Math.round(t.levels_done / t.level_count * 100) : 0;
            const done = t.levels_done >= t.level_count && t.level_count > 0;
            const lr = t.last_run ? (t.last_run.success ? `✅ ${t.last_run.level_index + 1}. bölüm ${stars(t.last_run.stars)} · ${t.last_run.ticks} adım` : `❌ ${t.last_run.level_index + 1}. bölüm denemesi · ${t.last_run.collisions} çarpışma`) : 'Henüz çalıştırma yok';
            return `<div class="tp-card ${t.stuck ? 'stuck' : ''} ${done ? 'done' : ''}">
                <div class="tp-head"><b>${d.status === 'lobby' ? '' : (rank + 1) + '. sıra · '}${t.team_no}. Ekip</b><span class="tp-stars" title="Toplam yıldız">${'★'.repeat(t.stars_total)}</span></div>
                <div class="tp-meta">${t.levels_done} / ${t.level_count} bölüm · ${t.runs_total} deneme · ${t.collisions_total} çarpışma · üye başı ${t.xp_per_member} XP</div>
                <div class="tp-bar"><i style="width:${pct}%"></i></div>
                ${t.members.map((m) => `<div class="tp-mem ${m.active || d.status === 'lobby' ? '' : 'off'}"><span class="tp-dot" style="background:${COLORS[m.slot] || '#64748b'}">${m.slot + 1}</span>${esc(m.name)}${m.active || d.status === 'lobby' ? '' : ' 🔌'}<small class="tp-meta">&nbsp;${m.edits} düzenleme</small>
                    <select data-pid="${m.participant_id}" aria-label="${esc(m.name)} ekibi">${teamOptions(t.team_no, count)}</select></div>`).join('')}
                ${t.members.length < 2 ? '<div class="tp-err" style="margin-top:6px">⚠ Tek kişilik ekip oynayamaz: bu öğrenciyi başka bir ekibe taşıyın.</div>' : ''}
                <div class="tp-meta" style="margin-top:6px">${t.stuck ? '⚠ Bu ekip takılmış görünüyor. ' : ''}${lr}</div>
                ${d.status === 'live' ? `<form class="tp-hint" data-team="${t.team_no}"><input maxlength="200" placeholder="Ekibe ipucu gönder…" aria-label="${t.team_no}. ekibe ipucu"><button type="submit">Gönder</button></form>` : ''}
            </div>`;
        }).join('');
        if (d.unassigned.length) {
            un.hidden = false;
            // Yedek öğrenci bir ekibe eklenebilir ya da (çalışmaya başlamış ekipte) bir üyenin YERİNE geçebilir: slotu ve programı devralır.
            const replaceOpts = d.teams.map((t) => t.members.map((m) => `<option value="r:${m.participant_id}">↔ ${esc(m.name)} yerine (${t.team_no}. ekip${m.active ? '' : ', bağlantısı yok'})</option>`).join('')).join('');
            un.innerHTML = '<b>Ekipsiz öğrenciler</b> (sonradan katılanlar yedek olarak bekler): ' + d.unassigned.map((m) => `<span class="tp-mem" style="display:inline-flex;margin-right:10px">${esc(m.name)} <select data-pid="${m.participant_id}" aria-label="${esc(m.name)} ekibi">${teamOptions(null, count)}${d.status === 'live' ? '<optgroup label="Yerine koy">' + replaceOpts + '</optgroup>' : ''}</select></span>`).join('');
        } else un.hidden = true;
    }
    async function poll() {
        if (busy || document.hidden) return;
        try { const r = await fetch(urls.state, { headers: { Accept: 'application/json' } }); if (r.ok) render(await r.json()); } catch (e) { /* tekrar denenecek */ }
    }
    document.getElementById('teamPanel').addEventListener('change', async (e) => {
        const sel = e.target.closest('select[data-pid]'); if (!sel || !last) return;
        busy = true;
        // Tüm atamalar gönderilir; değişen öğrenci yeni ekibine taşınır.
        const assignments = [];
        last.teams.forEach((t) => t.members.forEach((m) => assignments.push({ participant_id: m.participant_id, team_no: t.team_no })));
        last.unassigned.forEach((m) => assignments.push({ participant_id: m.participant_id, team_no: null }));
        const pid = Number(sel.dataset.pid);
        if (sel.value.startsWith('r:')) {
            // Yerine koy: yeni öğrenci, çıkan üyenin dizideki (slot) yerini alır; çıkan üye ekipsiz kalır.
            const outId = Number(sel.value.slice(2));
            const iOut = assignments.findIndex((x) => x.participant_id === outId);
            const iNew = assignments.findIndex((x) => x.participant_id === pid);
            if (iOut < 0 || iNew < 0 || !(await window.AppDialog.confirm('Yerine koyulan öğrenci ekipten çıkıp yedeğe geçecek. Devam edilsin mi?'))) { busy = false; poll(); return; }
            const team = assignments[iOut].team_no;
            assignments.splice(iNew, 1);
            const at = assignments.findIndex((x) => x.participant_id === outId);
            assignments.splice(at, 1, { participant_id: pid, team_no: team });
            assignments.push({ participant_id: outId, team_no: null });
        } else {
            const a = assignments.find((x) => x.participant_id === pid); if (a) a.team_no = sel.value ? Number(sel.value) : null;
        }
        const j = await call('POST', urls.assign, { assignments });
        busy = false;
        if (j.ok) render(Object.assign({}, last, { teams: j.teams, unassigned: j.unassigned })); else poll();
    });
    document.getElementById('teamPanel').addEventListener('submit', async (e) => {
        const f = e.target.closest('form.tp-hint'); if (!f) return;
        e.preventDefault();
        const input = f.querySelector('input'); const text = input.value.trim(); if (!text) return;
        const j = await call('POST', urls.hint, { team_no: Number(f.dataset.team), text });
        if (j.ok) { input.value = ''; input.placeholder = 'Gönderildi ✓'; }
    });
    document.getElementById('tpShuffle').addEventListener('click', async () => {
        if (!(await window.AppDialog.confirm('Ekipler rastgele yeniden kurulsun mu?'))) return;
        const j = await call('POST', urls.shuffle);
        if (j.ok) render(Object.assign({}, last || { status: 'lobby' }, { teams: j.teams, unassigned: j.unassigned }));
    });
    poll();
    setInterval(poll, 3000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
})();
</script>
