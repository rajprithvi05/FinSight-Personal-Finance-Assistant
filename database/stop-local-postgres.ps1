$ErrorActionPreference = "Stop"

$postgresRoot = if ($env:FINSIGHT_PG_ROOT) { $env:FINSIGHT_PG_ROOT } else { "D:\PostgreSQL" }
$pgCtl = Join-Path $postgresRoot "16\pgsql\bin\pg_ctl.exe"
$dataDirectory = Join-Path $postgresRoot "data"

if (-not (Test-Path $pgCtl) -or -not (Test-Path $dataDirectory)) {
    throw "PostgreSQL binaries or data directory were not found under $postgresRoot"
}

$previousErrorPreference = $ErrorActionPreference
$ErrorActionPreference = "Continue"
& $pgCtl -D $dataDirectory status *> $null
$serverStatus = $LASTEXITCODE
$ErrorActionPreference = $previousErrorPreference
if ($serverStatus -ne 0) {
    Write-Output "Local PostgreSQL is already stopped."
    exit 0
}

$ErrorActionPreference = "Continue"
& $pgCtl -D $dataDirectory stop -m fast
$stopExitCode = $LASTEXITCODE
$ErrorActionPreference = $previousErrorPreference
if ($stopExitCode -ne 0) {
    throw "PostgreSQL did not stop cleanly."
}
