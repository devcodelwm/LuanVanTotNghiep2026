<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('cache_locks');
        Schema::dropIfExists('cache');
        Schema::dropIfExists('job_batches');
        Schema::dropIfExists('failed_jobs');
        Schema::dropIfExists('jobs');
        Schema::dropIfExists('sessions');
        Schema::dropIfExists('password_reset_tokens');

        if (Schema::hasTable('nguoi_dung')) {
            Schema::table('nguoi_dung', function (Blueprint $table): void {
                if (Schema::hasColumn('nguoi_dung', 'email_verified_at')) {
                    $table->dropColumn('email_verified_at');
                }

                if (Schema::hasColumn('nguoi_dung', 'remember_token')) {
                    $table->dropColumn('remember_token');
                }
            });
        }
    }

    public function down(): void
    {
        // These framework tables/columns are intentionally removed from this project schema.
    }
};
