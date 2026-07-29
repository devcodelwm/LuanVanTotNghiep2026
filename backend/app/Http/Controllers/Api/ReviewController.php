<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Review\SaveReviewsRequest;
use App\Http\Requests\Review\UpsertReviewRequest;
use App\Http\Resources\ReviewResource;
use App\Models\Review;
use App\Services\ImageStorageService;
use App\Services\ReviewService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ReviewController extends Controller
{
    public function __construct(
        private readonly ReviewService $reviews,
        private readonly ImageStorageService $imageStorage
    ) {}

    public function index(Request $request): JsonResponse
    {
        return response()->json(['data' => ReviewResource::collection($this->reviews->all())->resolve($request)]);
    }

    public function update(SaveReviewsRequest $request): JsonResponse
    {
        $reviews = $this->reviews->replace($request->validated('reviews'));

        return response()->json(['data' => ReviewResource::collection($reviews)->resolve($request)]);
    }

    public function store(UpsertReviewRequest $request): JsonResponse
    {
        $data = $request->validated();
        $payload = $data['review'];
        $existingImages = collect($payload['images'] ?? [])
            ->push($payload['image'] ?? null)
            ->map(fn ($image) => $this->imageStorage->normalizeReference($image))
            ->filter()
            ->unique()
            ->values();
        $newPaths = collect();

        try {
            foreach ($request->file('image_files', []) as $file) {
                $newPaths->push($this->imageStorage->store($file, 'reviews'));
            }

            $allPaths = $existingImages->concat($newPaths)->unique()->values();
            if ($allPaths->count() > 6) {
                throw ValidationException::withMessages([
                    'image_files' => 'Moi danh gia chi duoc luu toi da 6 anh.',
                ]);
            }

            $payload['images'] = $allPaths->all();
            unset($payload['image']);

            $review = DB::transaction(fn () => $this->reviews->persistForUser(
                $payload,
                $request->user()
            ));
        } catch (\Throwable $exception) {
            $this->imageStorage->deleteMany($newPaths);
            throw $exception;
        }

        return response()->json(['data' => (new ReviewResource($review))->resolve($request)], 201);
    }

    public function destroy(Review $review): JsonResponse
    {
        $this->reviews->delete($review->load('booking'));

        return response()->json(['deleted' => true]);
    }
}
