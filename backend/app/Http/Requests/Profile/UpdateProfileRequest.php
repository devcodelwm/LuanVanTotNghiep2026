<?php

namespace App\Http\Requests\Profile;

use Illuminate\Foundation\Http\FormRequest;

class UpdateProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'email' => ['required', 'email'],
            'profile' => ['nullable', 'array'],
            'profile.name' => ['nullable', 'string', 'max:255'],
            'profile.email' => ['nullable', 'email'],
            'profile.phone' => ['nullable', 'regex:/^0[0-9]{9}$/'],
            'profile.gender' => ['nullable', 'string', 'max:20'],
            'profile.dob' => ['nullable', 'date'],
            'profile.nationality' => ['nullable', 'string', 'max:80'],
            'profile.address' => ['nullable', 'string'],
            'profile.joinYear' => ['nullable', 'integer', 'between:2000,2100'],
            'avatar' => ['nullable', 'string', 'max:2048'],
            'avatar_file' => ['nullable', 'file', 'image', 'mimes:jpg,jpeg,png,webp,gif', 'max:3072'],
            'remove_avatar' => ['nullable', 'boolean'],
        ];
    }
}
