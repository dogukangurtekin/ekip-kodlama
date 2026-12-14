<?php

namespace App\Http\Controllers;

use App\Models\CompetitionParticipant;
use App\Models\CompetitionRoom;
use App\Services\TeamCompetitionService;
use App\Support\TeamLevelCatalog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/** Öğretmen tarafı: oda kur, lobi, başlat, bitir, rapor; öğrenci tarafı: oyun ekranı. Yalnızca Ekip Görevi modu vardır. */
class CompetitionController extends Controller
{
    use Concerns\CompetitionRoomAccess;

    private const JOIN_CODE_CHARACTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

    private function ownRoom(CompetitionRoom $room): CompetitionRoom
    {
        abort_unless((int) $room->teacher_user_id === (int) auth()->id(), 403);

        return $room;
    }

    private function generateJoinCode(): string
    {
        do {
            $code = '';
            for ($i = 0; $i < 4; $i++) {
                $code .= self::JOIN_CODE_CHARACTERS[random_int(0, strlen(self::JOIN_CODE_CHARACTERS) - 1)];
            }
        } while (CompetitionRoom::withTrashed()->where('join_code', $code)->exists());

        return $code;
    }

    public function index()
    {
        $rooms = CompetitionRoom::query()->where('teacher_user_id', auth()->id())->latest()->limit(25)->get();

        return view('competitions.index', ['rooms' => $rooms, 'recoverUrl' => route('teacher.recover', auth()->user()->token)]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'level_from' => ['required', 'integer', 'min:1', 'max:500'],
            'level_to' => ['required', 'integer', 'min:1', 'max:500', 'gte:level_from'],
            'duration_minutes' => ['required', 'integer', 'min:1', 'max:120'],
            'team_size' => ['required', 'integer', 'min:2', 'max:4'],
            'team_assign' => ['nullable', 'in:auto,manual'],
            'code_visibility' => ['nullable', 'in:hidden,after_run,live'],
        ]);
        $maxLevels = TeamLevelCatalog::countFor((int) $data['team_size']);
        $data['level_to'] = min((int) $data['level_to'], $maxLevels);
        $data['level_from'] = min((int) $data['level_from'], (int) $data['level_to']);

        // Aynı öğretmen yığınla oda açmasın: bitmemiş en fazla 10 oda.
        $open = CompetitionRoom::query()->where('teacher_user_id', auth()->id())->whereIn('status', ['lobby', 'live'])->count();
        if ($open >= 10) {
            return back()->withErrors(['level_from' => 'Açık oda sayısı sınırına ulaştın (10). Eski odaları bitir ya da sil.'])->withInput();
        }

        $room = CompetitionRoom::query()->create([
            'teacher_user_id' => auth()->id(),
            'game_slug' => TeamLevelCatalog::GAME_SLUG,
            'game_name' => 'Ekip Görevi · Algoritma Adaları',
            'mode' => 'team',
            'team_size' => (int) $data['team_size'],
            'team_assign' => $data['team_assign'] ?? 'auto',
            'code_visibility' => $data['code_visibility'] ?? 'after_run',
            'level_from' => (int) $data['level_from'],
            'level_to' => (int) $data['level_to'],
            'duration_seconds' => (int) $data['duration_minutes'] * 60,
            'join_code' => $this->generateJoinCode(),
            'is_open' => false,
            'is_public' => true,
            'status' => 'lobby',
        ]);

        return redirect()->route('competitions.room.show', $room)->with('ok', 'Yarışma odası oluşturuldu. Öğrenciler katılınca "Herkese Başlat" butonuna bas.');
    }

    public function showRoom(CompetitionRoom $room)
    {
        $room = $this->syncRoomByTimer($this->ownRoom($room));

        return view('competitions.room', ['room' => $room, 'rows' => $this->leaderboardRows($room)]);
    }

    public function launch(CompetitionRoom $room)
    {
        $this->ownRoom($room);
        if ($room->status !== 'lobby') {
            return back();
        }
        $teams = app(TeamCompetitionService::class);
        if ($teams->players($room)->count() < TeamLevelCatalog::MIN_TEAM) {
            return back()->withErrors(['launch' => 'Ekip Görevi için en az 2 öğrenci katılmalı.']);
        }
        if ($room->team_assign !== 'manual') {
            $teams->autoAssign($room);
        } else {
            $teams->fillUnassigned($room);
        }
        $single = $teams->singleMemberTeams($room);
        if ($single) {
            return back()->withErrors(['launch' => implode(', ', $single).'. ekipte tek öğrenci var. Ekip Görevi en az 2 kişilik ekiplerle oynanır; öğrenciyi başka bir ekibe taşıyın.']);
        }
        $teams->ensureScores($room);

        $nowMs = $this->nowMs();
        $room->update(['status' => 'live', 'started_at_ms' => $nowMs, 'ends_at_ms' => $nowMs + ($room->duration_seconds * 1000)]);

        return back()->with('ok', 'Yarışma herkes için aynı anda başlatıldı.');
    }

    /** Öğretmen bir katılımcıyı odadan atar: kaydı silinir, aynı odaya tekrar katılamaz (yalnızca lobide). */
    public function kick(Request $request, CompetitionRoom $room, int $userId): JsonResponse
    {
        $this->ownRoom($room);
        if ($room->status !== 'lobby') {
            return response()->json(['ok' => false, 'error' => 'Ekip Görevi başladıktan sonra öğrenci atılamaz.'], 422);
        }
        $participant = CompetitionParticipant::query()->where('competition_room_id', $room->id)->where('student_user_id', $userId)->first();
        if (! $participant) {
            return response()->json(['ok' => false, 'error' => 'Öğrenci bu odada değil.'], 404);
        }

        DB::transaction(function () use ($room, $participant, $userId): void {
            $fresh = CompetitionRoom::query()->lockForUpdate()->find($room->id);
            $ids = array_values(array_unique(array_map('intval', array_merge((array) ($fresh->kicked_user_ids ?? []), [$userId]))));
            $fresh->update(['kicked_user_ids' => $ids]);
            $participant->delete();
        });
        Cache::forget('comp_status_rows:'.$room->id);

        return response()->json(['ok' => true, 'name' => $participant->user_name]);
    }

    public function finish(CompetitionRoom $room)
    {
        $this->ownRoom($room);
        if ($room->status !== 'finished') {
            $room->update(['status' => 'finished', 'finished_at_ms' => $this->nowMs()]);
        }

        return redirect()->route('competitions.room.show', $room)->with('ok', 'Yarışma sonlandırıldı.');
    }

    public function destroy(CompetitionRoom $room)
    {
        $this->ownRoom($room)->delete();

        return redirect()->route('competitions.index')->with('ok', 'Yarışma odası silindi.');
    }

    public function roomStatus(CompetitionRoom $room): JsonResponse
    {
        $room = $this->syncRoomByTimer($this->ownRoom($room));

        return response()->json([
            'status' => $room->status,
            'ends_at_ms' => (int) ($room->ends_at_ms ?? 0),
            'server_now_ms' => $this->nowMs(),
            'joined' => $room->participants()->count(),
            'rows' => $this->leaderboardRows($room),
        ]);
    }

    private function buildReport(CompetitionRoom $room): array
    {
        $rows = $this->leaderboardRows($room);
        $n = count($rows);
        $finished = collect($rows)->where('finished', true);
        $times = $finished->pluck('completed_seconds')->filter(fn ($t) => $t !== null)->values();
        $xpTotal = (int) collect($rows)->sum('xp_earned');
        $buckets = ['0-24' => 0, '25-49' => 0, '50-74' => 0, '75-99' => 0, '100' => 0];
        foreach ($rows as $r) {
            $p = (float) $r['progress_percent'];
            $key = $p >= 100 ? '100' : ($p >= 75 ? '75-99' : ($p >= 50 ? '50-74' : ($p >= 25 ? '25-49' : '0-24')));
            $buckets[$key]++;
        }
        $startedMs = (int) ($room->started_at_ms ?? 0);
        $endMs = (int) ($room->finished_at_ms ?? 0);

        return [
            'rows' => $rows,
            'teams' => app(TeamCompetitionService::class)->teamRows($room),
            'is_scratch' => false,
            'level_label' => 'Bölüm',
            'progress_label' => 'İlerleme (%)',
            'participants' => $n,
            'spectators' => 0,
            'finished_count' => $finished->count(),
            'avg_progress' => $n ? round(collect($rows)->avg('progress_percent'), 1) : 0,
            'avg_xp' => $n ? round($xpTotal / $n, 1) : 0,
            'total_xp' => $xpTotal,
            'max_xp' => $n ? (int) collect($rows)->max('xp_earned') : 0,
            'avg_time' => $times->count() ? (int) round($times->avg()) : null,
            'best_time' => $times->count() ? (int) $times->min() : null,
            'buckets' => $buckets,
            'started_at' => $startedMs > 0 ? \Carbon\Carbon::createFromTimestampMs($startedMs)->timezone(config('app.timezone')) : null,
            'finished_at' => $endMs > 0 ? \Carbon\Carbon::createFromTimestampMs($endMs)->timezone(config('app.timezone')) : null,
            'used_seconds' => ($startedMs > 0 && $endMs > 0) ? max(0, (int) round(($endMs - $startedMs) / 1000)) : null,
        ];
    }

    public function report(CompetitionRoom $room)
    {
        $room = $this->syncRoomByTimer($this->ownRoom($room));

        return view('competitions.report', ['room' => $room, 'r' => $this->buildReport($room)]);
    }

    public function reportCsv(CompetitionRoom $room)
    {
        $room = $this->syncRoomByTimer($this->ownRoom($room));
        $r = $this->buildReport($room);

        return response()->streamDownload(function () use ($r): void {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['Sıra', 'Öğrenci', $r['progress_label'], $r['level_label'], 'XP', 'Tamamlama (sn)', 'Durum'], ';');
            foreach ($r['rows'] as $i => $row) {
                fputcsv($out, [$i + 1, $row['name'], $row['progress_percent'], $row['current_level_index'], $row['xp_earned'], $row['completed_seconds'] ?? '', $row['finished'] ? 'Tamamladı' : 'Süre doldu'], ';');
            }
            fputcsv($out, [], ';');
            fputcsv($out, ['Ekip sırası', 'Ekip', 'Bitirilen bölüm', 'Bölüm sayısı', 'Yıldız', 'En iyi adım toplamı', 'Deneme', 'Çarpışma', 'Üye başı XP'], ';');
            foreach ($r['teams'] as $i => $t) {
                fputcsv($out, [$i + 1, $t['team_no'], $t['levels_done'], $t['level_count'], $t['stars_total'], $t['best_ticks_total'], $t['runs_total'], $t['collisions_total'], $t['xp_per_member']], ';');
            }
            fputcsv($out, [], ';');
            fputcsv($out, ['Ekip', 'Robot', 'Öğrenci', 'Program düzenleme', 'XP'], ';');
            foreach ($r['teams'] as $t) {
                foreach ($t['members'] as $m) {
                    fputcsv($out, [$t['team_no'], $m['slot'] + 1, $m['name'], $m['edits'], $m['xp_earned']], ';');
                }
            }
            fclose($out);
        }, 'ekip-raporu-'.$room->id.'.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    // ------------------------------------------------------------------ öğrenci

    public function studentPlay(CompetitionRoom $room)
    {
        abort_unless($this->isPlayer(), 403);
        $room = $this->syncRoomByTimer($room);
        abort_unless(in_array($room->status, ['lobby', 'live', 'finished'], true), 403);
        if ($this->isKicked($room, (int) auth()->id())) {
            return redirect()->route('public.competition.join')->withErrors(['join_code' => 'Öğretmen seni bu yarışmadan çıkardı.']);
        }
        $participant = CompetitionParticipant::query()->where('competition_room_id', $room->id)->where('student_user_id', auth()->id())->first();
        abort_unless($participant, 403);

        return view('team-play', ['room' => $room, 'participant' => $participant, 'gameName' => $room->game_name]);
    }

    /** Sıralama satırları (ekip modunda ilerleme yüzdesi servis tarafından yazılır). */
    private function leaderboardRows(CompetitionRoom $room): array
    {
        $startedAtMs = (int) ($room->started_at_ms ?? 0);

        return CompetitionParticipant::query()
            ->where('competition_room_id', $room->id)
            ->where('is_spectator', false)
            // Ekip Görevi'nde sıra XP'ye göredir; ilk bitirmek düşük XP'yi öne geçirmez.
            ->when($room->isTeam(), fn ($q) => $q->orderByDesc('xp_earned'))
            ->orderByDesc('progress_percent')
            ->orderByRaw('finished_at_ms IS NULL')
            ->orderBy('finished_at_ms')
            ->orderByDesc('xp_earned')
            ->get()
            ->map(function ($p) use ($startedAtMs) {
                $finishedAtMs = $p->finished_at_ms !== null ? (int) $p->finished_at_ms : null;
                $participantStartedAtMs = max($startedAtMs, (int) ($p->joined_at_ms ?? 0));
                $completedSeconds = ($finishedAtMs !== null && $participantStartedAtMs > 0)
                    ? max(0, (int) round(($finishedAtMs - $participantStartedAtMs) / 1000)) : null;

                return [
                    'student_user_id' => (int) $p->student_user_id,
                    'name' => $p->user_name,
                    'avatar_url' => null,
                    'avatar_name' => null,
                    'progress_percent' => (float) $p->progress_percent,
                    'current_level_index' => (int) $p->current_level_index,
                    'xp_earned' => (int) $p->xp_earned,
                    'finished' => $finishedAtMs !== null,
                    'completed_seconds' => $completedSeconds,
                ];
            })->values()->all();
    }
}
