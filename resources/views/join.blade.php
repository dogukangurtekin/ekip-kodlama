@extends('layout.app')
@section('title', 'Yarışmaya Katıl')
@section('head')
.jn{max-width:460px;margin:10px auto;background:linear-gradient(160deg,#1e2a44,#0f172a);border:1px solid rgba(56,189,248,.3);border-radius:20px;padding:22px;color:#e2e8f0}
.jn h1{margin:0 0 6px;color:#fff;font-size:24px}
.jn p{color:#94a3b8;margin:0 0 14px}
.jn label{display:block;font-weight:800;font-size:13px;color:#94a3b8;margin:12px 0 6px}
.jn .form-control{background:#0f172a;color:#fff;border-color:rgba(148,163,184,.4)}
.jn .code-in{text-transform:uppercase;letter-spacing:.4em;text-align:center;font-size:28px;font-weight:900;font-family:Consolas,monospace}
.jn .err{background:rgba(220,38,38,.18);border:1px solid rgba(248,113,113,.5);color:#fecaca;border-radius:10px;padding:10px 12px;margin-bottom:12px;font-weight:700}
.jn .btn{width:100%;margin-top:16px;font-size:17px}
@endsection
@section('content')
<div class="jn">
    <h1>🧑‍🎓 Yarışmaya Katıl</h1>
    @if($room)
        <p>Oda bulundu: <b>{{ $room->game_name }}</b>. Şimdi adını ve soyadını yaz.</p>
    @else
        <p>Öğretmeninin verdiği 4 haneli kodu yaz.</p>
    @endif
    @if($errors->any())<div class="err">{{ $errors->first() }}</div>@endif
    <form method="POST" action="{{ route('public.competition.join.post') }}" autocomplete="off">
        @csrf
        <label for="join_code">Katılım kodu</label>
        <input class="form-control code-in" id="join_code" name="join_code" maxlength="6" inputmode="text" autocapitalize="characters" required value="{{ old('join_code', $code) }}" @if(!$room) autofocus @endif>
        <label for="name">Ad Soyad</label>
        <input class="form-control" id="name" name="name" maxlength="40" required value="{{ old('name') }}" placeholder="Örn. Ayşe Yılmaz" @if($room) autofocus @endif>
        <button class="btn btn-primary" type="submit" id="btnJoin">Katıl</button>
    </form>
</div>
@endsection
