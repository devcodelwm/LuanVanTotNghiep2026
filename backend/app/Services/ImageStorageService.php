<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use InvalidArgumentException;

class ImageStorageService
{
    private const DATA_URL_PATTERN = '#^data:image/(jpeg|jpg|png|webp|gif);base64,(.+)$#is';

    public function store(UploadedFile $file, string $directory): string
    {
        $extension = strtolower($file->guessExtension() ?: $file->getClientOriginalExtension() ?: 'jpg');
        $extension = $extension === 'jpeg' ? 'jpg' : $extension;
        $filename = Str::uuid()->toString().'.'.$extension;
        $path = $file->storeAs(trim($directory, '/'), $filename, 'public');

        if (! is_string($path) || $path === '') {
            throw new InvalidArgumentException('Khong the luu tep anh.');
        }

        return $path;
    }

    public function storeDataUrl(string $dataUrl, string $directory): ?string
    {
        if (! preg_match(self::DATA_URL_PATTERN, trim($dataUrl), $matches)) {
            return null;
        }

        $binary = base64_decode(preg_replace('/\s+/', '', $matches[2]), true);
        if ($binary === false || $binary === '') {
            return null;
        }

        $extension = strtolower($matches[1]) === 'jpeg' ? 'jpg' : strtolower($matches[1]);
        $path = trim($directory, '/').'/'.Str::uuid()->toString().'.'.$extension;

        return Storage::disk('public')->put($path, $binary) ? $path : null;
    }

    public function normalizeReference(?string $value): ?string
    {
        $value = trim((string) $value);
        if ($value === '' || Str::startsWith(Str::lower($value), 'data:image/')) {
            return null;
        }

        $managedPath = $this->managedPath($value);
        if ($managedPath !== null) {
            return $managedPath;
        }

        return filter_var($value, FILTER_VALIDATE_URL) && preg_match('#^https?://#i', $value)
            ? $value
            : null;
    }

    public function url(?string $value): ?string
    {
        $value = trim((string) $value);
        if ($value === '') {
            return null;
        }

        if (Str::startsWith(Str::lower($value), 'data:image/')) {
            return null;
        }

        if (preg_match('#^https?://#i', $value)) {
            return $value;
        }

        $path = $this->managedPath($value);
        if ($path === null) {
            return $value;
        }

        $baseUrl = app()->runningInConsole()
            ? rtrim((string) config('app.url'), '/')
            : rtrim(request()->getSchemeAndHttpHost(), '/');

        return $baseUrl.'/storage/'.ltrim($path, '/');
    }

    public function delete(?string $value): bool
    {
        $path = $this->managedPath($value);

        return $path !== null && Storage::disk('public')->exists($path)
            ? Storage::disk('public')->delete($path)
            : false;
    }

    public function deleteMany(iterable $values): void
    {
        collect($values)
            ->map(fn ($value) => $this->managedPath(is_string($value) ? $value : null))
            ->filter()
            ->unique()
            ->each(fn (string $path) => Storage::disk('public')->delete($path));
    }

    public function managedPath(?string $value): ?string
    {
        $value = trim((string) $value);
        if ($value === '' || Str::startsWith(Str::lower($value), 'data:')) {
            return null;
        }

        if (preg_match('#^https?://#i', $value)) {
            $urlPath = parse_url($value, PHP_URL_PATH);
            if (! is_string($urlPath) || ! Str::startsWith($urlPath, '/storage/')) {
                return null;
            }
            $value = Str::after($urlPath, '/storage/');
        } else {
            $value = preg_replace('#^/?storage/#i', '', $value);
        }

        $value = ltrim(str_replace('\\', '/', $value), '/');
        if ($value === '' || Str::contains($value, ['../', '/..'])) {
            return null;
        }

        return $value;
    }
}
