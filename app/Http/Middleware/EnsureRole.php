<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

/** Hesapsız rol denetimi: teacher ya da guest değilse açılış sayfasına döner (JSON isteklerinde 403). */
class EnsureRole
{
    public function handle(Request $request, Closure $next, string $role)
    {
        if (! $request->user()?->hasRole($role)) {
            if ($request->expectsJson()) {
                abort(403);
            }

            return redirect()->route('home');
        }

        return $next($request);
    }
}
