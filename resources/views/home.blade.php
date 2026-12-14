@extends('layout.app')
@section('title', 'Giriş')
@section('head')
body{background:#F7F6F2;color:#16182B}
.app-top{color:#16182B;border-bottom:2px solid #16182B;margin-bottom:18px;padding:6px 2px 12px}
.app-top small{color:#585A72;font-family:Consolas,"Courier New",monospace}
.hm{--ink:#16182B;--mut:#585A72;--pri:#5B3DF5;--line:#E4E1D8;color:var(--ink)}
.hm *{box-sizing:border-box}
.hm-hero{display:grid;grid-template-columns:1.05fr .95fr;gap:26px;align-items:center;padding:10px 0 26px}
.hm-tag{display:inline-flex;gap:8px;align-items:center;font:700 12px Consolas,"Courier New",monospace;letter-spacing:.06em;text-transform:uppercase;background:#fff;border:2px solid var(--ink);border-radius:8px;padding:5px 10px;box-shadow:3px 3px 0 var(--ink)}
.hm-brand{display:flex;flex-wrap:wrap;align-items:center;gap:12px}
.hm-brand img{display:block;width:150px;height:auto}
.hm h1{font-size:clamp(30px,5.2vw,50px);line-height:1.08;margin:16px 0 12px;letter-spacing:-.02em}
.hm h1 mark{background:#FFD84D;color:var(--ink);padding:0 8px;border-radius:6px}
.hm .lead{font-size:18px;color:var(--mut);margin:0 0 18px;max-width:520px}
.hm-chips{display:flex;flex-wrap:wrap;gap:8px}
.hm-chip{font:700 13px Consolas,"Courier New",monospace;padding:6px 10px;border-radius:8px;border:2px solid var(--ink);color:var(--ink)}
.c-mv{background:#BFE3FF}.c-tn{background:#FFD0E4}.c-lp{background:#CDF5C9}.c-if{background:#FFE7A8}
.ed{background:#1B1D33;border:2px solid var(--ink);border-radius:14px;box-shadow:6px 6px 0 var(--ink);overflow:hidden}
.ed-bar{display:flex;align-items:center;gap:6px;padding:9px 12px;background:#26294A;color:#B9BCE0;font:600 12px Consolas,"Courier New",monospace}
.ed-bar i{width:11px;height:11px;border-radius:50%;display:inline-block}
.ed-bar span{margin-left:8px}
.ed pre{margin:0;padding:14px 16px;font:600 14.5px/1.7 Consolas,"Courier New",monospace;color:#E8E9FF;overflow:auto}
.ed .ln{color:#6A6E9A;margin-right:14px;user-select:none}
.ed .k{color:#FF9EC8}.ed .f{color:#8EE0FF}.ed .n{color:#FFD84D}.ed .c{color:#7F86B8}
.ed-map{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;padding:12px 14px 14px;background:#232645;border-top:2px dashed #3B3F73}
.ed-map div{aspect-ratio:1;border-radius:6px;background:#2F335E;display:flex;align-items:center;justify-content:center;font-size:15px}
.ed-map .p{background:#5B3DF5}.ed-map .w{background:#14162B}.ed-map .g{background:#22C55E}
.hm-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:18px;margin-bottom:26px}
.hm-card{background:#fff;border:2px solid var(--ink);border-radius:16px;padding:22px 20px 20px;position:relative;box-shadow:5px 5px 0 var(--ink);display:flex;flex-direction:column;gap:10px}
.hm-card:before{content:"";position:absolute;top:-2px;left:26px;width:46px;height:14px;background:var(--bc);border:2px solid var(--ink);border-top:0;border-radius:0 0 10px 10px}
.hm-card.t{--bc:#BFE3FF}.hm-card.s{--bc:#CDF5C9}
.hm-card h2{margin:6px 0 0;font-size:22px}
.hm-card p{margin:0;color:var(--mut);flex:1}
.hm-card .role{font:700 12px Consolas,"Courier New",monospace;color:var(--mut);text-transform:uppercase;letter-spacing:.06em}
.hm-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:48px;padding:10px 16px;border-radius:10px;border:2px solid var(--ink);background:var(--pri);color:#fff;font:800 16px system-ui,sans-serif;cursor:pointer;text-decoration:none;box-shadow:3px 3px 0 var(--ink);transition:transform .08s,box-shadow .08s}
.hm-btn:hover{transform:translate(1px,1px);box-shadow:2px 2px 0 var(--ink)}
.hm-btn.alt{background:#FFD84D;color:var(--ink)}
.hm-steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:20px}
.hm-step{background:#fff;border:2px solid var(--line);border-radius:12px;padding:14px 14px 12px}
.hm-step b{display:inline-grid;place-items:center;width:28px;height:28px;border-radius:8px;background:var(--ink);color:#fff;font:800 14px Consolas,monospace;margin-bottom:8px}
.hm-step h3{margin:0 0 4px;font-size:16px}
.hm-step p{margin:0;color:var(--mut);font-size:14px}
.hm-foot{padding:14px 0 6px;color:var(--mut);font:600 13px Consolas,"Courier New",monospace;border-top:2px solid var(--ink)}
@media(max-width:820px){.hm-hero{grid-template-columns:1fr}}
@endsection
@section('content')
<div class="hm">
    <section class="hm-hero">
        <div>
            <div class="hm-brand">
                <img src="{{ asset('logo.png') }}" alt="Bilişim Kod" width="521" height="298">
                <span class="hm-tag">&lt;/&gt; Bilişim Kod · Ekip Görevi</span>
            </div>
            <h1>Birlikte <mark>kodla</mark>,<br>robotları hedefe ulaştır</h1>
            <p class="lead">2-4 kişilik ekipler aynı haritada ayrı robotları programlar. Komutları sıraya dizin, döngüleri kullanın, robotlar birlikte çalışsın. Hesap ve parola gerekmez.</p>
            <div class="hm-chips">
                <span class="hm-chip c-mv">ileri()</span>
                <span class="hm-chip c-tn">sagaDon()</span>
                <span class="hm-chip c-lp">tekrarla 3</span>
                <span class="hm-chip c-if">eğer engel varsa</span>
            </div>
        </div>
        <div class="ed" aria-hidden="true">
            <div class="ed-bar"><i style="background:#FF6B6B"></i><i style="background:#FFD84D"></i><i style="background:#4ADE80"></i><span>ekip-gorevi.py</span></div>
<pre><span class="ln">1</span><span class="c"># Robot A: bayrağa git</span>
<span class="ln">2</span><span class="k">for</span> adim <span class="k">in</span> <span class="f">range</span>(<span class="n">3</span>):
<span class="ln">3</span>    robot.<span class="f">ileri</span>()
<span class="ln">4</span>robot.<span class="f">sagaDon</span>()
<span class="ln">5</span><span class="k">if</span> robot.<span class="f">engel_var</span>():
<span class="ln">6</span>    robot.<span class="f">atla</span>()</pre>
            <div class="ed-map">
                @php($cells = [1=>'p',2=>'p',3=>'p',10=>'p',17=>'p',24=>'p',25=>'p',26=>'p',9=>'w',16=>'w',18=>'w',19=>'w',27=>'g'])
                @for($i = 0; $i < 35; $i++)
                    <div class="{{ $cells[$i] ?? '' }}">@if($i === 0)🤖@elseif($i === 27)🏁@endif</div>
                @endfor
            </div>
        </div>
    </section>

    <section class="hm-cards">
        <div class="hm-card t">
            <span class="role">Öğretmen</span>
            <h2>Ders odası kur</h2>
            <p>Bölüm aralığını, ekip büyüklüğünü ve süreyi ayarla; 4 haneli kodu al, öğrencileri lobide karşıla ve etkinliği başlat.</p>
            <form method="POST" action="{{ route('teacher.start') }}" style="margin:0">@csrf
                <button class="hm-btn" type="submit" id="btnTeacher">{{ $user?->hasRole('teacher') ? 'Odalarıma git' : 'Öğretmen olarak başla' }}</button>
            </form>
        </div>
        <div class="hm-card s">
            <span class="role">Öğrenci</span>
            <h2>Koda katıl</h2>
            <p>Öğretmeninin verdiği kodu ve ad soyadını yaz; ekibinle birlikte robotunu programlamaya başla.</p>
            <a class="hm-btn alt" href="{{ route('public.competition.join') }}" id="btnStudent">Koda katıl →</a>
        </div>
    </section>

    <section class="hm-steps">
        <div class="hm-step"><b>1</b><h3>Kodu gir</h3><p>Öğretmenin 4 haneli oda kodunu paylaşır.</p></div>
        <div class="hm-step"><b>2</b><h3>Ekibini bul</h3><p>Ekipler otomatik kurulur, herkesin bir robotu olur.</p></div>
        <div class="hm-step"><b>3</b><h3>Programla</h3><p>Komut bloklarını ve döngüleri sıraya diz.</p></div>
        <div class="hm-step"><b>4</b><h3>Birlikte çalıştır</h3><p>Robotlar aynı haritada hedefe birlikte ulaşır.</p></div>
    </section>

    <div class="hm-foot">Bilişim Kod · Algoritma Adaları Ekip Görevi</div>
</div>
@endsection
