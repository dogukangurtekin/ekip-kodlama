<?php

use App\Models\CompetitionRoom;
use App\Models\User;
use Illuminate\Support\Facades\Artisan;

/** Eski odaları ve sahipsiz anonim kimlikleri siler (varsayılan 14 gün). Günlük zamanlanmış görev olarak çalıştırılabilir. */
Artisan::command('ekip:temizle {gun=14}', function (int $gun) {
    $sinir = now()->subDays($gun);
    $odalar = CompetitionRoom::withTrashed()->where('created_at', '<', $sinir)->get();
    foreach ($odalar as $o) {
        $o->forceDelete();
    }
    $kullanici = User::query()->where('created_at', '<', $sinir)
        ->whereDoesntHave('rooms')->whereNotIn('id', \App\Models\CompetitionParticipant::query()->select('student_user_id'))->delete();
    $this->info("{$odalar->count()} oda, {$kullanici} kimlik silindi.");
})->purpose('Eski odaları ve anonim kimlikleri temizle');
