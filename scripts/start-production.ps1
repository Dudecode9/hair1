param(
    [ValidateSet("menu", "status", "start", "stop", "restart", "director")]
    [string]$Action = "menu",
    [switch]$SkipChecks
)

$ErrorActionPreference = "Stop"

$projectRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$composeArgs = @("compose", "-f", "docker-compose.yml", "-f", "docker-compose.production.yml")

function Invoke-Compose {
    param([Parameter(ValueFromRemainingArguments = $true)][string[]]$Args)
    & docker @composeArgs @Args
}

function Ensure-EnvFile {
    if (-not (Test-Path ".env")) {
        Copy-Item ".env.production.example" ".env"
        Write-Host "Created .env from .env.production.example."
        Write-Host "Fill real passwords, JWT secrets, domain, and TLS paths in .env, then run this script again."
        exit 1
    }
}

function Get-EnvValue {
    param([string]$Name)

    $line = Get-Content ".env" |
        Where-Object { $_ -match "^\s*$Name\s*=" } |
        Select-Object -First 1

    if (-not $line) {
        return $null
    }

    return (($line -split "=", 2)[1]).Trim()
}

function Show-Status {
    Write-Host ""
    Write-Host "Production server status:"
    Invoke-Compose ps
}

function Start-Server {
    Ensure-EnvFile

    if (-not $SkipChecks) {
        $enableHttps = (Get-EnvValue "ENABLE_HTTPS")
        if ($enableHttps -eq "true") {
            & powershell -ExecutionPolicy Bypass -File .\scripts\check-production-certs.ps1 -EnvFile ".\.env"
        }
        else {
            Write-Host "TLS certificate check skipped because ENABLE_HTTPS is not true."
        }
    }

    Invoke-Compose up --build -d
    if (-not $SkipChecks) {
        & powershell -ExecutionPolicy Bypass -File .\scripts\readiness-check.ps1
    }
    Show-Status
}

function Stop-Server {
    Invoke-Compose down
    Show-Status
}

function Restart-Server {
    Stop-Server
    Start-Server
}

function Bootstrap-Director {
    Ensure-EnvFile

    $email = Read-Host "Admin/director email"
    $securePassword = Read-Host "Admin/director password" -AsSecureString
    $passwordPtr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
    $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPtr)
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPtr)

    if ([string]::IsNullOrWhiteSpace($email)) {
        throw "Email is required."
    }

    if ($password.Length -lt 8) {
        throw "Password must be at least 8 characters long."
    }

    try {
        $env:DIRECTOR_EMAIL = $email.Trim()
        $env:DIRECTOR_PASSWORD = $password
        $env:BOOTSTRAP_ALLOW_EXISTING = "true"

        Invoke-Compose up -d postgres
        Invoke-Compose build backend
        Invoke-Compose run --rm -e DIRECTOR_EMAIL -e DIRECTOR_PASSWORD -e BOOTSTRAP_ALLOW_EXISTING backend node src/createDirector.js
        Show-Status
    }
    finally {
        Remove-Item Env:\DIRECTOR_PASSWORD -ErrorAction SilentlyContinue
        Remove-Item Env:\BOOTSTRAP_ALLOW_EXISTING -ErrorAction SilentlyContinue
    }
}

function Show-Menu {
    while ($true) {
        Show-Status
        Write-Host ""
        Write-Host "Choose action:"
        Write-Host "1. Start production server"
        Write-Host "2. Stop production server"
        Write-Host "3. Restart production server"
        Write-Host "4. Create/update admin + director account"
        Write-Host "5. Refresh status"
        Write-Host "0. Exit"

        $choice = Read-Host "Action"
        switch ($choice) {
            "1" { Start-Server }
            "2" { Stop-Server }
            "3" { Restart-Server }
            "4" { Bootstrap-Director }
            "5" { Show-Status }
            "0" { return }
            default { Write-Host "Unknown action." }
        }
    }
}

Push-Location $projectRoot

try {
    switch ($Action) {
        "status" { Show-Status }
        "start" { Start-Server }
        "stop" { Stop-Server }
        "restart" { Restart-Server }
        "director" { Bootstrap-Director }
        default { Show-Menu }
    }
}
finally {
    Pop-Location
}
