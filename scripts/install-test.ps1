# Setup を実際に入れて、起動し、アンインストールできることを確かめる（CI の使い捨ての Windows 用）
param([switch]$RequireSigned)
$ErrorActionPreference = 'Stop'
$dir = Join-Path $env:RUNNER_TEMP 'cw-install'
$setup = (Get-Item dist\CWtraining-Setup-*.exe).FullName
$p = Start-Process $setup -ArgumentList '/S', '/currentuser', "/D=$dir" -Wait -PassThru
if ($p.ExitCode -ne 0) { throw "インストールに失敗しました: $($p.ExitCode)" }
$exe = Join-Path $dir 'CWtraining.exe'
$un = Join-Path $dir 'Uninstall CWtraining.exe'
foreach ($f in $exe, $un) { if (-not (Test-Path $f)) { throw "入っていません: $f" } }
Write-Host 'インストール: 成功'
if ($RequireSigned) { & "$PSScriptRoot\..\.github\scripts\sign-files.ps1" -VerifyOnly $exe $un }

$env:EXE = $exe
npm run check
if ($LASTEXITCODE -ne 0) { throw '入れたアプリの起動確認に失敗しました' }
Remove-Item Env:EXE

Start-Process $un -ArgumentList '/S', '/currentuser' -Wait
for ($i = 0; $i -lt 60 -and (Test-Path $exe); $i++) { Start-Sleep 1 }
if (Test-Path $exe) { throw 'アンインストール後も本体が残っています' }
Write-Host 'アンインストール: 成功'
