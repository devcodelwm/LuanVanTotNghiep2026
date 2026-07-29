<?php

namespace App\Http\Middleware;

use App\Services\IdentityService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RequireRole
{
    public function __construct(private readonly IdentityService $identity) {}

    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $this->identity->userFromRequest($request);

        if (! $user) {
            return response()->json(['message' => 'Chua dang nhap.'], 401);
        }

        $role = $this->identity->frontendRole($user->role?->ma_vai_tro);
        $allowedRoles = array_map(fn ($value) => strtolower(trim($value)), $roles);

        if ($role !== 'admin' && ! in_array($role, $allowedRoles, true)) {
            return response()->json(['message' => 'Khong co quyen thuc hien thao tac nay.'], 403);
        }

        $request->attributes->set('homer_user', $user);
        $request->setUserResolver(fn () => $user);

        return $next($request);
    }
}
