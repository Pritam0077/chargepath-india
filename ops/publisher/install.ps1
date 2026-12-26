# Install from a reviewed checkout. Re-run manually after changes to this directory.
[CmdletBinding()]
param(
  [ValidatePattern('^appgprj_[a-zA-Z0-9]+$')][string]$ProjectId,
  [ValidatePattern('^https://[a-z0-9.-]+\.chatgpt\.site$')][string]$Origin
)

$ErrorActionPreference = 'Stop'
$name = 'ChargePath - Publish main'
$dest = Join-Path $env:USERPROFILE 'ChargePathPublisher'
$config = Join-Path $dest 'settings.json'
$node = (Get-Command node.exe).Source
$gitDir = Split-Path (Get-Command git.exe).Source
$nodeDir = Split-Path $node
$user = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
if (-not (Test-Path -LiteralPath $config)) {
  if (!$ProjectId -or !$Origin) { throw 'Specify -ProjectId and -Origin for the owner-only Site.' }
  New-Item -ItemType Directory -Force -Path $dest | Out-Null
  @{
    repository = 'Pritam0077/chargepath-india'
    repositoryId = 1512071661
    project_id = $ProjectId
    origin = $Origin
  } | ConvertTo-Json | Set-Content -LiteralPath $config -Encoding ascii
} elseif ($ProjectId -or $Origin) {
  throw 'Settings already exist. Check settings.json before changing the production target.'
}
$existing = Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue
if ($existing -and ($existing.Actions.WorkingDirectory -ne $dest -or $existing.State -eq 'Running')) {
  throw 'Check the existing or running task before reinstalling.'
}
foreach ($file in 'publish.mjs','site-client.mjs') {
  Copy-Item -LiteralPath (Join-Path $PSScriptRoot $file) -Destination $dest
}
# Keep the task under the signed-in user's identity. Never store a Windows password.
$paths = ($nodeDir + ';' + $gitDir + ';').Replace("'", "''")
$command = '$env:Path = ''' + $paths + ''' + $env:Path; & ''' + $node.Replace("'", "''") + ''' .\publish.mjs; exit $LASTEXITCODE'
$action = New-ScheduledTaskAction -Execute (Get-Command powershell.exe).Source -WorkingDirectory $dest -Argument ('-NoProfile -NonInteractive -WindowStyle Hidden -Command "' + $command + '"')
$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5)
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 12)
$principal = New-ScheduledTaskPrincipal -UserId $user -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Description 'Publish the latest tested ChargePath main commit to the private Site.' -Force
