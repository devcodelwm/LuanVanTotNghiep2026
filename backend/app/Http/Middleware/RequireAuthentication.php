<?php

namespace App\Http\Middleware;

use App\Services\IdentityService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RequireAuthentication
{
    public function __construct(private readonly IdentityService $identity) {}

    public function handle(Request $request, Closure $next): Response
    {
        $user = $this->identity->userFromRequest($request);

        if (! $user) {
            return response()->json(['message' => 'Chua dang nhap hoac tai khoan da bi khoa.'], 401);
        }

        $request->attributes->set('homer_user', $user);
        $request->setUserResolver(fn () => $user);

        return $next($request);
    }
}
