<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BookingController;
use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\FavoriteController;
use App\Http\Controllers\Api\HomestayCatalogController;
use App\Http\Controllers\Api\HomestayManagementController;
use App\Http\Controllers\Api\PasswordResetController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\RegistrationController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\RoomHoldController;
use App\Http\Controllers\Api\SePayIpnController;
use App\Http\Controllers\Api\SePayCheckoutController;
use App\Http\Controllers\Api\SePayCancelController;
use App\Http\Controllers\Api\SePayReconcileController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::post('payments/sepay/ipn', SePayIpnController::class)->middleware('throttle:120,1');
    Route::post('payments/sepay/checkout', SePayCheckoutController::class)->middleware('throttle:20,1');
    Route::post('payments/sepay/cancel', SePayCancelController::class)->middleware('throttle:20,1');
    Route::post('payments/sepay/reconcile', SePayReconcileController::class)->middleware('throttle:30,1');
    Route::get('homestay', [HomestayCatalogController::class, 'listings']);
    Route::get('can-homestay/{unit}', [HomestayCatalogController::class, 'showUnit']);
    Route::get('loai-homestay', [HomestayCatalogController::class, 'types']);
    Route::get('metadata', [HomestayCatalogController::class, 'metadata']);
    Route::get('tinh-gia', [HomestayCatalogController::class, 'price']);
    Route::post('availability', [RoomHoldController::class, 'availability'])->middleware('throttle:60,1');
    Route::post('availability/calendar', [RoomHoldController::class, 'calendar'])->middleware('throttle:60,1');
    Route::post('room-holds', [RoomHoldController::class, 'store'])->middleware('throttle:30,1');
    Route::delete('room-holds', [RoomHoldController::class, 'destroy'])->middleware('throttle:30,1');

    Route::middleware('homer.role:admin,manager')->group(function () {
        Route::post('loai-homestay', [HomestayManagementController::class, 'saveType']);
        Route::delete('loai-homestay/{id}', [HomestayManagementController::class, 'deleteType']);
        Route::post('can-homestay', [HomestayManagementController::class, 'saveUnit']);
        Route::delete('can-homestay/{id}', [HomestayManagementController::class, 'deleteUnit']);
        Route::post('ngay-le', [HomestayManagementController::class, 'saveHoliday']);
        Route::delete('ngay-le/{id}', [HomestayManagementController::class, 'deleteHoliday']);
        Route::put('gia-theo-thang', [HomestayManagementController::class, 'saveMonthlyAdjustments']);
        Route::put('ma-giam-gia', [HomestayManagementController::class, 'saveCoupons']);
        Route::post('bao-tri-can', [HomestayManagementController::class, 'saveMaintenance']);
        Route::delete('bao-tri-can/{id}', [HomestayManagementController::class, 'deleteMaintenance']);
        Route::put('reviews', [ReviewController::class, 'update']);
        Route::delete('reviews/{review}', [ReviewController::class, 'destroy']);
    });

    Route::middleware('homer.role:admin')->group(function () {
        Route::get('users', [UserController::class, 'index']);
        Route::put('users', [UserController::class, 'update']);
        Route::put('users/{user}/lock', [UserController::class, 'setLock']);
        Route::put('users/{user}/role', [UserController::class, 'setRole']);
    });
    Route::post('auth/login', [AuthController::class, 'login']);
    Route::post('auth/forgot-password', [PasswordResetController::class, 'sendOtp'])->middleware('throttle:5,1');
    Route::post('auth/reset-password', [PasswordResetController::class, 'resetPassword'])->middleware('throttle:10,1');
    Route::get('auth/me', [AuthController::class, 'me']);
    Route::post('auth/logout', [AuthController::class, 'logout']);
    Route::post('auth/register', [RegistrationController::class, 'sendOtp'])->middleware('throttle:5,1');
    Route::post('auth/register/verify', [RegistrationController::class, 'verifyOtp'])->middleware('throttle:10,1');
    Route::middleware('homer.auth')->group(function () {
        Route::post('profile', [ProfileController::class, 'update']);
        Route::post('profile/password', [ProfileController::class, 'changePassword'])->middleware('throttle:10,1');
        Route::get('favorites', [FavoriteController::class, 'index']);
        Route::put('favorites', [FavoriteController::class, 'update']);
        Route::get('cart', [CartController::class, 'index']);
        Route::put('cart', [CartController::class, 'update']);
        Route::delete('cart', [CartController::class, 'destroy']);
        Route::get('bookings', [BookingController::class, 'index']);
        Route::put('bookings', [BookingController::class, 'update']);
        Route::post('reviews', [ReviewController::class, 'store']);
    });
    // Booking can be submitted by a guest; customerEmail is validated in the request.
    Route::post('bookings', [BookingController::class, 'store'])->middleware('throttle:10,1');
    Route::get('reviews', [ReviewController::class, 'index']);
});
