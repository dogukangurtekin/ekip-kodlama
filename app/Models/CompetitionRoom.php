<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class CompetitionRoom extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'teacher_user_id', 'game_slug', 'game_name', 'mode', 'team_size', 'team_assign', 'code_visibility',
        'level_from', 'level_to', 'duration_seconds', 'join_code', 'is_open', 'is_public', 'status',
        'started_at_ms', 'ends_at_ms', 'finished_at_ms', 'kicked_user_ids',
    ];

    protected $casts = ['kicked_user_ids' => 'array', 'is_open' => 'boolean', 'is_public' => 'boolean', 'team_size' => 'integer'];

    /** Bu uygulamada tüm odalar Ekip Görevi odasıdır. */
    public function isTeam(): bool
    {
        return $this->mode === 'team';
    }

    public function teacher(): BelongsTo
    {
        return $this->belongsTo(User::class, 'teacher_user_id');
    }

    public function participants(): HasMany
    {
        return $this->hasMany(CompetitionParticipant::class);
    }

    public function teamScores(): HasMany
    {
        return $this->hasMany(CompetitionTeamScore::class);
    }

    public function teamRuns(): HasMany
    {
        return $this->hasMany(CompetitionTeamRun::class);
    }

    public function teamPrograms(): HasMany
    {
        return $this->hasMany(CompetitionTeamProgram::class);
    }
}
