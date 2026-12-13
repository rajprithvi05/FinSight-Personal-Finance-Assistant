$ErrorActionPreference = "Stop"

$repositoryRoot = Split-Path -Parent $PSScriptRoot
$environmentFile = Join-Path $repositoryRoot ".env"
if (-not (Test-Path $environmentFile)) {
    throw "Copy .env.example to .env before loading local settings."
}

foreach ($line in [IO.File]::ReadAllLines($environmentFile)) {
    if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$') {
        $name = $Matches[1]
        $value = $Matches[2].Trim()
        if ($value.Length -ge 2 -and (
            ($value.StartsWith('"') -and $value.EndsWith('"')) -or
            ($value.StartsWith("'") -and $value.EndsWith("'"))
        )) {
            $value = $value.Substring(1, $value.Length - 2)
        }
        [Environment]::SetEnvironmentVariable($name, $value, "Process")
    }
}

if (-not $env:DB_URL) {
    $env:DB_URL = "jdbc:postgresql://localhost:5432/finsight"
}
if (-not $env:AI_DB_URL) {
    $env:AI_DB_URL = $env:DB_URL
}

Write-Output "Loaded FinSight local settings into this PowerShell process."
