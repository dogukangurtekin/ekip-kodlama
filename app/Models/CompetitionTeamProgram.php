<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Ekip Görevi: ekipte bir robotun bir bölümdeki güncel programı. */
class CompetitionTeamProgram extends Model
{
    protected $fillable = [
        'competition_room_id', 'team_no', 'level_index', 'robot_slot', 'participant_id',
        'lang', 'code', 'blocks_xml', 'is_ready', 'version', 'edits', 'updated_at_ms',
    ];

    protected $casts = [
        'is_ready' => 'boolean',
        'team_no' => 'integer',
        'level_index' => 'integer',
        'robot_slot' => 'integer',
        'version' => 'integer',
        'edits' => 'integer',
    ];

    public function room(): BelongsTo
    {
        return $this->belongsTo(CompetitionRoom::class, 'competition_room_id')->withTrashed();
    }

    public function participant(): BelongsTo
    {
        return $this->belongsTo(CompetitionParticipant::class);
    }
}
