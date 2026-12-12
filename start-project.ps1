$projectRoot = "C:\dev\AI-PR-Intelligence-System"

$apiPath = Join-Path $projectRoot "apps\api"
$webPath = Join-Path $projectRoot "apps\web"

$backendRunning = Get-NetTCPConnection -LocalPort 5000 -State Listen -ErrorAction SilentlyContinue
$frontendRunning = Get-NetTCPConnection -LocalPort 5173 -State Listen -ErrorAction SilentlyContinue

if (-not $backendRunning) {
    Start-Process powershell.exe -ArgumentList @(
        "-NoExit",
        "-Command",
        "Set-Location '$apiPath'; npm run dev"
    )
    Write-Host "Backend starting..."
} else {
    Write-Host "Backend already running on port 5000."
}

if (-not $frontendRunning) {
    Start-Process powershell.exe -ArgumentList @(
        "-NoExit",
        "-Command",
        "Set-Location '$webPath'; npm run dev -- --host 127.0.0.1"
    )
    Write-Host "Frontend starting..."
} else {
    Write-Host "Frontend already running on port 5173."
}
