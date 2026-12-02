<?php

namespace App\Http\Controllers;

use App\Models\CompetitionParticipant;
use App\Models\CompetitionRoom;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Illuminate\View\View;

/** Açılış sayfası ve hesapsız giriş: "Öğretmen / Yönetici" ve "Öğrenci". */
class HomeController extends Controller
{
    /** Tek bir odaya en fazla bu kadar öğrenci katılabilir. */
    public const MAX_PLAYERS = 300;

    public function home(Request $request): View
    {
        return view('home', ['user' => $request->user()]);
    }

    /** Öğretmen olarak başla: anonim öğretmen kimliği açılır (hesap/parola yok). */
    public function startTeacher(Request $request): RedirectResponse
    {
        $user = $request->user();
        if (! $user?->hasRole('teacher')) {
            $user = User::query()->create(['role' => 'teacher', 'name' => 'Öğretmen', 'token' => User::makeToken()]);
            Auth::login($user, true);
            $request->session()->regenerate();
        }

        return redirect()->route('competitions.index');
    }

    /** Başka cihazdan/tarayıcıdan öğretmen kimliğine dönüş: oda sayfasında gösterilen kurtarma bağlantısı. */
    public function recover(Request $request, string $token): RedirectResponse
    {
        $user = User::query()->where('role', 'teacher')->where('token', $token)->first();
        abort_unless($user, 404);
        Auth::login($user, true);
        $request->session()->regenerate();

        return redirect()->route('competitions.index');
    }

    public function joinForm(Request $request): View|RedirectResponse
    {
        $user = $request->user();
        if ($user?->hasRole('guest')) {
            $active = CompetitionParticipant::query()
                ->where('student_user_id', $user->id)
                ->whereIn('competition_room_id', CompetitionRoom::query()->whereIn('status', ['lobby', 'live'])->select('id'))
                ->latest('id')->first();
            if ($active) {
                return redirect()->route('student.competitions.play', $active->competition_room_id);
            }
        }

        $code = Str::upper(Str::substr(preg_replace('/[^A-Za-z0-9]/', '', (string) $request->query('kod', '')), 0, 6));
        $room = null;
        if ($code !== '') {
            $room = $this->findRoom($code);
            if (! $room) {
                return redirect()->route('public.competition.join')
                    ->withErrors(['join_code' => 'Bu kodla açık bir yarışma bulunamadı. Kodu kontrol et.'])
                    ->withInput(['kod' => $code]);
            }
        }

        return view('join', ['code' => $code !== '' ? $code : (string) old('kod', ''), 'room' => $room]);
    }

    private function findRoom(string $code): ?CompetitionRoom
    {
        $room = CompetitionRoom::query()->where('join_code', $code)->whereIn('status', ['lobby', 'live'])->first();
        if (! $room || ((int) ($room->ends_at_ms ?? 0) > 0 && (int) floor(microtime(true) * 1000) >= (int) $room->ends_at_ms)) {
            return null;
        }

        return $room;
    }

    public function join(Request $request): RedirectResponse
    {
        $request->merge(['join_code' => Str::upper(trim((string) $request->input('join_code', '')))]);
        $request->merge(['name' => trim((string) preg_replace('/\s+/u', ' ', (string) $request->input('name', '')))]);
        $data = $request->validate([
            'join_code' => ['required', 'string', 'between:4,6'],
            'name' => ['required', 'string', 'min:2', 'max:40', 'regex:/^[\pL][\pL\s\'.\-]*$/u'],
        ], [
            'join_code.required' => 'Katılım kodunu yaz.',
            'join_code.between' => 'Katılım kodu 4 haneli olmalı.',
            'name.required' => 'Adını ve soyadını yaz.',
            'name.min' => 'Adın çok kısa.',
            'name.max' => 'Adın en fazla 40 harf olabilir.',
            'name.regex' => 'Adında yalnızca harf kullan.',
        ]);

        $room = $this->findRoom($data['join_code']);
        if (! $room) {
            return redirect()->route('public.competition.join')
                ->withErrors(['join_code' => 'Bu kodla açık bir yarışma bulunamadı. Kodu kontrol et.'])
                ->withInput(['kod' => $data['join_code']]);
        }

        $auth = $request->user();
        if ($auth && in_array((int) $auth->id, array_map('intval', (array) ($room->kicked_user_ids ?? [])), true)) {
            return back()->withInput()->withErrors(['join_code' => 'Öğretmen seni bu yarışmadan çıkardı.']);
        }
        if ($auth?->hasRole('guest') && CompetitionParticipant::query()->where('competition_room_id', $room->id)->where('student_user_id', $auth->id)->exists()) {
            return redirect()->route('student.competitions.play', $room);
        }
        if (CompetitionParticipant::query()->where('competition_room_id', $room->id)->count() >= self::MAX_PLAYERS) {
            return back()->withInput()->withErrors(['join_code' => 'Bu yarışma katılımcı sınırına ulaştı.']);
        }

        $displayName = $this->uniqueName($room, $data['name']);
        if ($auth?->hasRole('guest')) {
            $user = $auth;
            $user->forceFill(['name' => $displayName])->save();
        } else {
            $user = User::query()->create(['role' => 'guest', 'name' => $displayName, 'token' => User::makeToken()]);
            Auth::login($user, true);
            $request->session()->regenerate();
        }

        CompetitionParticipant::query()->updateOrCreate(
            ['competition_room_id' => $room->id, 'student_user_id' => $user->id],
            ['user_name' => $displayName, 'joined_at_ms' => (int) floor(microtime(true) * 1000), 'is_spectator' => false]
        );

        return redirect()->route('student.competitions.play', $room);
    }

    public function leave(Request $request): RedirectResponse
    {
        if ($request->user()?->hasRole('guest')) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return redirect()->route('public.competition.join');
    }

    /** Aynı odada aynı ad soyad varsa sıralamada karışmasın diye "(2)", "(3)" eklenir. */
    private function uniqueName(CompetitionRoom $room, string $name): string
    {
        $taken = CompetitionParticipant::query()->where('competition_room_id', $room->id)->pluck('user_name')
            ->map(fn ($n) => mb_strtolower((string) $n, 'UTF-8'))->all();
        $candidate = $name;
        for ($i = 2; in_array(mb_strtolower($candidate, 'UTF-8'), $taken, true); $i++) {
            $candidate = $name.' ('.$i.')';
        }

        return $candidate;
    }
}
