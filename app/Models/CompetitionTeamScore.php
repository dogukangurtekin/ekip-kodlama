<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Ekip Görevi: ekip başına özet (ilerleme, yıldız, çalıştırma sayısı). Çalıştırma kilidi bu satırla alınır. */
class CompetitionTeamScore extends Model
{
    protected $fillable = [
        'competition_room_id', 'team_no', 'current_level', 'levels_done', 'last_run_seq', 'runs_total',
        'collisions_total', 'xp_awarded_total', 'level_stats', 'finished_at_ms',
    ];

    protected $casts = [
        'level_stats' => 'array',
        'team_no' => 'integer',
        'current_level' => 'integer',
        'levels_done' => 'integer',
        'last_run_seq' => 'integer',
        'runs_total' => 'integer',
        'collisions_total' => 'integer',
        'xp_awarded_total' => 'integer',
    ];

    public function room(): BelongsTo
    {
        return $this->belongsTo(CompetitionRoom::class, 'competition_room_id')->withTrashed();
    }

    /** Bölüm istatistiği: {stars, ticks, collisions, runs} */
    public function stat(int $levelIndex): array
    {
        $s = (array) ($this->level_stats ?? []);

        return (array) ($s[(string) $levelIndex] ?? []) + ['stars' => 0, 'ticks' => null, 'collisions' => 0, 'runs' => 0];
    }

    public function totalStars(): int
    {
        return (int) collect((array) ($this->level_stats ?? []))->sum(fn ($v) => (int) ($v['stars'] ?? 0));
    }

    public function bestTicksTotal(): int
    {
        return (int) collect((array) ($this->level_stats ?? []))->sum(fn ($v) => (int) ($v['best_ticks'] ?? 0));
    }
}
