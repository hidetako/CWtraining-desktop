# 組み立てた物を、公開・配布の前に確かめる。
#   - latest.yml のハッシュ値が、署名後の Setup と一致する（ずれていると自動更新が失敗する）
#   - 自動更新の設定に発行元の名前が焼き込まれていない（英語表記に変わると更新が止まる）
#   - -RequireSigned: 本体・Setup・Portable に有効な署名と時刻の証明がある
#   - 同梱の exe / dll の署名の有無を一覧にする
param([switch]$RequireSigned)
$ErrorActionPreference = 'Stop'

$ours = @(Get-ChildItem dist\CWtraining-*.exe) + @(Get-Item dist\win-unpacked\CWtraining.exe)
if ($ours.Count -ne 3) { throw "本体・Setup・Portable の 3 つがそろっていません: $($ours.Name -join ', ')" }
if ($RequireSigned) {
  # sign-files.ps1 は道具が無いと成功で抜けるので、先に確かめる
  if (-not $env:SIGNTOOL) { throw '署名の道具が無いまま、署名必須の確認に来ました' }
  & "$PSScriptRoot\..\.github\scripts\sign-files.ps1" -VerifyOnly @($ours.FullName)
}

$yml = Get-Content dist\latest.yml -Raw
$setup = Get-Item dist\CWtraining-Setup-*.exe
$sha = [Security.Cryptography.SHA512]::Create()
$stream = [IO.File]::OpenRead($setup.FullName)
try { $hash = [Convert]::ToBase64String($sha.ComputeHash($stream)) } finally { $stream.Dispose() }
if (-not $yml.Contains($hash)) { throw 'latest.yml のハッシュ値が Setup と合いません' }
Write-Host 'latest.yml のハッシュ値: Setup と一致'
if ((Get-Content dist\win-unpacked\resources\app-update.yml -Raw) -match 'publisherName') { throw 'app-update.yml に発行元の名前が入っています' }

$rows = @($ours) + @(Get-ChildItem dist\win-unpacked -Recurse -Include *.exe, *.dll | Where-Object Name -ne 'CWtraining.exe') | ForEach-Object {
  $s = Get-AuthenticodeSignature $_.FullName
  [pscustomobject]@{ File = $_.Name; Status = $s.Status; Time = [bool]$s.TimeStamperCertificate; Signer = $s.SignerCertificate.Subject }
}
$rows | Format-Table -AutoSize -Wrap | Out-String -Width 200 | Write-Host
if ($env:GITHUB_STEP_SUMMARY) {
  $md = @('### 署名の一覧', '', '| ファイル | 状態 | 時刻証明 | 署名者 |', '|---|---|---|---|') + @($rows | ForEach-Object { "| $($_.File) | $($_.Status) | $($_.Time) | $($_.Signer) |" })
  $md -join "`n" | Out-File $env:GITHUB_STEP_SUMMARY -Append -Encoding utf8
}
