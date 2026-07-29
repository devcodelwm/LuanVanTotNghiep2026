<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\IdentityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function __construct(private readonly IdentityService $identity) {}

    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->validated();
        $user = User::query()
            ->with('role')
            ->where('email', Str::lower(trim($credentials['email'])))
            ->first();

        if (! $user || ! Hash::check($credentials['password'], $user->mat_khau)) {
            throw ValidationException::withMessages(['email' => 'Email hoac mat khau khong chinh xac.']);
        }

        if ($user->bi_khoa) {
            throw ValidationException::withMessages(['email' => 'Tài khoản đã bị khóa.']);
        }

        $data = (new UserResource($user))->resolve($request);

        return response()->json(['data' => $data])->withCookie($this->identity->makeAuthCookie($user));
    }

    public function me(Request $request): JsonResponse
    {
        $user = $this->identity->userFromRequest($request);

        return $user
            ? response()->json(['data' => (new UserResource($user))->resolve($request)])
            : response()->json(['data' => null], 401);
    }

    public function logout(): JsonResponse
    {
        return response()->json(['data' => true])->withCookie($this->identity->forgetAuthCookie());
    }
}
