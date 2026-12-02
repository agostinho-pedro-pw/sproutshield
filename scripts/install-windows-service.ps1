#Requires -RunAsAdministrator
<#
.SYNOPSIS
    Installs SproutShield Child Agent as a Windows Service.

.DESCRIPTION
    Publishes the Service project, copies the Lighthouse Keeper model into the
    output directory, and registers SproutShieldChild as a Windows Service.

.PARAMETER RepoRoot
    Path to the sproutshield repository. Defaults to the parent of this script.

.PARAMETER ServiceUser
    Optional local user to run the service as. Defaults to LocalSystem.

.PARAMETER ServicePassword
    Password for the service user.

.EXAMPLE
    .\scripts\install-windows-service.ps1

.EXAMPLE
    .\scripts\install-windows-service.ps1 -ServiceUser "SproutShieldSvc" -ServicePassword "P@ssw0rd!"
#>
param(
    [string]$RepoRoot = "$PSScriptRoot\..",
    [string]$ServiceUser = "NT AUTHORITY\SYSTEM",
    [string]$ServicePassword = ""
)

$ErrorActionPreference = "Stop"

$ServiceName = "SproutShieldChild"
$ServiceDisplayName = "SproutShield Child Agent"
$ServiceProject = Join-Path $RepoRoot "apps\child-windows\src\SproutShield.ChildWindows.Service"
$PublishDir = Join-Path $ServiceProject "bin\Release\net8.0-windows\win-x64\publish"
$KeeperDir = Join-Path $RepoRoot "keeper"

function Test-Admin {
    $identity = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = New-Object Security.Principal.WindowsPrincipal($identity)
    return $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

if (-not (Test-Admin)) {
    Write-Error "This script must be run as Administrator. Right-click PowerShell and select 'Run as administrator'."
}

# Ensure the model is present.
if (-not (Test-Path (Join-Path $KeeperDir "keeper.onnx"))) {
    Write-Host "Lighthouse Keeper model not found. Fetching..." -ForegroundColor Yellow
    $fetchScript = Join-Path $RepoRoot "scripts\fetch-keeper.ps1"
    & $fetchScript -OutputDir $KeeperDir
}

# Stop and remove existing service.
$existing = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
if ($existing) {
    Write-Host "Stopping existing service..." -ForegroundColor Yellow
    Stop-Service -Name $ServiceName -Force -ErrorAction SilentlyContinue
    sc.exe delete $ServiceName | Out-Null
    Start-Sleep -Seconds 2
}

# Publish the service.
Write-Host "Publishing SproutShield Child Service..." -ForegroundColor Cyan
Push-Location $ServiceProject
try {
    dotnet publish -c Release -r win-x64 --self-contained false -p:PublishSingleFile=true -o $PublishDir
    if ($LASTEXITCODE -ne 0) {
        throw "dotnet publish failed with exit code $LASTEXITCODE"
    }
}
finally {
    Pop-Location
}

# Copy model into publish dir.
Write-Host "Copying Lighthouse Keeper model..." -ForegroundColor Cyan
$PublishKeeperDir = Join-Path $PublishDir "keeper"
New-Item -ItemType Directory -Force -Path $PublishKeeperDir | Out-Null
Copy-Item -Path "$KeeperDir\*" -Destination $PublishKeeperDir -Force

$Executable = Join-Path $PublishDir "SproutShield.ChildWindows.Service.exe"
if (-not (Test-Path $Executable)) {
    throw "Service executable not found: $Executable"
}

# Install the service.
Write-Host "Installing Windows service..." -ForegroundColor Cyan
if ($ServiceUser -eq "NT AUTHORITY\SYSTEM" -or $ServiceUser -eq "LocalSystem") {
    sc.exe create $ServiceName binPath= "$Executable" start= auto displayname= "$ServiceDisplayName" | Out-Null
}
else {
    sc.exe create $ServiceName binPath= "$Executable" start= auto displayname= "$ServiceDisplayName" obj= "$ServiceUser" password= "$ServicePassword" | Out-Null
}

if ($LASTEXITCODE -ne 0) {
    throw "sc.exe create failed with exit code $LASTEXITCODE"
}

# Start the service.
Write-Host "Starting service..." -ForegroundColor Cyan
Start-Service -Name $ServiceName

Write-Host "SproutShield Child Agent installed and started." -ForegroundColor Green
Write-Host "Executable: $Executable" -ForegroundColor Gray
Write-Host "Use 'Get-Service $ServiceName' to check status." -ForegroundColor Gray
Write-Host "Use 'Stop-Service $ServiceName' or 'Start-Service $ServiceName' to control it." -ForegroundColor Gray
