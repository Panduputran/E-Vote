<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserRole
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next, string $role): Response
    {
        $user = $request->user();

        if (! $user) {
            return redirect()->route('login');
        }

        if ($role === 'admin' && ! $user->isAdmin()) {
            abort(403, 'Akses ditolak. Halaman ini khusus Panitia / Admin Pemilu.');
        }

        if ($role === 'voter' && ! $user->isVoter()) {
            return redirect()->route('admin.dashboard');
        }

        return $next($request);
    }
}
