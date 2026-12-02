@extends('layout.app')
@section('title','Yarışma Odası')
@section('content')
@include('competitions._theme')
@php($kickUrl = str_replace('/at/0', '/at/__UID__', route('competitions.room.kick', [$room, 0])))
<div class="modal" id="compDeleteModal">
    <div class="modal-card">
        <div class="modal-head"><strong>Odayı Sil</strong></div>
        <p style="margin:0 0 14px;color:#475569;">Bu yarışma odasını kalıcı olarak silmek üzeresiniz. Tüm katılımcı kayıtları da birlikte silinecek. Bu işlem geri alınamaz.</p>
        <form method="POST" action="{{ route('competitions.room.destroy', $room) }}" style="margin:0;display:flex;gap:8px;justify-content:flex-end;">
            @csrf
            @method('DELETE')
            <button type="button" class="btn" id="compDeleteCancel">Vazgeç</button>
            <button type="submit" class="btn btn-danger">Evet, Sil</button>
        </form>
    </div>
</div>
<div class="cx">
<div class="cx-hero">
    <div class="cx-hero-icon">🏆</div>
    <div>
        <h1>{{ $room->game_name }}</h1>
        <p>{{ $room->isTeam() ? '🤝 Ekip Görevi ('.(int) $room->team_size.' kişilik) · Ekip bölümü' : 'Seviye' }} {{ $room->level_from }}–{{ $room->level_to }} · Süre {{ (int) ($room->duration_seconds / 60) }} dk · @if($room->is_open)<b>Kodsuz oda</b>@else Kod <b class="code">{{ $room->join_code }}</b>@endif @if($room->is_public)· <b>🌐 Herkese açık</b>@endif</p>
    </div>
    <div class="cx-chips">
        @if($room->status === 'lobby')<span class="cx-chip lobby" id="compStatusChip">⏳ Lobide</span>
        @elseif($room->status === 'live')<span class="cx-chip live" id="compStatusChip">● Canlı</span>
        @else<span class="cx-chip done" id="compStatusChip">🏁 Bitti</span>@endif
        <span class="cx-chip">👥 <span id="compChipCount">{{ $room->participants()->count() }}</span></span>
        @if($room->status !== 'lobby')<a class="cx-chip" href="{{ route('competitions.room.report', $room) }}" style="text-decoration:none">📊 Rapor</a>@endif
    </div>
</div>

@if($room->status === 'lobby')
<div class="cx-stage">
    <div class="cx-card cx-code-card">
        @if($room->is_open)
            <h3>Kodsuz Oda</h3>
            <div class="cx-keys" aria-label="Kodsuz oda"><span class="cx-key">🚀</span></div>
            <p class="cx-code-hint">Giriş yapan öğrencilerin ekranının sağ altında <b>Canlı Yarışmaya Katıl</b> bildirimi görünür; tek tıkla lobiye katılırlar.</p>
        @else
            <h3>Katılım Kodu</h3>
            <div class="cx-keys cx-keys-xl" aria-label="{{ $room->join_code }}">
                @foreach(str_split($room->join_code) as $ch)<span class="cx-key">{{ $ch }}</span>@endforeach
            </div>
            @if($room->is_public)
                <p class="cx-code-hint">🌐 <b>Hesap yok.</b> Öğrenciler <b>{{ preg_replace('#^https?://#', '', route('public.competition.join')) }}</b> adresine girip bu kodu ve ad soyadlarını yazarak katılır.</p>
            @endif
        @endif
        <div class="cx-toolbar">
            <form method="POST" action="{{ route('competitions.room.launch', $room) }}" style="margin:0">
                @csrf
                <button class="btn btn-start" type="submit">▶ Herkese Başlat</button>
            </form>
            <button type="button" class="btn btn-danger comp-delete-trigger">🗑 Odayı Sil</button>
        </div>
    </div>
    <div class="cx-card">
        <div class="cx-people-head">
            <div>
                <h3>Lobideki Öğrenciler</h3>
                <div class="cx-people-count"><span id="compLobbyJoined">{{ $room->participants()->count() }}</span><small>öğrenci hazır</small></div>
            </div>
        </div>
        <div class="cx-people" id="compLobbyChips">
            @forelse($rows as $row)
                <button type="button" class="lq-participant-chip cx-pchip" data-uid="{{ $row['student_user_id'] }}" title="Tıkla: {{ $row['name'] }} adlı öğrenciyi odadan at"><span class="pc-name">{{ $row['name'] }}</span><span class="pc-x" aria-hidden="true">✕</span></button>
            @empty
                <span class="lq-participant-empty">Henüz katılan öğrenci yok.</span>
            @endforelse
        </div>
        <p class="cx-people-hint">Bir öğrencinin ismine tıklayarak onu odadan atabilirsiniz (aynı odaya tekrar katılamaz).</p>
    </div>
</div>
@if($room->isTeam())
    @include('competitions._team-panel', ['room' => $room])
@endif
@else
<div class="cx-panel">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap">
        <div>
            <p style="margin:0;font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase">Durum: <span id="compStatusText" style="color:#fff">{{ $room->status === 'live' ? 'Canlı' : 'Bitti' }}</span></p>
            @if($room->status === 'live')
                <span class="comp-big-clock"><span id="compCountdown">--</span> sn</span>
            @endif
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
            @if($room->status === 'live')
            <form method="POST" action="{{ route('competitions.room.finish', $room) }}" style="margin:0">@csrf<button class="btn btn-danger" type="submit">⏹ Yarışmayı Bitir</button></form>
            @endif
            <a class="btn" href="{{ route('competitions.index') }}">← Canlı Yarışmalar</a>
            <button type="button" class="btn btn-danger comp-delete-trigger">🗑 Odayı Sil</button>
        </div>
    </div>
    @if($room->status === 'live')
        <div class="comp-timer-bar"><div class="comp-timer-fill" id="compTimerFill"></div></div>
    @endif
</div>

@if($room->isTeam())
    @include('competitions._team-panel', ['room' => $room])
@endif
@include('competitions._board', ['boardRows' => $rows, 'boardKey' => $room->id, 'boardLive' => $room->status === 'live', 'kickUrl' => $kickUrl])
@endif
</div>

@push('scripts')
@if(in_array($room->status, ['lobby', 'live'], true))
@endif
<script>
(() => {
    window.__COMPETITION_ROOM_ID__ = {{ $room->id }};
    const deleteModal = document.getElementById('compDeleteModal');
    const deleteCancel = document.getElementById('compDeleteCancel');
    document.querySelectorAll('.comp-delete-trigger').forEach((btn) => {
        btn.addEventListener('click', () => deleteModal?.classList.add('open'));
    });
    deleteCancel?.addEventListener('click', () => deleteModal?.classList.remove('open'));
    deleteModal?.addEventListener('click', (e) => { if (e.target === deleteModal) deleteModal.classList.remove('open'); });

    const status = @json($room->status);
    if (status === 'finished') return;

    const lobbyChipsEl = document.getElementById('compLobbyChips');
    const KICK_URL = @json($kickUrl);
    const CSRF = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
    async function kickStudent(uid, name, chip) {
        const text = (name || 'Bu öğrenci') + ' odadan atılsın mı? Aynı odaya tekrar katılamaz.';
        const ok = window.AppDialog?.confirm ? await window.AppDialog.confirm(text) : window.confirm(text);
        if (!ok) return;
        if (chip) chip.classList.add('busy');
        try {
            const res = await fetch(KICK_URL.replace('__UID__', String(uid)), {
                method: 'POST', credentials: 'same-origin',
                headers: { 'Accept': 'application/json', 'X-CSRF-TOKEN': CSRF, 'X-Requested-With': 'XMLHttpRequest' },
            });
            const j = await res.json().catch(() => ({}));
            if (!res.ok || !j.ok) { if (chip) chip.classList.remove('busy'); alert(j.error || 'Öğrenci atılamadı.'); return; }
            if (chip) chip.remove();
            poll();
        } catch (e) { if (chip) chip.classList.remove('busy'); alert('Bağlantı sorunu, tekrar deneyin.'); }
    }
    function makeChip(row) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'lq-participant-chip cx-pchip';
        chip.dataset.uid = String(row.student_user_id);
        chip.title = 'Tıkla: ' + (row.name || 'öğrenci') + ' adlı öğrenciyi odadan at';
        const nm = document.createElement('span'); nm.className = 'pc-name'; nm.textContent = row.name || 'Öğrenci';
        const x = document.createElement('span'); x.className = 'pc-x'; x.setAttribute('aria-hidden', 'true'); x.textContent = '✕';
        chip.appendChild(nm); chip.appendChild(x);
        return chip;
    }
    function renderLobbyChips(rows) {
        if (!lobbyChipsEl) return;
        lobbyChipsEl.replaceChildren();
        if (!rows.length) {
            const empty = document.createElement('span');
            empty.className = 'lq-participant-empty';
            empty.textContent = 'Henüz katılan öğrenci yok.';
            lobbyChipsEl.appendChild(empty);
            return;
        }
        rows.forEach((row) => lobbyChipsEl.appendChild(makeChip(row)));
    }
    lobbyChipsEl?.addEventListener('click', (e) => {
        const chip = e.target.closest('.cx-pchip');
        if (!chip) return;
        kickStudent(chip.dataset.uid, chip.querySelector('.pc-name')?.textContent || '', chip);
    });

    const statusUrl = @json(route('competitions.room.status', $room));
    let endsAtMs = {{ (int) ($room->ends_at_ms ?? 0) }};
    let clockOffsetMs = 0;

    const countdownEl = document.getElementById('compCountdown');
    const timerFillEl = document.getElementById('compTimerFill');
    const lobbyJoinedEl = document.getElementById('compLobbyJoined');
    const joinedCountEl = document.getElementById('compJoinedCount');
    const statusTextEl = document.getElementById('compStatusText');
    const durationMs = {{ (int) $room->duration_seconds * 1000 }};

    function tickClock() {
        if (!countdownEl || !endsAtMs) return;
        const nowMs = Date.now() + clockOffsetMs;
        const leftMs = Math.max(0, endsAtMs - nowMs);
        const leftSec = Math.ceil(leftMs / 1000);
        countdownEl.textContent = String(leftSec);
        if (timerFillEl) {
            const pct = durationMs > 0 ? Math.max(0, Math.min(100, (leftMs / durationMs) * 100)) : 0;
            timerFillEl.style.width = pct + '%';
            timerFillEl.classList.toggle('warn', leftSec <= 15);
        }
    }
    setInterval(tickClock, 250);
    tickClock();

    async function poll() {
        if (document.hidden) return;   // arka plandaki sekme sunucuyu yormasın
        try {
            const res = await fetch(statusUrl, { headers: { 'Accept': 'application/json' } });
            if (!res.ok) return;
            const data = await res.json();
            clockOffsetMs = data.server_now_ms - Date.now();

            if (lobbyJoinedEl) lobbyJoinedEl.textContent = String(data.joined ?? 0);
            if (joinedCountEl) joinedCountEl.textContent = `(${data.joined ?? 0} katılımcı)`;
            const chipCountEl = document.getElementById('compChipCount');
            if (chipCountEl) chipCountEl.textContent = String(data.joined ?? 0);

            if (data.status === 'finished' && status !== 'finished') {
                window.location.reload();
                return;
            }
            endsAtMs = data.ends_at_ms || endsAtMs;
            if (Array.isArray(data.rows)) { if (status === 'lobby') renderLobbyChips(data.rows); else if (window.CompBoard) window.CompBoard.render(data.rows); }
        } catch (e) { /* bir sonraki denemede tekrar denenecek */ }
    }
    poll();
    setInterval(poll, status === 'lobby' ? 3000 : 2500);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
})();
</script>
@endpush
@endsection
