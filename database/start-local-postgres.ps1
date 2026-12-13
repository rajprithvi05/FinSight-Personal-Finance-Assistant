$ErrorActionPreference = "Stop"

$postgresRoot = if ($env:FINSIGHT_PG_ROOT) { $env:FINSIGHT_PG_ROOT } else { "D:\PostgreSQL" }
$postgresBin = Join-Path $postgresRoot "16\pgsql\bin"
$dataDirectory = Join-Path $postgresRoot "data"
$logFile = Join-Path $postgresRoot "postgres.log"
$pgCtl = Join-Path $postgresBin "pg_ctl.exe"
$pgIsReady = Join-Path $postgresBin "pg_isready.exe"

if (-not (Test-Path $pgCtl) -or -not (Test-Path $dataDirectory)) {
    throw "PostgreSQL binaries or data directory were not found under $postgresRoot"
}

$previousErrorPreference = $ErrorActionPreference
$ErrorActionPreference = "Continue"
& $pgCtl -D $dataDirectory status *> $null
$serverStatus = $LASTEXITCODE
$ErrorActionPreference = $previousErrorPreference
if ($serverStatus -eq 0) {
    Write-Output "Local PostgreSQL is already running."
    exit 0
}

$ErrorActionPreference = "Continue"
& $pgCtl -D $dataDirectory -l $logFile -o "-h 127.0.0.1 -p 5432" start
$startExitCode = $LASTEXITCODE
$ErrorActionPreference = $previousErrorPreference
if ($startExitCode -ne 0) {
    throw "PostgreSQL failed to start. Check $logFile"
}

for ($attempt = 0; $attempt -lt 20; $attempt++) {
    $ErrorActionPreference = "Continue"
    & $pgIsReady -h 127.0.0.1 -p 5432 *> $null
    $readyExitCode = $LASTEXITCODE
    $ErrorActionPreference = $previousErrorPreference
    if ($readyExitCode -eq 0) {
        Write-Output "Local PostgreSQL is ready at 127.0.0.1:5432."
        exit 0
    }
    Start-Sleep -Seconds 1
}

throw "PostgreSQL did not become ready. Check $logFile"
