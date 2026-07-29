<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Cart\UpdateCartRequest;
use App\Http\Resources\CartItemResource;
use App\Services\CartService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CartController extends Controller
{
    public function __construct(private readonly CartService $carts) {}

    public function index(Request $request): JsonResponse
    {
        $items = $this->carts->itemsForUser($request->user());

        return response()->json(['data' => CartItemResource::collection($items)->resolve($request)]);
    }

    public function update(UpdateCartRequest $request): JsonResponse
    {
        $data = $request->validated();
        $items = $this->carts->replace($request->user(), $data['cart'] ?? []);

        return response()->json(['data' => CartItemResource::collection($items)->resolve($request)]);
    }

    public function destroy(Request $request): JsonResponse
    {
        $this->carts->clear($request->user());

        return response()->json(['data' => []]);
    }
}
