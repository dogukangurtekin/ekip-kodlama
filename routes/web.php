<?php

use App\Http\Controllers\CompetitionController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\TeamCompetitionController;
use Illuminate\Support\Facades\Route;

Route::get('/', [HomeController::class, 'home'])->name('home');

// Öğrenci: kod + ad soyad (hesap yok)
Route::get('/katil', [HomeController::class, 'joinForm'])->middleware('throttle:60,1')->name('public.competition.join');
Route::post('/katil', [HomeController::class, 'join'])->middleware('throttle:30,1')->name('public.competition.join.post');
Route::post('/katil/ayril', [HomeController::class, 'leave'])->name('public.competition.leave');

// Öğretmen: anonim kimlik açar, başka cihazdan kurtarma bağlantısıyla döner
Route::post('/ogretmen/basla', [HomeController::class, 'startTeacher'])->middleware('throttle:20,60')->name('teacher.start');
Route::get('/ogretmen/kurtar/{token}', [HomeController::class, 'recover'])->middleware('throttle:20,1')->name('teacher.recover');

Route::middleware('role:teacher')->group(function () {
    Route::get('/ogretmen', [CompetitionController::class, 'index'])->name('competitions.index');
    Route::post('/ogretmen/oda', [CompetitionController::class, 'store'])->middleware('throttle:30,60')->name('competitions.store');
    Route::get('/ogretmen/oda/{room}', [CompetitionController::class, 'showRoom'])->name('competitions.room.show')->where('room', '[0-9]+');
    Route::post('/ogretmen/oda/{room}/baslat', [CompetitionController::class, 'launch'])->name('competitions.room.launch');
    Route::get('/ogretmen/oda/{room}/durum', [CompetitionController::class, 'roomStatus'])->name('competitions.room.status');
    Route::get('/ogretmen/oda/{room}/rapor', [CompetitionController::class, 'report'])->name('competitions.room.report');
    Route::get('/ogretmen/oda/{room}/rapor.csv', [CompetitionController::class, 'reportCsv'])->name('competitions.room.report.csv');
    Route::post('/ogretmen/oda/{room}/at/{userId}', [CompetitionController::class, 'kick'])->whereNumber('userId')->middleware('throttle:120,1')->name('competitions.room.kick');
    Route::post('/ogretmen/oda/{room}/bitir', [CompetitionController::class, 'finish'])->name('competitions.room.finish');
    Route::delete('/ogretmen/oda/{room}', [CompetitionController::class, 'destroy'])->name('competitions.room.destroy');

    Route::get('/ogretmen/oda/{room}/ekip/durum', [TeamCompetitionController::class, 'teacherState'])->name('competitions.team.state');
    Route::post('/ogretmen/oda/{room}/ekip/ata', [TeamCompetitionController::class, 'assign'])->name('competitions.team.assign');
    Route::post('/ogretmen/oda/{room}/ekip/karistir', [TeamCompetitionController::class, 'shuffle'])->name('competitions.team.shuffle');
    Route::post('/ogretmen/oda/{room}/ekip/ipucu', [TeamCompetitionController::class, 'hint'])->name('competitions.team.hint');
});

Route::middleware('role:guest')->group(function () {
    Route::get('/ogrenci/oda/{room}', [CompetitionController::class, 'studentPlay'])->name('student.competitions.play')->where('room', '[0-9]+');
    Route::get('/ogrenci/oda/{room}/ekip/durum', [TeamCompetitionController::class, 'studentState'])->middleware('throttle:120,1')->name('student.competitions.team.state')->where('room', '[0-9]+');
    Route::post('/ogrenci/oda/{room}/ekip/program', [TeamCompetitionController::class, 'saveProgram'])->middleware('throttle:60,1')->name('student.competitions.team.program')->where('room', '[0-9]+');
    Route::post('/ogrenci/oda/{room}/ekip/sonuc', [TeamCompetitionController::class, 'submitResult'])->middleware('throttle:60,1')->name('student.competitions.team.result')->where('room', '[0-9]+');
    Route::post('/ogrenci/oda/{room}/ekip/mesaj', [TeamCompetitionController::class, 'message'])->middleware('throttle:30,1')->name('student.competitions.team.message')->where('room', '[0-9]+');
});
