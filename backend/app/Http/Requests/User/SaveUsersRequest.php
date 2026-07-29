<?php

namespace App\Http\Requests\User;

use Illuminate\Foundation\Http\FormRequest;

class SaveUsersRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge(['users' => $this->input('users', $this->input('data', []))]);
    }

    public function rules(): array
    {
        return [
            'users' => ['required', 'array'],
            'users.*' => ['array'],
            'users.*.email' => ['nullable', 'email'],
        ];
    }
}
