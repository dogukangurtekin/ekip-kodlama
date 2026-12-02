<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Ekip Görevi: ekibin bir ortak çalıştırması (herkes "hazır" deyince oluşur). */
class CompetitionTeamRun extends Model
{
    protected $fillable = [
        'competition_room_id', 'team_no', 'level_index', 'run_seq', 'programs_hash', 'programs', 'votes',
        'result', 'success', 'ticks', 'collisions', 'stars', 'created_at_ms', 'resolved_at_ms',
    ];

    protected $casts = [
        'programs' => 'array',
        'votes' => 'array',
        'result' => 'array',
        'success' => 'boolean',
        'team_no' => 'integer',
        'level_index' => 'integer',
        'run_seq' => 'integer',
        'ticks' => 'integer',
        'collisions' => 'integer',
        'stars' => 'integer',
    ];

    public function room(): BelongsTo
    {
        return $this->belongsTo(CompetitionRoom::class, 'competition_room_id')->withTrashed();
    }
}
