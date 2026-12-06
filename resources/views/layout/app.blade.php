<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="csrf-token" content="{{ csrf_token() }}">
<title>@yield('title', 'Canlı Ekip Kodlama') · Bilisimkod</title>
<style>
*{box-sizing:border-box}
html,body{margin:0;min-height:100%}
body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;background:#0b1220;color:#0f172a;line-height:1.45}
a{color:inherit}
.app-wrap{max-width:1180px;margin:0 auto;padding:14px}
.app-top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 2px 12px;color:#e2e8f0}
.app-top a{text-decoration:none;font-weight:800}
.app-top small{color:#94a3b8}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:10px 16px;border-radius:12px;border:1px solid rgba(148,163,184,.4);background:rgba(255,255,255,.1);color:#e2e8f0;font-weight:800;font-size:15px;cursor:pointer;text-decoration:none;min-height:42px}
.btn:hover{background:rgba(255,255,255,.18)}
.btn-primary,.btn-start{background:linear-gradient(135deg,#4f46e5,#db2777);border-color:transparent;color:#fff}
.btn-danger{background:#dc2626;border-color:transparent;color:#fff}
.flash{background:#14532d;color:#bbf7d0;border-radius:12px;padding:10px 14px;margin-bottom:10px;font-weight:700}
.modal{position:fixed;inset:0;background:rgba(2,6,23,.7);display:none;align-items:center;justify-content:center;z-index:50;padding:16px}
.modal.open{display:flex}
.modal-card{background:#fff;color:#0f172a;border-radius:16px;padding:18px;max-width:440px;width:100%}
.modal-head{font-size:18px;margin-bottom:8px}
.form-control{width:100%;padding:10px 12px;border-radius:10px;border:1px solid #cbd5e1;font-size:16px}
table{width:100%;border-collapse:collapse}
th,td{text-align:left;padding:8px 10px;border-bottom:1px solid rgba(148,163,184,.25);font-size:14px}
@yield('head')
</style>
</head>
<body class="@yield('body_class')">
<div class="app-wrap">
    <div class="app-top">
        <a href="{{ route('home') }}">&lt;/&gt; Canlı Ekip Kodlama</a>
        <small>Bilisimkod.com</small>
    </div>
    @if(session('ok'))<div class="flash">{{ session('ok') }}</div>@endif
    @yield('content')
</div>
<script>
    // Küçük onay penceresi (LMS'teki AppDialog yerine): tarayıcı confirm'üne sarılır.
    window.AppDialog = { confirm: function (t) { return Promise.resolve(window.confirm(t)); } };
</script>
@stack('scripts')
</body>
</html>
