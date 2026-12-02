<?php

namespace App\Http\Controllers\Concerns;

use App\Models\CompetitionRoom;

/** Ekip yarışması controller'larının ortak oda/erişim yardımcıları (hesapsız: öğretmen ya da misafir). */
trait CompetitionRoomAccess
{
    protected function syncRoomByTimer(CompetitionRoom $room): CompetitionRoom
    {
        if ($room->status !== 'live') {
            return $room;
        }
        $endsAtMs = (int) ($room->ends_at_ms ?? 0);
        if ($endsAtMs > 0 && $this->nowMs() >= $endsAtMs) {
            $room->update(['status' => 'finished', 'finished_at_ms' => $endsAtMs]);

            return $room->fresh();
        }

        return $room;
    }

    /** Oyuncu: kod + ad ile katılan misafir. */
    protected function isPlayer(): bool
    {
        return (bool) auth()->user()?->hasRole('guest');
    }

    protected function isKicked(CompetitionRoom $room, int $userId): bool
    {
        return in_array($userId, array_map('intval', (array) ($room->kicked_user_ids ?? [])), true);
    }

    protected function studentCanJoin(CompetitionRoom $room, int $studentUserId): bool
    {
        return ! $this->isKicked($room, $studentUserId);
    }

    protected function nowMs(): int
    {
        return (int) floor(microtime(true) * 1000);
    }
}
