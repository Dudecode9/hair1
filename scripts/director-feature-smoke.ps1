param(
    [string]$BaseUrl = "http://localhost",
    [string]$DirectorEmail = "director@gmail.com",
    [string]$DirectorPassword = "diR!8812"
)

$ErrorActionPreference = "Stop"
$Origin = ([Uri]$BaseUrl).GetLeftPart([System.UriPartial]::Authority)

function Invoke-JsonRequest {
    param(
        [string]$Method,
        [string]$Url,
        [Microsoft.PowerShell.Commands.WebRequestSession]$Session,
        [object]$Body = $null
    )

    $params = @{
        Method = $Method
        Uri = $Url
        WebSession = $Session
        ContentType = "application/json"
        Headers = @{ Origin = $Origin }
        UseBasicParsing = $true
        TimeoutSec = 20
    }

    if ($null -ne $Body) {
        $params.Body = ($Body | ConvertTo-Json -Compress)
    }

    $response = Invoke-WebRequest @params
    return $response.Content | ConvertFrom-Json
}

$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession

Invoke-JsonRequest -Method "POST" -Url "$BaseUrl/api/auth/login/director" -Session $session -Body @{
    email = $DirectorEmail
    password = $DirectorPassword
} | Out-Null
Write-Host "[PASS] director login"

$categorySettings = Invoke-JsonRequest -Method "GET" -Url "$BaseUrl/api/director/category-priorities" -Session $session
$networkPriority = ($categorySettings.settings | Where-Object { $_.category -eq "network" }).priority
if (-not $networkPriority) {
    throw "network category priority not found"
}
Write-Host "[PASS] category priority settings"

$services = Invoke-JsonRequest -Method "GET" -Url "$BaseUrl/api/services" -Session $session
$service = $services.services | Select-Object -First 1
if (-not $service.id) {
    throw "active service not found"
}
Write-Host "[PASS] active service available"

$ticket = Invoke-JsonRequest -Method "POST" -Url "$BaseUrl/api/tickets/submit" -Session $session -Body @{
    email = "smoke-director-feature@example.com"
    clientName = "Smoke Client"
    phone = "+70000000000"
    serviceId = $service.id
    category = "network"
    message = "Smoke check ticket without user priority"
}
if ($ticket.ticket.priority -ne $networkPriority) {
    throw "ticket priority was not assigned from category"
}
Write-Host "[PASS] ticket created without user priority"

$updatedTicket = Invoke-JsonRequest -Method "PATCH" -Url "$BaseUrl/api/director/tickets/$($ticket.ticket.id)/priority" -Session $session -Body @{
    priority = "critical"
}
if ($updatedTicket.ticket.priority -ne "critical") {
    throw "director priority update failed"
}
Write-Host "[PASS] director ticket priority update"

$backup = Invoke-JsonRequest -Method "POST" -Url "$BaseUrl/api/director/backups" -Session $session -Body @{}
if (-not $backup.backup.fileName) {
    throw "backup file name missing"
}
Write-Host "[PASS] backup create"

$backups = Invoke-JsonRequest -Method "GET" -Url "$BaseUrl/api/director/backups" -Session $session
if (-not ($backups.backups | Where-Object { $_.fileName -eq $backup.backup.fileName })) {
    throw "created backup not listed"
}
Write-Host "[PASS] backup list"

$settings = Invoke-JsonRequest -Method "PUT" -Url "$BaseUrl/api/director/backups/settings" -Session $session -Body @{
    enabled = $false
    intervalMinutes = 60
}
if ($settings.settings.intervalMinutes -ne 60) {
    throw "backup settings update failed"
}
Write-Host "[PASS] backup settings"

$restore = Invoke-JsonRequest -Method "POST" -Url "$BaseUrl/api/director/backups/$($backup.backup.fileName)/restore" -Session $session -Body @{
    password = $DirectorPassword
    confirmation = "RESTORE"
}
if (-not $restore.restore.fileName) {
    throw "backup restore failed"
}
Write-Host "[PASS] backup restore"
