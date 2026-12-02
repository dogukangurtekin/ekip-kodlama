<?php

namespace Tests\Feature;

use App\Models\CompetitionParticipant;
use App\Models\CompetitionRoom;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class EkipAkisTest extends TestCase
{
    use RefreshDatabase;

    private function teacher(): User
    {
        return User::create(['role' => 'teacher', 'name' => 'Öğretmen', 'token' => User::makeToken()]);
    }

    private function room(User $t, array $o = []): CompetitionRoom
    {
        return CompetitionRoom::create($o + [
            'teacher_user_id' => $t->id, 'game_slug' => 'algoritma-adalari', 'game_name' => 'Ekip Görevi · Algoritma Adaları',
            'mode' => 'team', 'team_size' => 2, 'team_assign' => 'auto', 'code_visibility' => 'after_run',
            'level_from' => 1, 'level_to' => 3, 'duration_seconds' => 600, 'join_code' => 'AB23', 'status' => 'lobby',
        ]);
    }

    public function test_acilis_sayfasinda_iki_giris_var_ve_hesap_istemez(): void
    {
        $this->get('/')->assertOk()->assertSee('Öğretmen / Yönetici')->assertSee('Öğrenci')->assertDontSee('type="password"', false);
    }

    public function test_ogretmen_anonim_kimlikle_baslar_ve_4_haneli_kodlu_oda_kurar(): void
    {
        $this->post('/ogretmen/basla')->assertRedirect(route('competitions.index'));
        $this->assertDatabaseHas('users', ['role' => 'teacher']);
        $this->post('/ogretmen/oda', ['team_size' => 3, 'level_from' => 1, 'level_to' => 4, 'duration_minutes' => 8, 'team_assign' => 'auto', 'code_visibility' => 'hidden'])
            ->assertRedirect();
        $room = CompetitionRoom::firstOrFail();
        $this->assertSame(4, strlen($room->join_code));
        $this->assertSame(3, $room->team_size);
        $this->assertSame(480, $room->duration_seconds);
        $this->assertSame('lobby', $room->status);
    }

    public function test_ogretmen_sayfalari_kimliksiz_kapali(): void
    {
        $this->get('/ogretmen')->assertRedirect(route('home'));
        $this->post('/ogretmen/oda', [])->assertRedirect(route('home'));
    }

    public function test_baska_ogretmen_odaya_erisemez(): void
    {
        $room = $this->room($this->teacher());
        $this->actingAs($this->teacher())->get(route('competitions.room.show', $room))->assertForbidden();
    }

    public function test_ogrenci_kod_ve_adla_katilir_yanlis_kod_ve_gecersiz_ad_reddedilir(): void
    {
        $room = $this->room($this->teacher());
        $this->post('/katil', ['join_code' => 'ZZZZ', 'name' => 'Ayşe Yılmaz'])->assertRedirect(route('public.competition.join'));
        $this->post('/katil', ['join_code' => 'ab23', 'name' => 'A1'])->assertSessionHasErrors('name');
        $this->post('/katil', ['join_code' => 'ab23', 'name' => 'Ayşe Yılmaz'])->assertRedirect(route('student.competitions.play', $room));
        $this->assertDatabaseHas('competition_participants', ['competition_room_id' => $room->id, 'user_name' => 'Ayşe Yılmaz']);
        $this->get(route('student.competitions.play', $room))->assertOk()->assertSee('teamApp', false);
    }

    public function test_ayni_ad_ikinci_kisiye_numara_eklenir(): void
    {
        $this->room($this->teacher());
        $this->post('/katil', ['join_code' => 'AB23', 'name' => 'Ali Veli']);
        $this->flushSession();
        $this->app['auth']->forgetGuards();
        $this->post('/katil', ['join_code' => 'AB23', 'name' => 'Ali Veli']);
        $this->assertEqualsCanonicalizing(['Ali Veli', 'Ali Veli (2)'], CompetitionParticipant::pluck('user_name')->all());
    }

    public function test_ogrenci_ogretmen_sayfasina_giremez(): void
    {
        $this->room($this->teacher());
        $this->post('/katil', ['join_code' => 'AB23', 'name' => 'Ayşe Yılmaz']);
        $this->get('/ogretmen')->assertRedirect(route('home'));
    }

    public function test_lobide_ekip_kurulur_atilan_ogrenci_silinir_ve_baslatilir(): void
    {
        $t = $this->teacher();
        $room = $this->room($t);
        $ids = [];
        foreach (['Ali Veli', 'Ayşe Yılmaz', 'Can Demir', 'Elif Kaya'] as $n) {
            $this->flushSession();
            $this->app['auth']->forgetGuards();
            $this->post('/katil', ['join_code' => 'AB23', 'name' => $n]);
            $ids[$n] = CompetitionParticipant::where('user_name', $n)->value('student_user_id');
        }

        $this->actingAs($t);
        $state = $this->getJson(route('competitions.team.state', $room))->assertOk()->json();
        $this->assertCount(2, $state['teams']);

        $this->postJson(route('competitions.room.kick', [$room, $ids['Elif Kaya']]))->assertOk()->assertJson(['ok' => true]);
        $this->assertSame(3, $room->participants()->count());
        $this->assertContains((int) $ids['Elif Kaya'], $room->fresh()->kicked_user_ids);

        $this->actingAs($t)->post(route('competitions.room.launch', $room));
        $this->assertSame('live', $room->fresh()->status);
        $this->assertGreaterThan(0, (int) $room->fresh()->ends_at_ms);
    }

    public function test_tek_ogrenciyle_baslatilamaz(): void
    {
        $t = $this->teacher();
        $room = $this->room($t);
        $this->post('/katil', ['join_code' => 'AB23', 'name' => 'Ali Veli']);
        $this->flushSession();
        $this->app['auth']->forgetGuards();
        $this->actingAs($t)->post(route('competitions.room.launch', $room))->assertSessionHasErrors('launch');
        $this->assertSame('lobby', $room->fresh()->status);
    }

    public function test_ogrenci_ekip_durumunu_gorur_ve_baska_odaya_erisemez(): void
    {
        $t = $this->teacher();
        $room = $this->room($t);
        $other = $this->room($t, ['join_code' => 'CD45']);
        $this->post('/katil', ['join_code' => 'AB23', 'name' => 'Ali Veli']);
        $this->getJson(route('student.competitions.team.state', $room))->assertOk();
        $this->getJson(route('student.competitions.team.state', $other))->assertForbidden();
    }

    public function test_kurtarma_baglantisi_ogretmeni_geri_getirir_bitir_rapor_sil(): void
    {
        $t = $this->teacher();
        $room = $this->room($t);
        $this->get(route('teacher.recover', 'yanlis'))->assertNotFound();
        $this->get(route('teacher.recover', $t->token))->assertRedirect(route('competitions.index'));
        $this->post(route('competitions.room.finish', $room))->assertRedirect();
        $this->assertSame('finished', $room->fresh()->status);
        $this->get(route('competitions.room.report', $room))->assertOk();
        $this->get(route('competitions.room.report.csv', $room))->assertOk();
        $this->delete(route('competitions.room.destroy', $room))->assertRedirect(route('competitions.index'));
    }

    public function test_temizle_komutu_eski_odalari_siler(): void
    {
        $room = $this->room($this->teacher());
        $room->forceFill(['created_at' => now()->subDays(30)])->save();
        $this->artisan('ekip:temizle', ['gun' => 14])->assertExitCode(0);
        $this->assertSame(0, CompetitionRoom::withTrashed()->count());
    }
}
