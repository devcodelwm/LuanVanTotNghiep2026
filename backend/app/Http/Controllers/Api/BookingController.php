<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Booking\CreateBookingRequest;
use App\Http\Requests\Booking\SaveBookingsRequest;
use App\Http\Resources\BookingResource;
use App\Services\BookingService;
use App\Services\IdentityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class BookingController extends Controller
{
    public function __construct(
        private readonly BookingService $bookings,
        private readonly IdentityService $identity,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $email = $request->filled('email') ? Str::lower(trim($request->query('email'))) : null;
        $actor = $this->identity->requireBookingAccess($request, $email, $email === null);

        return response()->json([
            'data' => BookingResource::collection($this->bookings->list($email, $actor))->resolve($request),
        ]);
    }

    public function update(SaveBookingsRequest $request): JsonResponse
    {
        $data = $request->validated();
        $actor = $this->identity->requireBookingAccess($request, $data['email']);
        $bookings = $this->bookings->replace($data['email'], $data['bookings'] ?? [], $actor);

        return response()->json(['data' => BookingResource::collection($bookings)->resolve($request)]);
    }

    public function store(CreateBookingRequest $request): JsonResponse
    {
        $request->validated();
        $actor = $this->identity->userFromRequest($request);
        [$booking, $accountCreated, $duplicate] = $this->bookings->create($request->input('booking'), $actor);

        return response()->json([
            'data' => (new BookingResource($booking))->resolve($request),
            'accountCreated' => $accountCreated,
            'duplicate' => $duplicate,
        ], $duplicate ? 200 : 201);
    }
}
