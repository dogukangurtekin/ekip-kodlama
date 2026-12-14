<?php

namespace App\Services;

use App\Models\CompetitionParticipant;
use App\Models\CompetitionRoom;
use App\Models\CompetitionTeamProgram;
use App\Models\CompetitionTeamRun;
use App\Models\CompetitionTeamScore;
use App\Support\TeamLevelCatalog;
use App\Support\TeamProgramHash;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Ekip Görevi iş kuralları. Sunucu simülasyon çalıştırmaz: aynı harita + aynı programlar her istemcide aynı sonucu verir
 * (team-engine.js deterministiktir). Sunucu programları, hazır durumlarını ve çalıştırma sırasını (run_seq) tutar; sonucu
 * istemcilerin hash'i doğrulanmış oylarıyla kesinleştirir ve XP'yi ekip üyelerine bir kez verir.
 */
class TeamCompetitionService
{
    /** Bu süre (ms) boyunca durum sormayan üye pasif sayılır: hazır şartından çıkar, robotu bekler. */
    public const ACTIVE_WINDOW_MS = 60000;
    public const MAX_CODE_BYTES = 20480;
    public const MESSAGE_TTL_MS = 6000;
    public const HINT_TTL_MS = 10000;

    /** Ekip içi hazır mesajlar (serbest metin yok). */
    public const QUICK_MESSAGES = [
        'lead' => 'Ben önden gidiyorum',
        'wait' => 'Bekle!',
        'go' => 'Sen geç',
        'plate' => 'Plakadayım',
        'key' => 'Anahtarı aldım',
        'ready' => 'Hazırım',
        'help' => 'Yardım lazım',
    ];

    public function nowMs(): int
    {
        return (int) floor(microtime(true) * 1000);
    }

    // ------------------------------------------------------------------ ekipler

    /** Oyuncu katılımcılar (izleyici değil). */
    public function players(CompetitionRoom $room): Collection
    {
        return CompetitionParticipant::query()
            ->where('competition_room_id', $room->id)
            ->where('is_spectator', false)
            ->orderBy('joined_at_ms')->orderBy('id')
            ->get();
    }

    /**
     * Ekip büyüklükleri: N kişi, istenen büyüklük k. Ekip sayısı floor(N/k) (en az 1); kalanlar sırayla dağıtılır
     * (tek kalan öğrenci bir ekibe eklenir). Hiçbir ekip 4'ü geçmez; geçerse ekip sayısı artırılır.
     *
     * @return int[] her ekibin üye sayısı
     */
    public static function teamSizes(int $n, int $size): array
    {
        if ($n <= 0) {
            return [];
        }
        $size = max(TeamLevelCatalog::MIN_TEAM, min(TeamLevelCatalog::MAX_TEAM, $size));
        $teams = max(1, intdiv($n, $size));
        while ((int) ceil($n / $teams) > TeamLevelCatalog::MAX_TEAM) {
            $teams++;
        }
        $sizes = array_fill(0, $teams, intdiv($n, $teams));
        for ($i = 0; $i < $n % $teams; $i++) {
            $sizes[$i]++;
        }

        return $sizes;
    }

    /**
     * Otomatik ekip kurulumu: tüm oyuncular katılım sırasıyla (ya da $reshuffle ile rastgele) dengeli ekiplere baştan dağıtılır.
     * Lobide her yoklamada çağrılır; böylece sonradan gelenler ekipleri dengesizleştirmez. 2'den az oyuncu varken ekip kurulmaz.
     */
    public function autoAssign(CompetitionRoom $room, bool $reshuffle = false): void
    {
        DB::transaction(function () use ($room, $reshuffle) {
            $players = $this->players($room)->values();
            if ($players->count() < TeamLevelCatalog::MIN_TEAM) {
                foreach ($players as $p) {
                    if ($p->team_no !== null || $p->robot_slot !== null) {
                        $p->update(['team_no' => null, 'robot_slot' => null]);
                    }
                }

                return;
            }
            if ($reshuffle) {
                $players = $players->shuffle()->values();
            }
            $sizes = self::teamSizes($players->count(), (int) ($room->team_size ?: 2));
            $i = 0;
            foreach ($sizes as $t => $count) {
                for ($slot = 0; $slot < $count; $slot++, $i++) {
                    $p = $players[$i];
                    if ((int) $p->team_no !== $t + 1 || $p->robot_slot === null || (int) $p->robot_slot !== $slot) {
                        $p->update(['team_no' => $t + 1, 'robot_slot' => $slot]);
                    }
                }
            }
        });
        $this->ensureScores($room);
    }

    /** Elle kurulan odada başlatırken ekipsiz kalanları en küçük ekiplere ekler (4'ü geçmeden; yer yoksa yeni ekip). */
    public function fillUnassigned(CompetitionRoom $room): void
    {
        DB::transaction(function () use ($room) {
            foreach ($this->players($room)->whereNull('team_no') as $p) {
                $this->placeIntoSmallestTeam($room, $p);
            }
        });
        $this->ensureScores($room);
    }

    /** Tek kişilik ekipler (oynayabilecekleri bölüm yoktur). */
    public function singleMemberTeams(CompetitionRoom $room): array
    {
        return $this->players($room)->whereNotNull('team_no')->groupBy('team_no')
            ->filter(fn ($m) => $m->count() < TeamLevelCatalog::MIN_TEAM)->keys()->map(fn ($k) => (int) $k)->sort()->values()->all();
    }

    private function placeIntoSmallestTeam(CompetitionRoom $room, CompetitionParticipant $p): void
    {
        $counts = CompetitionParticipant::query()
            ->where('competition_room_id', $room->id)->whereNotNull('team_no')
            ->selectRaw('team_no, COUNT(*) as c')->groupBy('team_no')->orderBy('c')->orderBy('team_no')
            ->pluck('c', 'team_no');
        $team = null;
        foreach ($counts as $no => $c) {
            if ((int) $c < TeamLevelCatalog::MAX_TEAM) {
                $team = (int) $no;
                break;
            }
        }
        if ($team === null) {
            $team = ((int) $counts->keys()->max()) + 1;
        }
        $slot = (int) CompetitionParticipant::query()->where('competition_room_id', $room->id)->where('team_no', $team)->max('robot_slot');
        $hasAny = CompetitionParticipant::query()->where('competition_room_id', $room->id)->where('team_no', $team)->exists();
        $p->update(['team_no' => $team, 'robot_slot' => $hasAny ? $slot + 1 : 0]);
    }

    /**
     * Öğretmenin elle ataması. Her ekipte slotlar 0'dan başlayarak yeniden numaralanır.
     *
     * @param array<int, array{participant_id:int, team_no:?int}> $assignments
     * @return string|null hata mesajı
     */
    public function manualAssign(CompetitionRoom $room, array $assignments): ?string
    {
        $ids = $this->players($room)->pluck('id')->all();
        $byTeam = [];
        foreach ($assignments as $a) {
            $pid = (int) ($a['participant_id'] ?? 0);
            if (! in_array($pid, $ids, true)) {
                return 'Katılımcı bu odada değil.';
            }
            $team = isset($a['team_no']) && $a['team_no'] !== null && $a['team_no'] !== '' ? (int) $a['team_no'] : null;
            if ($team !== null && ($team < 1 || $team > 50)) {
                return 'Geçersiz ekip numarası.';
            }
            $byTeam[$team ?? 0][] = $pid;
        }
        foreach ($byTeam as $team => $members) {
            if ($team > 0 && count($members) > TeamLevelCatalog::MAX_TEAM) {
                return 'Bir ekipte en çok '.TeamLevelCatalog::MAX_TEAM.' öğrenci olabilir.';
            }
        }
        // Çalıştırma yapmış bir ekibin üye SAYISI değişirse oynadığı bölüm listesi değişir: canlıda buna izin verilmez.
        if ($room->status === 'live') {
            $current = $this->players($room)->groupBy('team_no')->map->count();
            foreach ($byTeam as $team => $members) {
                if ($team > 0 && $this->teamHasRuns($room, $team) && (int) ($current[$team] ?? 0) !== count($members)) {
                    return $team.'. ekip çalışmaya başladı; üye sayısı değiştirilemez. Bağlantısı kopan öğrencinin yerine birini koyabilirsiniz.';
                }
            }
        }
        DB::transaction(function () use ($room, $byTeam) {
            // Öğretmen ekipleri eliyle düzenledi: lobideki otomatik kurulum artık onun düzenini bozmasın.
            if ($room->status === 'lobby' && $room->team_assign !== 'manual') {
                $room->update(['team_assign' => 'manual']);
            }
            foreach ($byTeam as $team => $members) {
                foreach (array_values($members) as $slot => $pid) {
                    CompetitionParticipant::query()->whereKey($pid)->where('competition_room_id', $room->id)
                        ->update(['team_no' => $team ?: null, 'robot_slot' => $team ? $slot : null]);
                }
            }
        });
        $this->ensureScores($room);

        return null;
    }

    public function teamHasRuns(CompetitionRoom $room, int $team): bool
    {
        return CompetitionTeamRun::query()->where('competition_room_id', $room->id)->where('team_no', $team)->exists();
    }

    public function ensureScores(CompetitionRoom $room): void
    {
        $teams = CompetitionParticipant::query()->where('competition_room_id', $room->id)->whereNotNull('team_no')->distinct()->pluck('team_no');
        foreach ($teams as $t) {
            CompetitionTeamScore::query()->firstOrCreate(['competition_room_id' => $room->id, 'team_no' => (int) $t], ['level_stats' => []]);
        }
    }

    public function members(CompetitionRoom $room, int $team): Collection
    {
        return CompetitionParticipant::query()
            ->where('competition_room_id', $room->id)->where('team_no', $team)->where('is_spectator', false)
            ->orderBy('robot_slot')->orderBy('id')->get();
    }

    public function plan(CompetitionRoom $room, int $memberCount): array
    {
        return TeamLevelCatalog::planFor($memberCount, (int) $room->level_from, (int) $room->level_to);
    }

    public function isActive(CompetitionParticipant $p, ?int $now = null): bool
    {
        $now ??= $this->nowMs();

        return (int) ($p->last_seen_ms ?? 0) >= $now - self::ACTIVE_WINDOW_MS;
    }

    public function touch(CompetitionParticipant $p): void
    {
        $now = $this->nowMs();
        // Her yoklamada yazmamak için 10 sn'de bir güncellenir.
        if ((int) ($p->last_seen_ms ?? 0) < $now - 10000) {
            CompetitionParticipant::query()->whereKey($p->id)->update(['last_seen_ms' => $now]);
            $p->last_seen_ms = $now;
        }
    }

    // ------------------------------------------------------------------ program ve çalıştırma

    /**
     * Öğrencinin programını kaydeder; ekipteki tüm aktif üyeler hazırsa yeni bir çalıştırma oluşturur.
     *
     * @return array{ok:bool, error?:string, run_seq?:int, version?:int}
     */
    public function saveProgram(CompetitionRoom $room, CompetitionParticipant $p, array $data): array
    {
        if ($room->status !== 'live') {
            return ['ok' => false, 'error' => 'Yarışma şu an canlı değil.'];
        }
        if (! $p->team_no || $p->robot_slot === null) {
            return ['ok' => false, 'error' => 'Henüz bir ekibe atanmadın.'];
        }
        $code = TeamProgramHash::normCode((string) ($data['code'] ?? ''));
        if (strlen($code) > self::MAX_CODE_BYTES) {
            return ['ok' => false, 'error' => 'Program çok uzun.'];
        }
        $team = (int) $p->team_no;
        $members = $this->members($room, $team);
        $plan = $this->plan($room, $members->count());
        $score = CompetitionTeamScore::query()->firstOrCreate(['competition_room_id' => $room->id, 'team_no' => $team], ['level_stats' => []]);
        $levelIndex = (int) ($data['level_index'] ?? -1);
        if ($levelIndex !== (int) $score->current_level || $levelIndex >= count($plan)) {
            return ['ok' => false, 'error' => 'Bu bölüm şu an oynanmıyor.', 'current_level' => (int) $score->current_level];
        }

        if (($data['lang'] ?? 'python') === 'blocks' && TeamLevelCatalog::isCodeOnly((string) ($plan[$levelIndex]['id'] ?? ''))) {
            return ['ok' => false, 'error' => 'Bu bölümde blok kullanılamaz; Python kodu yazmalısın.'];
        }

        $now = $this->nowMs();
        $prog = CompetitionTeamProgram::query()->firstOrNew([
            'competition_room_id' => $room->id, 'team_no' => $team, 'level_index' => $levelIndex, 'robot_slot' => (int) $p->robot_slot,
        ]);
        $changed = ! $prog->exists || $prog->code !== $code || $prog->lang !== ($data['lang'] ?? 'python');
        $prog->fill([
            'participant_id' => $p->id,
            'lang' => ($data['lang'] ?? 'python') === 'blocks' ? 'blocks' : 'python',
            'code' => $code,
            'blocks_xml' => isset($data['blocks_xml']) ? mb_substr((string) $data['blocks_xml'], 0, 200000) : $prog->blocks_xml,
            'is_ready' => (bool) ($data['ready'] ?? false),
            'version' => (int) $prog->version + ($changed ? 1 : 0),
            'edits' => (int) $prog->edits + ($changed ? 1 : 0),
            'updated_at_ms' => $now,
        ]);
        $prog->save();
        $this->touch($p);

        $runSeq = $prog->is_ready ? $this->maybeCreateRun($room, $team) : null;

        return ['ok' => true, 'version' => (int) $prog->version] + ($runSeq ? ['run_seq' => $runSeq] : []);
    }

    /** Tüm aktif üyeler hazırsa çalıştırma oluşturur (ekip satırı kilitlenir: eşzamanlı iki istekte tek çalıştırma). */
    public function maybeCreateRun(CompetitionRoom $room, int $team): ?int
    {
        return DB::transaction(function () use ($room, $team) {
            $score = CompetitionTeamScore::query()->where('competition_room_id', $room->id)->where('team_no', $team)->lockForUpdate()->first();
            if (! $score) {
                return null;
            }
            $members = $this->members($room, $team);
            $plan = $this->plan($room, $members->count());
            $levelIndex = (int) $score->current_level;
            if ($levelIndex >= count($plan) || $members->count() < 1) {
                return null;
            }
            $programs = CompetitionTeamProgram::query()
                ->where('competition_room_id', $room->id)->where('team_no', $team)->where('level_index', $levelIndex)
                ->get()->keyBy('robot_slot');
            $now = $this->nowMs();
            $active = $members->filter(fn ($m) => $this->isActive($m, $now));
            if ($active->isEmpty()) {
                return null;
            }
            foreach ($active as $m) {
                $pr = $programs->get((int) $m->robot_slot);
                if (! $pr || ! $pr->is_ready) {
                    return null;
                }
            }
            $list = [];
            $passive = [];
            foreach ($members as $m) {
                $slot = (int) $m->robot_slot;
                $isActive = $active->contains('id', $m->id);
                $pr = $programs->get($slot);
                if (! $isActive) {
                    $passive[] = $slot;
                }
                $list[] = [
                    'slot' => $slot,
                    'lang' => $isActive && $pr ? $pr->lang : 'python',
                    'code' => $isActive && $pr ? (string) $pr->code : '',
                    'version' => $pr ? (int) $pr->version : 0,
                    'name' => $m->user_name,
                ];
            }
            $levelId = $plan[$levelIndex]['id'];
            $lv = TeamLevelCatalog::level($levelId);
            $seq = (int) $score->last_run_seq + 1;
            CompetitionTeamRun::query()->create([
                'competition_room_id' => $room->id,
                'team_no' => $team,
                'level_index' => $levelIndex,
                'run_seq' => $seq,
                'programs_hash' => TeamProgramHash::hash($levelId, (int) $lv['version'], $list),
                'programs' => ['level_id' => $levelId, 'level_version' => (int) $lv['version'], 'list' => $list, 'passive' => $passive, 'active_count' => $active->count()],
                'votes' => [],
                'created_at_ms' => $now,
            ]);
            $score->update(['last_run_seq' => $seq]);
            CompetitionTeamProgram::query()->where('competition_room_id', $room->id)->where('team_no', $team)->where('level_index', $levelIndex)->update(['is_ready' => false]);

            return $seq;
        });
    }

    /**
     * İstemcinin simülasyon sonucu. Hash eşleşmeli; aynı sonucu bildiren ilk iki istemci (ekipte tek aktif üye varsa ilki)
     * sonucu kesinleştirir. Başarıda XP yıldıza göre (fark kuralıyla) ekipteki her üyeye ayrı ayrı verilir.
     *
     * @param callable(int $userId, int $delta):void $awardXp
     * @return array{ok:bool, error?:string, resolved?:bool}
     */
    public function submitResult(CompetitionRoom $room, CompetitionParticipant $p, array $data, callable $awardXp): array
    {
        $now = $this->nowMs();
        $lateWindow = $room->status === 'finished' && (int) ($room->finished_at_ms ?? 0) > 0 && $now - (int) $room->finished_at_ms <= 20000;
        if ($room->status !== 'live' && ! $lateWindow) {
            return ['ok' => false, 'error' => 'Yarışma şu an canlı değil.'];
        }
        if (! $p->team_no) {
            return ['ok' => false, 'error' => 'Henüz bir ekibe atanmadın.'];
        }
        $team = (int) $p->team_no;

        return DB::transaction(function () use ($room, $p, $data, $team, $now, $awardXp) {
            $score = CompetitionTeamScore::query()->where('competition_room_id', $room->id)->where('team_no', $team)->lockForUpdate()->first();
            $run = CompetitionTeamRun::query()->where('competition_room_id', $room->id)->where('team_no', $team)
                ->where('run_seq', (int) ($data['run_seq'] ?? 0))->lockForUpdate()->first();
            if (! $score || ! $run) {
                return ['ok' => false, 'error' => 'Çalıştırma bulunamadı.'];
            }
            if (! hash_equals($run->programs_hash, (string) ($data['hash'] ?? ''))) {
                return ['ok' => false, 'error' => 'Sonuç bu çalıştırmanın programlarına ait değil.'];
            }
            if ($run->resolved_at_ms) {
                return ['ok' => true, 'resolved' => true];
            }
            $success = (bool) ($data['success'] ?? false);
            $vote = [
                'success' => $success,
                'ticks' => max(0, min(10000, (int) ($data['ticks'] ?? 0))),
                'collisions' => max(0, min(10000, (int) ($data['collisions'] ?? 0))),
                'stars' => $success ? max(1, min(3, (int) ($data['stars'] ?? 1))) : 0,
            ];
            $votes = (array) ($run->votes ?? []);
            $votes[(string) $p->id] = $vote;
            $run->votes = $votes;

            $sig = fn ($v) => ($v['success'] ? 1 : 0).':'.$v['ticks'].':'.$v['collisions'].':'.$v['stars'];
            $same = collect($votes)->filter(fn ($v) => $sig($v) === $sig($vote))->count();
            $need = max(1, min(2, (int) (($run->programs['active_count'] ?? 1))));
            if ($same < $need) {
                $run->save();

                return ['ok' => true, 'resolved' => false];
            }
            $run->fill($vote + ['resolved_at_ms' => $now, 'result' => $vote]);
            $run->save();
            $this->applyResult($room, $score, $run, $vote, $awardXp);

            return ['ok' => true, 'resolved' => true];
        });
    }

    private function applyResult(CompetitionRoom $room, CompetitionTeamScore $score, CompetitionTeamRun $run, array $vote, callable $awardXp): void
    {
        $team = (int) $score->team_no;
        $idx = (int) $run->level_index;
        $members = $this->members($room, $team);
        $plan = $this->plan($room, $members->count());
        $stats = (array) ($score->level_stats ?? []);
        $st = (array) ($stats[(string) $idx] ?? []) + ['stars' => 0, 'best_ticks' => null, 'collisions' => 0, 'runs' => 0];
        $st['runs']++;
        $st['collisions'] += $vote['collisions'];
        $update = ['runs_total' => $score->runs_total + 1, 'collisions_total' => $score->collisions_total + $vote['collisions']];

        $delta = 0;
        if ($vote['success'] && isset($plan[$idx])) {
            $prevStars = (int) $st['stars'];
            $newStars = max($prevStars, (int) $vote['stars']);
            $base = TeamLevelCatalog::xpForLevelNo((int) $plan[$idx]['no']);
            $delta = TeamLevelCatalog::starXp($base, $newStars) - TeamLevelCatalog::starXp($base, $prevStars);
            $st['stars'] = $newStars;
            $st['best_ticks'] = $st['best_ticks'] === null ? $vote['ticks'] : min((int) $st['best_ticks'], $vote['ticks']);
            if ($idx === (int) $score->current_level) {
                $update['current_level'] = $idx + 1;
                $update['levels_done'] = max((int) $score->levels_done, $idx + 1);
                if ($idx + 1 >= count($plan) && ! $score->finished_at_ms) {
                    $update['finished_at_ms'] = $this->nowMs();
                }
            }
            $update['xp_awarded_total'] = $score->xp_awarded_total + max(0, $delta);
        }
        $stats[(string) $idx] = $st;
        $update['level_stats'] = $stats;
        $score->update($update);

        // Üyelerin bireysel satırları da güncellenir (mevcut sıralama/rapor/XP toplamı bunlardan okur).
        $done = (int) ($update['levels_done'] ?? $score->levels_done);
        $total = max(1, count($plan));
        $eligible = CompetitionTeamProgram::query()->where('competition_room_id', $room->id)->where('team_no', $team)
            ->whereNotNull('participant_id')->distinct()->pluck('participant_id')->map(fn ($v) => (int) $v)->all();
        foreach ($members as $m) {
            $row = [
                'progress_percent' => min(100, round($done / $total * 100, 2)),
                'current_level_index' => $done,
            ];
            if ($done >= $total && ! $m->finished_at_ms) {
                $row['finished_at_ms'] = $this->nowMs();
            }
            if ($delta > 0 && in_array((int) $m->id, $eligible, true)) {
                $row['xp_earned'] = (int) $m->xp_earned + $delta;
                $awardXp((int) $m->student_user_id, $delta);
            }
            CompetitionParticipant::query()->whereKey($m->id)->update($row);
        }
    }

    // ------------------------------------------------------------------ mesaj ve ipucu (geçici, önbellekte)

    public function postMessage(CompetitionRoom $room, CompetitionParticipant $p, string $key): bool
    {
        if (! isset(self::QUICK_MESSAGES[$key]) || ! $p->team_no) {
            return false;
        }
        $ck = 'team_msgs:'.$room->id.':'.$p->team_no;
        $now = $this->nowMs();
        $list = array_values(array_filter((array) Cache::get($ck, []), fn ($m) => $m['at'] > $now - self::MESSAGE_TTL_MS));
        $list[] = ['slot' => (int) $p->robot_slot, 'key' => $key, 'text' => self::QUICK_MESSAGES[$key], 'at' => $now];
        Cache::put($ck, array_slice($list, -8), 30);

        return true;
    }

    public function messages(CompetitionRoom $room, int $team): array
    {
        $now = $this->nowMs();

        return array_values(array_filter((array) Cache::get('team_msgs:'.$room->id.':'.$team, []), fn ($m) => $m['at'] > $now - self::MESSAGE_TTL_MS));
    }

    public function sendHint(CompetitionRoom $room, int $team, string $text): void
    {
        Cache::put('team_hint:'.$room->id.':'.$team, ['text' => mb_substr(trim($text), 0, 200), 'at' => $this->nowMs()], 30);
    }

    public function hint(CompetitionRoom $room, int $team): ?array
    {
        $h = Cache::get('team_hint:'.$room->id.':'.$team);

        return ($h && $h['at'] > $this->nowMs() - self::HINT_TTL_MS) ? $h : null;
    }

    // ------------------------------------------------------------------ durum yanıtları

    /** Öğrencinin ekip ekranı için durum. $sinceSeq: istemcinin bildiği son çalıştırma (programlar yalnızca yeniyse döner). */
    public function studentState(CompetitionRoom $room, CompetitionParticipant $p, int $sinceSeq = 0): array
    {
        $now = $this->nowMs();
        $base = [
            'mode' => 'team',
            'status' => $room->status,
            'ends_at_ms' => (int) ($room->ends_at_ms ?? 0),
            'server_now_ms' => $now,
            'code_visibility' => $room->code_visibility ?: 'after_run',
            'quick_messages' => self::QUICK_MESSAGES,
        ];
        if (! $p->team_no || $p->robot_slot === null) {
            return $base + ['team' => null];
        }
        $team = (int) $p->team_no;
        $members = $this->members($room, $team);
        $plan = $this->plan($room, $members->count());
        $score = CompetitionTeamScore::query()->firstOrCreate(['competition_room_id' => $room->id, 'team_no' => $team], ['level_stats' => []]);
        $cur = (int) $score->current_level;
        $programs = CompetitionTeamProgram::query()->where('competition_room_id', $room->id)->where('team_no', $team)
            ->where('level_index', $cur)->get()->keyBy('robot_slot');
        $live = ($room->code_visibility ?? '') === 'live';
        $mine = $programs->get((int) $p->robot_slot);

        $run = CompetitionTeamRun::query()->where('competition_room_id', $room->id)->where('team_no', $team)->orderByDesc('run_seq')->first();
        $runOut = null;
        if ($run) {
            $runOut = [
                'seq' => (int) $run->run_seq,
                'level_index' => (int) $run->level_index,
                'level_id' => $run->programs['level_id'] ?? null,
                'hash' => $run->programs_hash,
                'resolved' => (bool) $run->resolved_at_ms,
                'success' => $run->success,
                'ticks' => $run->ticks,
                'collisions' => $run->collisions,
                'stars' => $run->stars,
            ];
            if ((int) $run->run_seq > $sinceSeq) {
                $runOut['programs'] = $run->programs['list'] ?? [];
                $runOut['passive'] = $run->programs['passive'] ?? [];
            }
        }

        return $base + [
            'team' => [
                'no' => $team,
                'size' => $members->count(),
                'my_slot' => (int) $p->robot_slot,
                'members' => $members->map(function ($m) use ($programs, $now, $p, $live) {
                    $pr = $programs->get((int) $m->robot_slot);
                    $row = [
                        'slot' => (int) $m->robot_slot,
                        'name' => $m->user_name,
                        'is_me' => (int) $m->id === (int) $p->id,
                        'active' => $this->isActive($m, $now) || (int) $m->id === (int) $p->id,
                        'ready' => (bool) ($pr?->is_ready),
                        'version' => (int) ($pr?->version ?? 0),
                    ];
                    if ($live && $pr && (int) $m->id !== (int) $p->id) {
                        $row['code'] = $pr->code;
                    }

                    return $row;
                })->values()->all(),
                'plan' => $plan,
                'current_level' => $cur,
                'levels_done' => (int) $score->levels_done,
                'finished' => $cur >= count($plan),
                'level_stats' => (object) ($score->level_stats ?? []),
            ],
            'my_program' => $mine ? ['level_index' => $cur, 'lang' => $mine->lang, 'code' => $mine->code, 'blocks_xml' => $mine->blocks_xml, 'ready' => (bool) $mine->is_ready, 'version' => (int) $mine->version] : null,
            'run' => $runOut,
            'messages' => $this->messages($room, $team),
            'hint' => $this->hint($room, $team),
        ];
    }

    /** Ekip sıralaması: bitirilen bölüm ↓, toplam yıldız ↓, en iyi adım toplamı ↑, çarpışma ↑, bitiş zamanı ↑. */
    public function teamRows(CompetitionRoom $room): array
    {
        $now = $this->nowMs();
        $players = $this->players($room);
        $scores = CompetitionTeamScore::query()->where('competition_room_id', $room->id)->get()->keyBy('team_no');
        $edits = CompetitionTeamProgram::query()->where('competition_room_id', $room->id)
            ->selectRaw('participant_id, SUM(edits) as e')->groupBy('participant_id')->pluck('e', 'participant_id');
        $lastRuns = CompetitionTeamRun::query()->where('competition_room_id', $room->id)->whereNotNull('resolved_at_ms')
            ->orderByDesc('run_seq')->get()->groupBy('team_no');
        $rows = [];
        foreach ($players->whereNotNull('team_no')->groupBy('team_no') as $team => $ms) {
            $team = (int) $team;
            $score = $scores->get($team);
            $plan = $this->plan($room, $ms->count());
            $recent = ($lastRuns->get($team) ?? collect())->take(3);
            $last = $recent->first();
            $stuck = $score && $score->current_level < count($plan) && (
                ($recent->count() >= 3 && $recent->every(fn ($r) => ! $r->success && (int) $r->collisions > 0))
                || ($score->runs_total > 0 && $score->updated_at && $score->updated_at->lt(now()->subMinutes(5)))
            );
            $rows[] = [
                'team_no' => $team,
                'members' => $ms->sortBy('robot_slot')->map(fn ($m) => [
                    'participant_id' => (int) $m->id,
                    'student_user_id' => (int) $m->student_user_id,
                    'name' => $m->user_name,
                    'slot' => (int) $m->robot_slot,
                    'active' => $this->isActive($m, $now),
                    'edits' => (int) ($edits[$m->id] ?? 0),
                    'xp_earned' => (int) $m->xp_earned,
                ])->values()->all(),
                'level_count' => count($plan),
                'current_level' => (int) ($score->current_level ?? 0),
                'levels_done' => (int) ($score->levels_done ?? 0),
                'stars_total' => $score ? $score->totalStars() : 0,
                'best_ticks_total' => $score ? $score->bestTicksTotal() : 0,
                'runs_total' => (int) ($score->runs_total ?? 0),
                'collisions_total' => (int) ($score->collisions_total ?? 0),
                'xp_per_member' => (int) ($score->xp_awarded_total ?? 0),
                'finished_at_ms' => $score?->finished_at_ms ? (int) $score->finished_at_ms : null,
                'level_stats' => (array) ($score->level_stats ?? []),
                'last_run' => $last ? ['seq' => (int) $last->run_seq, 'success' => (bool) $last->success, 'ticks' => (int) $last->ticks, 'collisions' => (int) $last->collisions, 'stars' => (int) $last->stars, 'level_index' => (int) $last->level_index] : null,
                'stuck' => (bool) $stuck,
            ];
        }
        usort($rows, function ($a, $b) {
            // Önce XP; eşitse bölüm ve yıldız; bitirme zamanı ancak bunlar da eşitse bakılır.
            return [$b['xp_per_member'], $b['levels_done'], $b['stars_total'], $a['finished_at_ms'] ?? PHP_INT_MAX, $a['best_ticks_total'], $a['collisions_total'], $a['team_no']]
                <=> [$a['xp_per_member'], $a['levels_done'], $a['stars_total'], $b['finished_at_ms'] ?? PHP_INT_MAX, $b['best_ticks_total'], $b['collisions_total'], $b['team_no']];
        });

        return $rows;
    }

    public function unassigned(CompetitionRoom $room): array
    {
        return $this->players($room)->whereNull('team_no')->map(fn ($m) => ['participant_id' => (int) $m->id, 'name' => $m->user_name])->values()->all();
    }
}
