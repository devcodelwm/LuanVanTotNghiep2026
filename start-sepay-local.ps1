$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backend = Join-Path $root 'backend'
$frontend = Join-Path $root 'frontend'
$cloudflared = Join-Path $backend 'tools\cloudflared.exe'
$tunnelLog = Join-Path $backend 'sepay-cloudflared.err.log'

function Test-LocalPort([int] $Port) {
    return $null -ne (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
}

if (-not (Test-Path $cloudflared)) {
    throw "Khong tim thay cloudflared tai: $cloudflared"
}

if (-not (Test-LocalPort 8000)) {
    $php = (Get-Command php -ErrorAction Stop).Source
    Start-Process -FilePath $php `
        -ArgumentList @('artisan', 'serve', '--host=127.0.0.1', '--port=8000') `
        -WorkingDirectory $backend `
        -WindowStyle Hidden
}

if (-not (Test-LocalPort 5173)) {
    $npm = (Get-Command npm.cmd -ErrorAction Stop).Source
    Start-Process -FilePath $npm `
        -ArgumentList @('run', 'dev', '--', '--host', '127.0.0.1', '--port', '5173') `
        -WorkingDirectory $frontend `
        -WindowStyle Hidden
}

$tunnelProcess = Get-CimInstance Win32_Process |
    Where-Object { $_.Name -eq 'cloudflared.exe' -and $_.CommandLine -match '127\.0\.0\.1:8000' } |
    Select-Object -First 1

if (-not $tunnelProcess) {
    Remove-Item $tunnelLog -Force -ErrorAction SilentlyContinue
    Start-Process -FilePath $cloudflared `
        -ArgumentList @('tunnel', '--url', 'http://127.0.0.1:8000', '--no-autoupdate', '--protocol', 'http2') `
        -WorkingDirectory $backend `
        -WindowStyle Hidden `
        -RedirectStandardOutput (Join-Path $backend 'sepay-cloudflared.out.log') `
        -RedirectStandardError $tunnelLog
}

$publicUrl = $null
for ($attempt = 0; $attempt -lt 30; $attempt++) {
    if (Test-Path $tunnelLog) {
        $match = Select-String -Path $tunnelLog -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' -AllMatches |
            Select-Object -Last 1
        if ($match) {
            $publicUrl = $match.Matches[-1].Value
            break
        }
    }
    Start-Sleep -Seconds 1
}

if (-not $publicUrl) {
    throw "Khong lay duoc URL tunnel. Kiem tra log: $tunnelLog"
}

$ipnUrl = "$publicUrl/api/v1/payments/sepay/ipn"

Write-Host ''
Write-Host 'Frontend:' -ForegroundColor Cyan -NoNewline
Write-Host ' http://localhost:5173'
Write-Host 'Backend: ' -ForegroundColor Cyan -NoNewline
Write-Host ' http://localhost:8000'
Write-Host 'SePay IPN:' -ForegroundColor Green -NoNewline
Write-Host " $ipnUrl"
Write-Host ''
Write-Host 'Copy dong SePay IPN o tren vao trang cau hinh SePay.' -ForegroundColor Yellow
