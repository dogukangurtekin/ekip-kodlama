@extends('layout.app')
@section('title', 'Koda Katıl')
@section('head')
body{background:#F7F6F2;color:#16182B}
.app-top{color:#16182B;border-bottom:2px solid #16182B;margin-bottom:18px;padding:6px 2px 12px}
.app-top small{color:#585A72;font-family:Consolas,"Courier New",monospace}
.jn{max-width:480px;margin:10px auto;background:#fff;border:2px solid #16182B;border-radius:16px;padding:26px 22px 22px;color:#16182B;box-shadow:6px 6px 0 #16182B;position:relative}
.jn:before{content:"";position:absolute;top:-2px;left:26px;width:46px;height:14px;background:#CDF5C9;border:2px solid #16182B;border-top:0;border-radius:0 0 10px 10px}
.jn .tag{font:700 12px Consolas,"Courier New",monospace;color:#585A72;text-transform:uppercase;letter-spacing:.06em}
.jn h1{margin:6px 0 6px;font-size:26px}
.jn p{color:#585A72;margin:0 0 14px}
.jn label{display:block;font:700 13px Consolas,"Courier New",monospace;color:#585A72;margin:14px 0 6px;text-transform:uppercase;letter-spacing:.04em}
.jn .form-control{background:#F7F6F2;color:#16182B;border:2px solid #16182B;border-radius:10px;padding:11px 12px;font-size:16px}
.jn .form-control:focus{outline:3px solid #BFB2FF;outline-offset:1px}
.jn .code-in{text-transform:uppercase;letter-spacing:.4em;text-align:center;font-size:30px;font-weight:900;font-family:Consolas,"Courier New",monospace;background:#1B1D33;color:#FFD84D}
.jn .err{background:#FFE1E1;border:2px solid #16182B;color:#7F1D1D;border-radius:10px;padding:10px 12px;margin-bottom:12px;font-weight:700}
.jn .jn-btn{display:flex;align-items:center;justify-content:center;width:100%;margin-top:18px;min-height:50px;border-radius:10px;border:2px solid #16182B;background:#5B3DF5;color:#fff;font:800 17px system-ui,sans-serif;cursor:pointer;box-shadow:3px 3px 0 #16182B}
.jn .jn-btn:hover{transform:translate(1px,1px);box-shadow:2px 2px 0 #16182B}
.jn-back{display:block;text-align:center;margin-top:14px;color:#585A72;font-weight:700;text-decoration:none}
@endsection
@section('content')
<div class="jn">
    <span class="tag">&lt;öğrenci/&gt;</span>
    <h1>Koda katıl</h1>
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
        <button class="jn-btn" type="submit" id="btnJoin">Katıl →</button>
    </form>
    <a class="jn-back" href="{{ route('home') }}">← Ana sayfa</a>
</div>
@endsection
