# -----------------------------------------------------------------------------
# Smartflexi Local Dev Startup Script
# Run from: C:\Smartflexi
# Usage:    .\start-local.ps1
# -----------------------------------------------------------------------------

$Root = "C:\Smartflexi"

# --- Load Environment Variables from .env file ---
if (Test-Path "$Root\.env") {
    Get-Content "$Root\.env" | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
            $parts = $line.Split("=", 2)
            $key = $parts[0].Trim()
            $value = $parts[1].Trim()
            if ($value.StartsWith('"') -and $value.EndsWith('"')) {
                $value = $value.Substring(1, $value.Length - 2)
            }
            [System.Environment]::SetEnvironmentVariable($key, $value, "Process")
        }
    }
    Write-Host "  [OK] Environment variables loaded from .env" -ForegroundColor Green
}

Write-Host ""

# --- Step 1: Start WSL infrastructure -----------------------------------------
Write-Host "> Starting WSL infrastructure (PostgreSQL + Redis)..." -ForegroundColor Yellow
wsl -u root bash -c "service postgresql start; service redis-server start; echo 'OK'"
Write-Host "> Keeping WSL alive (6 hours)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "wsl -u root sleep 21600" -WindowStyle Minimized
Start-Sleep 3

# --- Step 2: Verify infrastructure --------------------------------------------
Write-Host "> Verifying infrastructure..." -ForegroundColor Yellow
$pgReady = wsl -u root bash -c "pg_isready -h 127.0.0.1 -p 5432 2>&1"
$redisReady = wsl -u root bash -c "redis-cli ping 2>&1"

if ($pgReady -match "accepting connections" -and $redisReady -match "PONG") {
    Write-Host "  [OK] PostgreSQL: READY" -ForegroundColor Green
    Write-Host "  [OK] Redis:      READY" -ForegroundColor Green
} else {
    Write-Host "  [ERROR] Infrastructure NOT ready. Check WSL." -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "> Starting backend microservices..." -ForegroundColor Yellow

# --- Step 3: Start backend services, gateway, and frontend in separate terminal windows --------------
$services = @(
    @{ name = "auth-service";           workspace = "@smartflexi/auth-service";           port = 3001 },
    @{ name = "organization-service";   workspace = "@smartflexi/organization-service";   port = 3002 },
    @{ name = "hotel-service";          workspace = "@smartflexi/hotel-service";          port = 3003 },
    @{ name = "inventory-service";      workspace = "@smartflexi/inventory-service";      port = 3004 },
    @{ name = "booking-service";        workspace = "@smartflexi/booking-service";        port = 3005 },
    @{ name = "payment-service";        workspace = "@smartflexi/payment-service";        port = 3006 },
    @{ name = "ota-service";            workspace = "@smartflexi/ota-service";            port = 3007 },
    @{ name = "analytics-service";      workspace = "@smartflexi/analytics-service";      port = 3008 },
    @{ name = "notification-service";   workspace = "@smartflexi/notification-service";   port = 3009 },
    @{ name = "workflow-service";       workspace = "@smartflexi/workflow-service";        port = 3010 },
    @{ name = "api-gateway";            workspace = "infrastructure/gateway";            port = 8080 },
    @{ name = "admin-web (frontend)";   workspace = "@smartflexi/admin-web";              port = 4001 }
)

foreach ($svc in $services) {
    $cmd = if ($svc.name -eq "api-gateway") {
        "cd '$Root\infrastructure\gateway'; npm run dev"
    } else {
        "cd '$Root'; npm run dev --workspace=$($svc.workspace)"
    }
    Start-Process powershell -ArgumentList "-NoExit", "-Command", $cmd -WindowStyle Normal
    Write-Host "  [OK] Started $($svc.name) -> http://localhost:$($svc.port)" -ForegroundColor Green
    Start-Sleep 1
}

Write-Host ""
Write-Host "> Waiting 20s for services to initialize..." -ForegroundColor Yellow
Start-Sleep 20

# --- Step 4: Health check all services ---------------------------------------
Write-Host ""
Write-Host "> Running health checks..." -ForegroundColor Yellow
$ports = @(3001, 3002, 3003, 3004, 3005, 3006, 3007, 3008, 3009, 3010, 8080, 4001)
$allHealthy = $true

foreach ($p in $ports) {
    try {
        if ($p -eq 4001) {
            $r = Invoke-WebRequest -Uri "http://localhost:4001/" -TimeoutSec 5 -UseBasicParsing -ErrorAction Stop
            Write-Host "  [OK] Port 4001: admin-web - alive" -ForegroundColor Green
        } elseif ($p -eq 8080) {
            $r = Invoke-WebRequest -Uri "http://localhost:8080/health/live" -TimeoutSec 5 -UseBasicParsing -ErrorAction Stop
            $data = $r.Content | ConvertFrom-Json
            Write-Host "  [OK] Port 8080: api-gateway - $($data.status)" -ForegroundColor Green
        } else {
            $r = Invoke-WebRequest -Uri "http://localhost:${p}/health/live" -TimeoutSec 5 -UseBasicParsing -ErrorAction Stop
            $data = $r.Content | ConvertFrom-Json
            Write-Host "  [OK] Port ${p}: $($data.service) - $($data.status)" -ForegroundColor Green
        }
    } catch {
        Write-Host "  [ERROR] Port ${p}: Not responding yet" -ForegroundColor Red
        $allHealthy = $false
    }
}

Write-Host ""
if ($allHealthy) {
    Write-Host "+----------------------------------------------+" -ForegroundColor Green
    Write-Host "|  [OK]  ALL SERVICES HEALTHY - PLATFORM IS UP |" -ForegroundColor Green
    Write-Host "+----------------------------------------------+" -ForegroundColor Green
} else {
    Write-Host "[WARN] Some services not yet ready." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "  API Gateway:  http://localhost:8080" -ForegroundColor Cyan
Write-Host "  Auth API:     http://localhost:3001/api/v1/auth" -ForegroundColor Cyan
Write-Host "  Hotels API:   http://localhost:3003/api/v1" -ForegroundColor Cyan
Write-Host "  Bookings API: http://localhost:3005/api/v1" -ForegroundColor Cyan
Write-Host "  Admin Web UI: http://localhost:4001" -ForegroundColor Cyan
Write-Host ""
Write-Host "Keeping startup script active to maintain background processes. Press Ctrl+C to terminate all." -ForegroundColor White
Write-Host ""

while ($true) {
    Start-Sleep 3600
}
