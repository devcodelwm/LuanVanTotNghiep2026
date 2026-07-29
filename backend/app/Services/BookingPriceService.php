<?php

namespace App\Services;

use App\Models\Holiday;
use App\Models\HomestayType;
use App\Models\MonthlyPriceAdjustment;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;

class BookingPriceService
{
    public function calculate(int $homestayTypeId, string $checkIn, string $checkOut, int $quantity = 1): ?array
    {
        $type = HomestayType::query()->find($homestayTypeId);

        if (! $type) {
            return null;
        }

        $start = CarbonImmutable::parse($checkIn, 'Asia/Ho_Chi_Minh')->startOfDay();
        $end = CarbonImmutable::parse($checkOut, 'Asia/Ho_Chi_Minh')->startOfDay();

        if ($end->lessThanOrEqualTo($start)) {
            return null;
        }

        $quantity = max(1, $quantity);
        $nights = $start->diffInDays($end);
        $monthlyAdjustments = MonthlyPriceAdjustment::query()->pluck('ty_le_dieu_chinh', 'thang');
        $holidays = Holiday::query()->get();

        $baseTotal = 0;
        $weekendSurchargeTotal = 0;
        $holidaySurchargeTotal = 0;
        $regularNights = 0;
        $weekendNights = 0;
        $holidayNights = 0;

        for ($date = $start; $date->lessThan($end); $date = $date->addDay()) {
            $nightlyBasePrice = $this->nightlyBasePrice((int) $type->gia_goc, $date, $monthlyAdjustments);
            $baseTotal += $nightlyBasePrice;

            if ($this->isHolidayNight($date, $holidays)) {
                $holidayNights++;
                $holidaySurchargeTotal += $this->surcharge($nightlyBasePrice, (float) $type->gia_tri_phu_thu_ngay_le);
                continue;
            }

            if (in_array($date->dayOfWeekIso, [5, 6], true)) {
                $weekendNights++;
                $weekendSurchargeTotal += $this->surcharge($nightlyBasePrice, (float) $type->gia_tri_phu_thu_cuoi_tuan);
                continue;
            }

            $regularNights++;
        }

        $baseTotal *= $quantity;
        $weekendSurchargeTotal *= $quantity;
        $holidaySurchargeTotal *= $quantity;

        $subtotal = (int) round($baseTotal + $weekendSurchargeTotal + $holidaySurchargeTotal);
        $vatRate = 0.08;
        $vatAmount = (int) round($subtotal * $vatRate);
        $grandTotal = $subtotal + $vatAmount;

        return [
            'baseTotal' => (int) round($baseTotal),
            'weekendSurchargeTotal' => (int) round($weekendSurchargeTotal),
            'holidaySurchargeTotal' => (int) round($holidaySurchargeTotal),
            'subtotalBeforeVat' => $subtotal,
            'vatRate' => $vatRate,
            'vatAmount' => $vatAmount,
            'grandTotal' => $grandTotal,
            'nights' => $nights,
            'regularNights' => $regularNights,
            'weekendNights' => $weekendNights,
            'holidayNights' => $holidayNights,
            'quantity' => $quantity,
        ];
    }

    private function nightlyBasePrice(int $basePrice, CarbonImmutable $date, Collection $monthlyAdjustments): float
    {
        $monthlyPercent = (float) ($monthlyAdjustments[$date->month] ?? 0);

        return $basePrice * (1 + $monthlyPercent / 100);
    }

    private function surcharge(float $nightlyBasePrice, float $value): float
    {
        return $nightlyBasePrice * $value / 100;
    }

    private function isHolidayNight(CarbonImmutable $date, Collection $holidays): bool
    {
        $dateString = $date->toDateString();
        $monthDay = $date->format('m-d');

        return $holidays->contains(function (Holiday $holiday) use ($dateString, $monthDay): bool {
            if ($holiday->lap_lai_hang_nam) {
                $startMonthDay = $holiday->ngay_bat_dau->format('m-d');
                $endMonthDay = $holiday->ngay_ket_thuc->format('m-d');

                return $startMonthDay <= $endMonthDay
                    ? $monthDay >= $startMonthDay && $monthDay <= $endMonthDay
                    : $monthDay >= $startMonthDay || $monthDay <= $endMonthDay;
            }

            return $dateString >= $holiday->ngay_bat_dau->toDateString()
                && $dateString <= $holiday->ngay_ket_thuc->toDateString();
        });
    }
}
