<?php

namespace App\Http\Requests\Review;

use Illuminate\Foundation\Http\FormRequest;

class SaveReviewsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge(['reviews' => $this->input('reviews', $this->input('data', []))]);
    }

    public function rules(): array
    {
        return ['reviews' => ['required', 'array']];
    }
}
