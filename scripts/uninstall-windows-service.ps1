#Requires -RunAsAdministrator
<#
.SYNOPSIS
    Uninstalls the SproutShield Child Agent Windows Service.
#>
param(
    [string]$ServiceName = "SproutShieldChild"
)

$ErrorActionPreference = "Stop"

$existing = Get-Service -Name $ServiceName -ErrorAction SilentlyContinue
if (-not $existing) {
    Write-Host "Service '$ServiceName' not found." -ForegroundColor Yellow
    return
}

Write-Host "Stopping service..." -ForegroundColor Cyan
Stop-Service -Name $ServiceName -Force -ErrorAction SilentlyContinue

Write-Host "Removing service..." -ForegroundColor Cyan
sc.exe delete $ServiceName | Out-Null
if ($LASTEXITCODE -ne 0) {
    throw "sc.exe delete failed with exit code $LASTEXITCODE"
}

Write-Host "SproutShield Child Agent service removed." -ForegroundColor Green
