<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Ekip Görevi odaları, katılımcılar, ekip programları, ortak çalıştırmalar ve ekip özeti (LMS şemasının ekip moduna indirgenmiş hali). */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('competition_rooms', function (Blueprint $table) {
            $table->id();
            $table->foreignId('teacher_user_id')->constrained('users')->cascadeOnDelete();
            $table->string('game_slug', 60)->default('algoritma-adalari');
            $table->string('game_name', 120);
            $table->string('mode', 10)->default('team');
            $table->unsignedTinyInteger('team_size')->nullable();
            $table->string('team_assign', 10)->default('auto');
            $table->string('code_visibility', 10)->default('after_run');
            $table->unsignedInteger('level_from')->default(1);
            $table->unsignedInteger('level_to')->default(2);
            $table->unsignedInteger('duration_seconds')->default(300);
            $table->string('join_code', 12)->unique();
            $table->boolean('is_open')->default(false);
            $table->boolean('is_public')->default(true);
            $table->string('status', 20)->default('lobby')->index();
            $table->unsignedBigInteger('started_at_ms')->nullable();
            $table->unsignedBigInteger('ends_at_ms')->nullable();
            $table->unsignedBigInteger('finished_at_ms')->nullable();
            $table->json('kicked_user_ids')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('competition_participants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('competition_room_id')->constrained('competition_rooms')->cascadeOnDelete();
            $table->foreignId('student_user_id')->constrained('users')->cascadeOnDelete();
            $table->string('user_name', 150);
            $table->unsignedSmallInteger('team_no')->nullable();
            $table->unsignedTinyInteger('robot_slot')->nullable();
            $table->decimal('progress_percent', 5, 2)->default(0);
            $table->unsignedInteger('current_level_index')->default(0);
            $table->unsignedInteger('xp_earned')->default(0);
            $table->boolean('is_spectator')->default(false);
            $table->unsignedBigInteger('joined_at_ms')->nullable();
            $table->unsignedBigInteger('finished_at_ms')->nullable();
            $table->unsignedBigInteger('last_seen_ms')->nullable();
            $table->timestamps();
            $table->unique(['competition_room_id', 'student_user_id'], 'uq_competition_participant_once');
            $table->index(['competition_room_id', 'team_no'], 'idx_comp_participant_team');
        });

        Schema::create('competition_team_programs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('competition_room_id')->constrained('competition_rooms')->cascadeOnDelete();
            $table->unsignedSmallInteger('team_no');
            $table->unsignedSmallInteger('level_index');
            $table->unsignedTinyInteger('robot_slot');
            $table->foreignId('participant_id')->nullable()->constrained('competition_participants')->nullOnDelete();
            $table->string('lang', 10)->default('python');
            $table->text('code');
            $table->mediumText('blocks_xml')->nullable();
            $table->boolean('is_ready')->default(false);
            $table->unsignedInteger('version')->default(0);
            $table->unsignedInteger('edits')->default(0);
            $table->unsignedBigInteger('updated_at_ms')->nullable();
            $table->timestamps();
            $table->unique(['competition_room_id', 'team_no', 'level_index', 'robot_slot'], 'uq_comp_team_program');
        });

        Schema::create('competition_team_runs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('competition_room_id')->constrained('competition_rooms')->cascadeOnDelete();
            $table->unsignedSmallInteger('team_no');
            $table->unsignedSmallInteger('level_index');
            $table->unsignedInteger('run_seq');
            $table->char('programs_hash', 64);
            $table->json('programs');
            $table->json('votes')->nullable();
            $table->json('result')->nullable();
            $table->boolean('success')->nullable();
            $table->unsignedInteger('ticks')->nullable();
            $table->unsignedInteger('collisions')->nullable();
            $table->unsignedTinyInteger('stars')->nullable();
            $table->unsignedBigInteger('created_at_ms');
            $table->unsignedBigInteger('resolved_at_ms')->nullable();
            $table->timestamps();
            $table->unique(['competition_room_id', 'team_no', 'run_seq'], 'uq_comp_team_run');
        });

        Schema::create('competition_team_scores', function (Blueprint $table) {
            $table->id();
            $table->foreignId('competition_room_id')->constrained('competition_rooms')->cascadeOnDelete();
            $table->unsignedSmallInteger('team_no');
            $table->unsignedSmallInteger('current_level')->default(0);
            $table->unsignedSmallInteger('levels_done')->default(0);
            $table->unsignedInteger('last_run_seq')->default(0);
            $table->unsignedInteger('runs_total')->default(0);
            $table->unsignedInteger('collisions_total')->default(0);
            $table->unsignedInteger('xp_awarded_total')->default(0);
            $table->json('level_stats')->nullable();
            $table->unsignedBigInteger('finished_at_ms')->nullable();
            $table->timestamps();
            $table->unique(['competition_room_id', 'team_no'], 'uq_comp_team_score');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('competition_team_scores');
        Schema::dropIfExists('competition_team_runs');
        Schema::dropIfExists('competition_team_programs');
        Schema::dropIfExists('competition_participants');
        Schema::dropIfExists('competition_rooms');
    }
};
