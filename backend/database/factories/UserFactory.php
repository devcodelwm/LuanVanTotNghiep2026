<?php

namespace Database\Factories;

use App\Models\User;
use App\Models\Role;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /**
     * The current password being used by the factory.
     */
    protected static ?string $password;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $roleId = Role::query()->where('ma_vai_tro', 'khach')->value('id')
            ?? Role::query()->create(['ma_vai_tro' => 'khach', 'ten_vai_tro' => 'Khach hang'])->id;

        return [
            'vai_tro_id' => $roleId,
            'ho_ten' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'mat_khau' => static::$password ??= Hash::make('password'),
        ];
    }
}
