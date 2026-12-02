<?php

namespace App\Models;

use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

/** Hesapsız anonim kimlik: öğretmen (oda kuran) ya da misafir (kod + ad ile katılan). */
class User extends Authenticatable
{
    protected $fillable = ['role', 'name', 'token'];

    public function rooms(): HasMany
    {
        return $this->hasMany(CompetitionRoom::class, 'teacher_user_id');
    }

    public function hasRole(string ...$roles): bool
    {
        return in_array($this->role, $roles, true);
    }

    public static function makeToken(): string
    {
        return Str::random(40);
    }
}
