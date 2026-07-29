<?php

namespace App\Services;

use App\Models\Cart;
use App\Models\HomestayUnit;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class CartService
{
    public function __construct(private readonly IdentityService $identity) {}

    public function itemsForUser(User $user): Collection
    {
        $cart = Cart::query()
            ->with(['items.unit.type', 'items.unit.images'])
            ->firstOrCreate(['nguoi_dung_id' => $user->id, 'trang_thai' => 'dang_mo']);

        return $cart->items;
    }

    public function replace(User $user, array $items): Collection
    {
        DB::transaction(function () use ($user, $items): void {
            $cart = Cart::query()->firstOrCreate([
                'nguoi_dung_id' => $user->id,
                'trang_thai' => 'dang_mo',
            ]);

            $cart->items()->delete();

            foreach ($items as $payload) {
                if (! is_array($payload)) {
                    continue;
                }

                $unitId = (int) ($payload['canId'] ?? $payload['can_homestay_id'] ?? $payload['id'] ?? 0);
                if (! HomestayUnit::query()->whereKey($unitId)->exists()) {
                    continue;
                }

                $checkIn = $this->identity->dateOnly($payload['checkIn'] ?? $payload['ngay_nhan'] ?? now());
                $checkOut = $this->identity->dateOnly(
                    $payload['checkOut'] ?? $payload['ngay_tra'] ?? Carbon::parse($checkIn, IdentityService::TIMEZONE)->addDay()
                );

                $cart->items()->create([
                    'can_homestay_id' => $unitId,
                    'ngay_nhan' => $checkIn,
                    'ngay_tra' => $checkOut,
                ]);
            }
        });

        return $this->itemsForUser($user);
    }

    public function clear(User $user): void
    {
        Cart::query()
            ->where('nguoi_dung_id', $user->id)
            ->where('trang_thai', 'dang_mo')
            ->each(fn (Cart $cart) => $cart->items()->delete());
    }
}
