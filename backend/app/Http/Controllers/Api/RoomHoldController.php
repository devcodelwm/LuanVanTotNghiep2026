<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\RoomAvailabilityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RoomHoldController extends Controller
{
    public function calendar(Request $request, RoomAvailabilityService $availability): JsonResponse
    {
        $data = $request->validate([
            'unitId' => ['required', 'integer', 'exists:can_homestay,id'],
            'from' => ['required', 'date'],
            'to' => ['required', 'date', 'after:from'],
            'holdToken' => ['nullable', 'uuid'],
        ]);

        return response()->json([
            'data' => $availability->calendar(
                (int) $data['unitId'],
                $data['from'],
                $data['to'],
                $data['holdToken'] ?? null,
            ),
        ]);
    }

    public function availability(Request $request, RoomAvailabilityService $availability): JsonResponse
    {
        $data = $request->validate([
            'unitIds' => ['required', 'array', 'min:1'],
            'unitIds.*' => ['integer', 'distinct', 'exists:can_homestay,id'],
            'checkIn' => ['required', 'date'],
            'checkOut' => ['required', 'date', 'after:checkIn'],
            'holdToken' => ['nullable', 'uuid'],
        ]);

        return response()->json([
            'data' => $availability->statuses($data['unitIds'], $data['checkIn'], $data['checkOut'], $data['holdToken'] ?? null),
        ]);
    }

    public function store(Request $request, RoomAvailabilityService $availability): JsonResponse
    {
        $data = $request->validate([
            'unitIds' => ['required', 'array', 'min:1'],
            'unitIds.*' => ['integer', 'distinct', 'exists:can_homestay,id'],
            'checkIn' => ['required', 'date'],
            'checkOut' => ['required', 'date', 'after:checkIn'],
            'holdToken' => ['required', 'uuid'],
        ]);

        return response()->json([
            'data' => $availability->createHold($data['unitIds'], $data['checkIn'], $data['checkOut'], $data['holdToken']),
        ], 201);
    }

    public function destroy(Request $request, RoomAvailabilityService $availability): JsonResponse
    {
        $data = $request->validate(['holdToken' => ['required', 'uuid']]);
        $availability->release($data['holdToken']);

        return response()->json(['data' => true]);
    }
}
