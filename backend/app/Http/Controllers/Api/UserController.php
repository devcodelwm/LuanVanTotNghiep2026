<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\User\SaveUsersRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\UserManagementService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function __construct(
        private readonly UserManagementService $users,
    ) {}

    public function index(Request $request): JsonResponse
    {
        return response()->json([
            'data' => UserResource::collection($this->users->all())->resolve($request),
        ]);
    }

    public function update(SaveUsersRequest $request): JsonResponse
    {
        return response()->json([
            'data' => UserResource::collection($this->users->replace($request->validated('users')))->resolve($request),
        ]);
    }

    public function setLock(Request $request, User $user): JsonResponse
    {
        $data = $request->validate(['isLocked' => ['required', 'boolean']]);
        $savedUser = $this->users->setLocked($user, (bool) $data['isLocked']);

        return response()->json([
            'data' => (new UserResource($savedUser))->resolve($request),
        ]);
    }

    public function setRole(Request $request, User $user): JsonResponse
    {
        $data = $request->validate(['role' => ['required', 'in:admin,manager,user']]);
        $savedUser = $this->users->setRole($user, $data['role']);

        return response()->json([
            'data' => (new UserResource($savedUser))->resolve($request),
        ]);
    }

}
