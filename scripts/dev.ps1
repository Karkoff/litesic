param(
    [ValidateSet('build', 'test', 'test-build', 'run', 'clean', 'eq-probe', 'perf-probe')][string]$Action = 'build',
    [ValidateSet('32', '64')][string]$Architecture = '64',
    [switch]$DebugBuild,
    [switch]$Rebuild,
    [ValidateRange(1,32)][int]$Jobs = 4,
    [string]$Msys2Root = $env:LITESIC_MSYS2_ROOT
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
if (-not $Msys2Root) { $Msys2Root = Join-Path $repoRoot '.tools/msys64' }
$bashPath = Join-Path $Msys2Root 'usr/bin/bash.exe'
$prefix = if ($Architecture -eq '32') { 'mingw32' } else { 'mingw64' }
foreach ($tool in @('usr/bin/bash.exe', 'usr/bin/make.exe', "$prefix/bin/gcc.exe", "$prefix/bin/g++.exe", "$prefix/bin/windres.exe")) {
    if (-not (Test-Path -LiteralPath (Join-Path $Msys2Root $tool))) {
        throw "Ferramenta ausente: $tool em $Msys2Root. Consulte docs/DEVELOPMENT.md."
    }
}
$saved = @{}
foreach ($name in @('MSYSTEM', 'CHERE_INVOKING', 'TMP', 'TEMP', 'TMPDIR')) {
    $saved[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
}
Push-Location $repoRoot
try {
    $tempPath = Join-Path $repoRoot 'build/tmp'
    New-Item -ItemType Directory -Force $tempPath | Out-Null
    $env:MSYSTEM = $prefix.ToUpperInvariant()
    $env:CHERE_INVOKING = '1'
    $env:TMP = $tempPath
    $env:TEMP = $tempPath
    $env:TMPDIR = $tempPath
    $debugValue = if ($DebugBuild) { '1' } else { '0' }
    $target = if ($Action -eq 'build') { 'all' } else { $Action }
    $configuration = if ($DebugBuild) { 'debug' } else { 'release' }
    $logDir = "build/internal/$Architecture/$configuration/logs"
    New-Item -ItemType Directory -Force (Join-Path $repoRoot $logDir) | Out-Null
    $started = [DateTimeOffset]::Now
    if ($Action -eq 'build') {
        $inputFiles = @(Get-ChildItem -LiteralPath 'src','res','third_party','locales' -Recurse -File) + @(Get-Item -LiteralPath 'Makefile','scripts/dev.ps1')
        $inputs = @($inputFiles | Sort-Object FullName | ForEach-Object {
            @{Path=$_.FullName.Substring($repoRoot.Length+1);SHA256=(Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash}
        })
    }
    # pipefail preserves make's exit code; logs never enter runtime directories.
    $force = if ($Rebuild) { '-B' } else { '' }
    & $bashPath -lc "set -o pipefail; make $force -j$Jobs ARCH=$Architecture DEBUG=$debugValue $target 2>&1 | tee $logDir/$Action.log"
    $result = $LASTEXITCODE
    if ($Action -eq 'build' -and $result -eq 0) {
        $executable = Get-Item -LiteralPath "build/$Architecture/$configuration/LiteSic.exe"
        $manifestDir = Join-Path $repoRoot "build/internal/$Architecture/$configuration/identity"
        New-Item -ItemType Directory -Force $manifestDir | Out-Null
        & git diff --binary HEAD | Set-Content -Encoding UTF8 (Join-Path $manifestDir 'working-tree.patch')
        $status = @(& git status --short)
        $metadata = [ordered]@{
            Commit=(& git rev-parse HEAD); WorkingTreeStatus=$status
            IncludesUncommittedChanges=($status.Count -gt 0)
            Started=$started.ToString('o'); Finished=[DateTimeOffset]::Now.ToString('o')
            Architecture=$Architecture; Configuration=$configuration
            Path=$executable.FullName; Bytes=$executable.Length
            SHA256=(Get-FileHash -LiteralPath $executable.FullName -Algorithm SHA256).Hash
            Compiler=(& (Join-Path $Msys2Root "$prefix/bin/g++.exe") --version | Select-Object -First 1)
            Inputs=$inputs
        }
        $metadata | ConvertTo-Json -Depth 6 | Set-Content -Encoding UTF8 (Join-Path $manifestDir 'build.json')
    }
}
finally {
    Pop-Location
    foreach ($name in $saved.Keys) {
        [Environment]::SetEnvironmentVariable($name, $saved[$name], 'Process')
    }
}
exit $result
