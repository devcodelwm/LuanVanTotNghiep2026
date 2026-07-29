<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Favorite\UpdateFavoritesRequest;
use App\Models\HomestayUnit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FavoriteController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json(['data' => $this->favoritesFor($user)]);
    }

    public function update(UpdateFavoritesRequest $request): JsonResponse
    {
        $data = $request->validated();
        $user = $request->user();
        $ids = collect($data['favorites'] ?? [])
            ->filter(fn ($enabled) => (bool) $enabled)
            ->keys()
            ->map(fn ($id) => (int) $id)
            ->filter(fn ($id) => $id > 0 && HomestayUnit::query()->whereKey($id)->exists())
            ->values()
            ->all();

        $user->favorites()->sync($ids);

        return response()->json(['data' => $this->favoritesFor($user)]);
    }

    private function favoritesFor($user)
    {
        return $user->favorites()->pluck('can_homestay.id')
            ->mapWithKeys(fn ($id) => [(string) $id => true]);
    }
}
