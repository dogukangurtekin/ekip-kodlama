@extends('layout.app')
@section('title', $gameName)
@section('content')
@php
    $aa = 'runner-assets/algoritma-adalari/';
    $v = fn (string $f) => asset($aa.$f).'?v='.(is_file(public_path($aa.$f)) ? filemtime(public_path($aa.$f)) : 1);
@endphp
<link rel="stylesheet" href="{{ $v('team-ui.css') }}">
<div class="tm-shell">
    <a class="tm-back" href="{{ route('public.competition.join') }}">← Çıkış</a>
    <div id="teamApp" data-room="{{ $room->id }}"><p class="tm-notice">Ekip Görevi yükleniyor…</p></div>
    <noscript><p class="tm-notice">Bu ekran için JavaScript gerekir.</p></noscript>
</div>
@endsection

@push('scripts')
<script>
    window.TEAM_CFG = {
        roomId: {{ (int) $room->id }},
        csrf: @json(csrf_token()),
        urls: {
            state: @json(route('student.competitions.team.state', $room)),
            program: @json(route('student.competitions.team.program', $room)),
            result: @json(route('student.competitions.team.result', $room)),
            message: @json(route('student.competitions.team.message', $room)),
            back: @json(route('public.competition.join'))
        }
    };
</script>
<script src="{{ asset($aa.'blockly/blockly_compressed.js') }}?v=1043"></script>
<script src="{{ asset($aa.'blockly/blocks_compressed.js') }}?v=1043"></script>
<script src="{{ asset($aa.'blockly/tr.js') }}?v=1043"></script>
<script src="{{ $v('interp.js') }}"></script>
<script src="{{ $v('engine.js') }}"></script>
<script src="{{ $v('blocks.js') }}"></script>
<script src="{{ $v('team-engine.js') }}"></script>
<script src="{{ $v('team-levels-gen.js') }}"></script>
<script src="{{ $v('team-levels.js') }}"></script>
<script src="{{ $v('team-3d.js') }}"></script>
<script src="{{ $v('team-ui.js') }}"></script>
@endpush
