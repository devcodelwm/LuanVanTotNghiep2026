<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\BookingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SePayCancelController extends Controller
{
    public function __invoke(Request $request, BookingService $bookings): JsonResponse
    {
        $data = $request->validate([
            'booking_code' => ['required', 'string', 'max:30'],
            'customer_email' => ['required', 'email', 'max:191'],
            'payment_status' => ['nullable', 'in:failed,cancelled'],
        ]);

        return response()->json(['data' => [
            // A cancelled checkout is also a failed payment: keep the order
            // for history and release its room hold.
            'cancelled' => $bookings->markPaymentFailed($data['booking_code'], $data['customer_email']),
            'status' => 'thanh_toan_that_bai',
        ]]);
    }
}
