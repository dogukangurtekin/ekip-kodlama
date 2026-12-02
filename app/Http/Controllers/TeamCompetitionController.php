<?php

namespace App\Http\Controllers;

use App\Models\CompetitionParticipant;
use App\Models\CompetitionRoom;
use App\Services\TeamCompetitionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Canlı yarışma "Ekip Görevi" modu uç noktaları (öğretmen + öğrenci/misafir). İş kuralları TeamCompetitionService'tedir. */
class TeamCompetitionController extends Controller
{
    use Concerns\CompetitionRoomAccess;

    public function __construct(private TeamCompetitionService $teams) {}

    // ------------------------------------------------------------------ öğretmen

    private function ownTeamRoom(CompetitionRoom $room): CompetitionRoom
    {
        abort_unless((int) $room->teacher_user_id === (int) auth()->id(), 403);
        abort_unless($room->isTeam(), 404);

        return $this->syncRoomByTimer($room);
    }

    public function teacherState(CompetitionRoom $room): JsonResponse
    {
        $room = $this->ownTeamRoom($room);
        if ($room->status === 'lobby' && $room->team_assign !== 'manual') {
            $this->teams->autoAssign($room);
        }

        return response()->json([
            'status' => $room->status,
            'ends_at_ms' => (int) ($room->ends_at_ms ?? 0),
            'server_now_ms' => $this->nowMs(),
            'team_size' => (int) $room->team_size,
            'teams' => $this->teams->teamRows($room),
            'unassigned' => $this->teams->unassigned($room),
        ]);
    }

    public function assign(Request $request, CompetitionRoom $room): JsonResponse
    {
        $room = $this->ownTeamRoom($room);
        $data = $request->validate([
            'assignments' => ['required', 'array', 'max:400'],
            'assignments.*.participant_id' => ['required', 'integer'],
            'assignments.*.team_no' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);
        $error = $this->teams->manualAssign($room, $data['assignments']);
        if ($error) {
            return response()->json(['ok' => false, 'error' => $error], 422);
        }

        return response()->json(['ok' => true, 'teams' => $this->teams->teamRows($room), 'unassigned' => $this->teams->unassigned($room)]);
    }

    public function shuffle(CompetitionRoom $room): JsonResponse
    {
        $room = $this->ownTeamRoom($room);
        $started = $room->teamRuns()->exists();
        if ($room->status !== 'lobby' && $started) {
            return response()->json(['ok' => false, 'error' => 'Ekipler çalışmaya başladıktan sonra karıştırılamaz.'], 422);
        }
        $this->teams->autoAssign($room, true);
        // Karıştırılan düzen lobideki otomatik yeniden kurulumla bozulmasın.
        if ($room->status === 'lobby') {
            $room->update(['team_assign' => 'manual']);
        }

        return response()->json(['ok' => true, 'teams' => $this->teams->teamRows($room), 'unassigned' => $this->teams->unassigned($room)]);
    }

    public function hint(Request $request, CompetitionRoom $room): JsonResponse
    {
        $room = $this->ownTeamRoom($room);
        $data = $request->validate(['team_no' => ['required', 'integer', 'min:1'], 'text' => ['required', 'string', 'max:200']]);
        $this->teams->sendHint($room, (int) $data['team_no'], $data['text']);

        return response()->json(['ok' => true]);
    }

    // ------------------------------------------------------------------ öğrenci / misafir

    private function myParticipant(CompetitionRoom $room): array
    {
        abort_unless($this->isPlayer(), 403);
        abort_unless($room->isTeam(), 404);
        $room = $this->syncRoomByTimer($room);
        abort_unless($this->studentCanJoin($room, (int) auth()->id()), 403);
        $p = CompetitionParticipant::query()->where('competition_room_id', $room->id)->where('student_user_id', auth()->id())->first();
        abort_unless($p, 403);

        return [$room, $p];
    }

    public function studentState(Request $request, CompetitionRoom $room): JsonResponse
    {
        [$room, $p] = $this->myParticipant($room);
        $this->teams->touch($p);

        return response()->json($this->teams->studentState($room, $p, max(0, (int) $request->query('since_seq', 0))));
    }

    public function saveProgram(Request $request, CompetitionRoom $room): JsonResponse
    {
        [$room, $p] = $this->myParticipant($room);
        $data = $request->validate([
            'level_index' => ['required', 'integer', 'min:0', 'max:100'],
            'lang' => ['required', 'in:blocks,python'],
            'code' => ['present', 'nullable', 'string', 'max:'.TeamCompetitionService::MAX_CODE_BYTES],
            'blocks_xml' => ['nullable', 'string', 'max:200000'],
            'ready' => ['required', 'boolean'],
        ]);
        $res = $this->teams->saveProgram($room, $p, $data);

        return response()->json($res, $res['ok'] ? 200 : 422);
    }

    public function submitResult(Request $request, CompetitionRoom $room): JsonResponse
    {
        [$room, $p] = $this->myParticipant($room);
        $data = $request->validate([
            'run_seq' => ['required', 'integer', 'min:1'],
            'hash' => ['required', 'string', 'size:64'],
            'success' => ['required', 'boolean'],
            'ticks' => ['required', 'integer', 'min:0'],
            'collisions' => ['required', 'integer', 'min:0'],
            'stars' => ['required', 'integer', 'min:0', 'max:3'],
        ]);
        $res = $this->teams->submitResult($room, $p, $data, fn () => null);

        return response()->json($res, $res['ok'] ? 200 : 422);
    }

    public function message(Request $request, CompetitionRoom $room): JsonResponse
    {
        [$room, $p] = $this->myParticipant($room);
        $data = $request->validate(['key' => ['required', 'string', 'max:20']]);
        $ok = $room->status === 'live' && $this->teams->postMessage($room, $p, $data['key']);

        return response()->json(['ok' => $ok], $ok ? 200 : 422);
    }
}
