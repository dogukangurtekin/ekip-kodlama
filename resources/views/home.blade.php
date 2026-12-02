@extends('layout.app')
@section('title', 'Giriş')
@section('head')
.hm{max-width:880px;margin:10px auto 0;text-align:center;color:#e2e8f0}
.hm h1{font-size:clamp(26px,5vw,42px);margin:8px 0;color:#fff}
.hm p.lead{color:#94a3b8;font-size:17px;max-width:620px;margin:0 auto 22px}
.hm-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;text-align:left}
.hm-card{background:linear-gradient(160deg,#1e2a44,#0f172a);border:1px solid rgba(56,189,248,.3);border-radius:20px;padding:22px;display:flex;flex-direction:column;gap:10px}
.hm-card h2{margin:0;color:#fff;font-size:22px}
.hm-card p{margin:0;color:#94a3b8;flex:1}
.hm-ico{font-size:40px}
.hm-card .btn{width:100%;font-size:17px}
.hm-foot{margin-top:22px;color:#64748b;font-size:13px}
@endsection
@section('content')
<div class="hm">
    <div style="font-size:54px">🤖</div>
    <h1>Canlı Ekip Kodlama</h1>
    <p class="lead">2-4 kişilik ekipler aynı haritada ayrı robotları programlar; robotlar birlikte çalışır. Hesap ve parola gerekmez.</p>
    <div class="hm-grid">
        <div class="hm-card">
            <div class="hm-ico">👩‍🏫</div>
            <h2>Öğretmen / Yönetici</h2>
            <p>Oyunu ayarla (bölüm aralığı, ekip büyüklüğü, süre), 4 haneli kodu al, öğrencileri lobide karşıla ve yarışmayı başlat.</p>
            <form method="POST" action="{{ route('teacher.start') }}" style="margin:0">@csrf
                <button class="btn btn-primary" type="submit" id="btnTeacher">{{ $user?->hasRole('teacher') ? 'Odalarıma git' : 'Öğretmen olarak başla' }}</button>
            </form>
        </div>
        <div class="hm-card">
            <div class="hm-ico">🧑‍🎓</div>
            <h2>Öğrenci</h2>
            <p>Öğretmenin verdiği kodu ve ad soyadını yaz; ekibinle birlikte kodlamaya katıl.</p>
            <a class="btn btn-primary" href="{{ route('public.competition.join') }}" id="btnStudent">Koda katıl</a>
        </div>
    </div>
    <div class="hm-foot">Bilisimkod.com · Algoritma Adaları Ekip Görevi</div>
</div>
@endsection
