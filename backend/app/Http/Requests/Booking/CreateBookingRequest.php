<?php

namespace App\Http\Requests\Booking;

use Illuminate\Foundation\Http\FormRequest;

class CreateBookingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'booking' => ['required', 'array'],
            'booking.customerName' => ['required', 'string', 'max:255'],
            'booking.customerEmail' => ['required', 'email', 'max:191'],
            'booking.customerPhone' => ['required', 'regex:/^0[0-9]{9}$/'],
            'booking.nationality' => ['nullable', 'string', 'max:80'],
            'booking.checkIn' => ['required', 'date'],
            'booking.checkOut' => ['required', 'date', 'after:booking.checkIn'],
            'booking.requestId' => ['nullable', 'uuid'],
            'booking.holdToken' => ['nullable', 'uuid'],
            'booking.chi_tiet_don_dat' => ['required', 'array', 'min:1'],
            'booking.chi_tiet_don_dat.*.can_homestay_id' => ['required', 'integer', 'distinct', 'exists:can_homestay,id'],
        ];
    }
}
