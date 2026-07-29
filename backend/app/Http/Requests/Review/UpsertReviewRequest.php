<?php

namespace App\Http\Requests\Review;

use Illuminate\Foundation\Http\FormRequest;

class UpsertReviewRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if (! $this->has('review')) {
            $this->merge(['review' => $this->all()]);
        }
    }

    public function rules(): array
    {
        return [
            'review' => ['required', 'array'],
            'review.bookingCode' => ['required', 'string'],
            'review.stars' => ['nullable', 'integer', 'between:1,5'],
            'review.rating' => ['nullable', 'integer', 'between:1,5'],
            'review.comment' => ['nullable', 'string'],
            'review.image' => ['nullable', 'string', 'max:2048'],
            'review.images' => ['nullable', 'array', 'max:6'],
            'review.images.*' => ['string', 'max:2048'],
            'image_files' => ['nullable', 'array', 'max:6'],
            'image_files.*' => ['file', 'image', 'mimes:jpg,jpeg,png,webp,gif', 'max:3072'],
        ];
    }
}
