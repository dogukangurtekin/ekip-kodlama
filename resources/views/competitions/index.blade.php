@extends('layout.app')
@section('title','Öğretmen Paneli')
@section('content')
@include('competitions._theme')
<div class="modal" id="compDeleteModal">
    <div class="modal-card">
        <div class="modal-head"><strong>Odayı Sil</strong></div>
        <p style="margin:0 0 14px;color:#475569;">Bu yarışma odasını kalıcı olarak silmek üzeresiniz. Tüm katılımcı kayıtları da birlikte silinecek.</p>
        <form method="POST" id="compDeleteForm" style="margin:0;display:flex;gap:8px;justify-content:flex-end;">
            @csrf
            @method('DELETE')
            <button type="button" class="btn" style="color:#0f172a;border-color:#cbd5e1" id="compDeleteCancel">Vazgeç</button>
            <button type="submit" class="btn btn-danger">Evet, Sil</button>
        </form>
    </div>
</div>
<div class="cx">
<div class="cx-hero">
    <div class="cx-hero-icon">🏁</div>
    <div>
        <h1>Öğretmen / Yönetici</h1>
        <p>Ekip görevini ayarla, oda kur. Öğrenciler 4 haneli kodla katılır, "Herkese Başlat" ile herkes aynı anda başlar.</p>
    </div>
    <div class="cx-chips"><span class="cx-chip">🏠 {{ $rooms->count() }} oda</span></div>
</div>

<div class="cx-grid">
    <div class="cx-panel">
        <h3>Yeni Ekip Yarışması Kur</h3>
        <form method="POST" action="{{ route('competitions.store') }}" id="compCreateForm">
            @csrf
            <div class="cx-row" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px">
                <label>Ekip büyüklüğü
                    <select class="form-control" name="team_size" id="teamSize">
                        @foreach([2, 3, 4] as $n)
                            <option value="{{ $n }}" @selected((int) old('team_size', 2) === $n)>{{ $n }} kişi ({{ \App\Support\TeamLevelCatalog::countFor($n) }} bölüm)</option>
                        @endforeach
                    </select>
                </label>
                <label>Ekipler
                    <select class="form-control" name="team_assign">
                        <option value="auto" @selected(old('team_assign', 'auto') === 'auto')>Otomatik kurulsun</option>
                        <option value="manual" @selected(old('team_assign') === 'manual')>Ben kuracağım</option>
                    </select>
                </label>
                <label>Arkadaşın kodu
                    <select class="form-control" name="code_visibility">
                        <option value="after_run" @selected(old('code_visibility', 'after_run') === 'after_run')>Çalıştırmadan sonra görünsün</option>
                        <option value="hidden" @selected(old('code_visibility') === 'hidden')>Hep gizli</option>
                        <option value="live" @selected(old('code_visibility') === 'live')>Yazarken görünsün</option>
                    </select>
                </label>
            </div>
            <div class="cx-row">
                <label>Bölüm Aralığı</label>
                <div style="display:flex;gap:8px;align-items:center">
                    <input class="form-control" type="number" name="level_from" min="1" value="{{ old('level_from', 1) }}" required style="margin:0">
                    <span>—</span>
                    <input class="form-control" type="number" name="level_to" min="1" value="{{ old('level_to', 5) }}" required style="margin:0">
                </div>
            </div>
            <div class="cx-row">
                <label>Süre (dakika)</label>
                <input class="form-control" type="number" name="duration_minutes" min="1" max="120" value="{{ old('duration_minutes', 10) }}" required>
            </div>
            @if($errors->any())
                <div class="cx-err">{{ $errors->first() }}</div>
            @endif
            <button class="btn btn-primary" type="submit" style="width:100%;font-size:16px" id="btnCreateRoom">🚀 Oda Oluştur ve Kod Üret</button>
        </form>
        <p style="font-size:13px">Öğretmen kimliği bu tarayıcıda saklanır. Başka cihazdan odalarına dönmek için <a href="{{ $recoverUrl }}" style="color:#feca57">yönetici kurtarma bağlantını</a> kaydet (bağlantıyı kimseyle paylaşma).</p>
    </div>

    <div class="cx-panel light">
        <h3 style="margin:0 0 12px">Odalarım</h3>
        <div class="cx-table-scroll">
            <table>
                <thead><tr><th>Ekip</th><th>Kod</th><th>Durum</th><th>İşlem</th></tr></thead>
                <tbody>
                @forelse($rooms as $room)
                    <tr>
                        <td>{{ (int) $room->team_size }} kişilik · {{ $room->level_from }}–{{ $room->level_to }}</td>
                        <td><span class="code">{{ $room->join_code }}</span></td>
                        <td>
                            @if($room->status === 'lobby') <span class="tag lobby">Lobide</span>
                            @elseif($room->status === 'live') <span class="tag live">● Canlı</span>
                            @else <span class="tag done">Bitti</span>
                            @endif
                        </td>
                        <td style="display:flex;gap:6px;flex-wrap:wrap">
                            <a class="btn" href="{{ route('competitions.room.show', $room) }}">Odaya Git</a>
                            @if($room->status !== 'lobby')<a class="btn" href="{{ route('competitions.room.report', $room) }}">📊 Rapor</a>@endif
                            <button type="button" class="btn btn-danger comp-delete-trigger" data-delete-url="{{ route('competitions.room.destroy', $room) }}">Sil</button>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="4">Henüz oda yok.</td></tr>
                @endforelse
                </tbody>
            </table>
        </div>
    </div>
</div>
</div>
@push('scripts')
<script>
(() => {
    const modal = document.getElementById('compDeleteModal');
    const form = document.getElementById('compDeleteForm');
    document.querySelectorAll('.comp-delete-trigger').forEach((b) => b.addEventListener('click', () => { form.action = b.dataset.deleteUrl; modal.classList.add('open'); }));
    document.getElementById('compDeleteCancel')?.addEventListener('click', () => modal.classList.remove('open'));
    modal?.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('open'); });
})();
</script>
@endpush
@endsection
