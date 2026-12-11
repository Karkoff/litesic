param(
    # rapido: suites sem janelas; completo: todas as suites (inclui janelas reais, exige desktop interativo).
    [ValidateSet('rapido', 'completo')][string]$Level = 'rapido',
    # Uma ou mais arquiteturas separadas por virgula ("64", "32" ou "64,32"); funciona com -File.
    [ValidatePattern('^(32|64)(,(32|64))*$')][string]$Architecture = '64',
    [switch]$DebugBuild,
    [ValidateRange(10, 900)][int]$TimeoutSec = 300,
    [string]$JUnitPath = 'artifacts/tests/junit.xml',
    [switch]$NoBuild
)

# Compila as suites com scripts/dev.ps1 (MSYS2 isolado), executa cada binario com
# limite de tempo e grava um JUnit XML: um testsuite por executavel, um testcase
# por linha "PASS <caso>" e uma falha quando o processo sai com codigo != 0.
$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$configuration = if ($DebugBuild) { 'debug' } else { 'release' }
# Suites que criam janelas reais (Direct2D, foco, captura): so no nivel completo.
$windowSuites = @('test_eq_window', 'test_i18n_window', 'test_language_window', 'test_m8_remaining',
    'test_player_window', 'test_playlist_window', 'test_themes', 'test_tooltip', 'test_window_integration')

function ConvertTo-XmlText([string]$text) {
    if ($null -eq $text) { return '' }
    $clean = [regex]::Replace($text, '[\x00-\x08\x0B\x0C\x0E-\x1F]', '')
    return [System.Security.SecurityElement]::Escape($clean)
}

$suites = New-Object System.Collections.Generic.List[object]
$failed = 0
Push-Location $repoRoot
try {
    $tempPath = Join-Path $repoRoot 'build/tmp'
    New-Item -ItemType Directory -Force $tempPath | Out-Null
    foreach ($arch in ($Architecture -split ',' | Select-Object -Unique)) {
        if (-not $NoBuild) {
            $devArgs = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', (Join-Path $PSScriptRoot 'dev.ps1'),
                '-Action', 'test-build', '-Architecture', $arch)
            if ($DebugBuild) { $devArgs += '-DebugBuild' }
            & powershell.exe @devArgs
            if ($LASTEXITCODE -ne 0) {
                $failed++
                $suites.Add([pscustomobject]@{ Name = "build.$arch.$configuration"; Cases = @(); Time = 0
                    Failure = "Falha ao compilar as suites ($arch/$configuration); ver build/internal/$arch/$configuration/logs/test-build.log" })
                continue
            }
        }
        $testDir = "build/internal/$arch/$configuration/tests"
        $bins = @(Get-ChildItem -LiteralPath $testDir -Filter 'test-*.exe' -File | Sort-Object Name)
        foreach ($bin in $bins) {
            $base = $bin.BaseName -replace '^test-', ''
            if ($Level -eq 'rapido' -and $windowSuites -contains $base) { continue }
            $suiteName = "$arch.$configuration.$base"
            Write-Host "==> $suiteName"
            $outFile = Join-Path $tempPath "$suiteName.out.txt"
            $errFile = Join-Path $tempPath "$suiteName.err.txt"
            $env:TMP = $tempPath; $env:TEMP = $tempPath
            $watch = [Diagnostics.Stopwatch]::StartNew()
            $proc = Start-Process -FilePath $bin.FullName -WorkingDirectory $repoRoot -NoNewWindow -PassThru `
                -RedirectStandardOutput $outFile -RedirectStandardError $errFile
            # PowerShell 5.1 so preenche ExitCode se o handle for aberto antes do fim do processo.
            $null = $proc.Handle
            $finished = $proc.WaitForExit($TimeoutSec * 1000)
            if (-not $finished) {
                # Encerra a arvore de processos no limite de tempo.
                & taskkill.exe /PID $proc.Id /T /F | Out-Null
            }
            $proc.WaitForExit()
            $watch.Stop()
            $stdout = if (Test-Path $outFile) { Get-Content -Raw -LiteralPath $outFile } else { '' }
            $stderr = if (Test-Path $errFile) { Get-Content -Raw -LiteralPath $errFile } else { '' }
            $cases = @([regex]::Matches([string]$stdout, '(?m)^PASS (\S+)') | ForEach-Object { $_.Groups[1].Value })
            $failure = $null
            if (-not $finished) { $failure = "Tempo limite de $TimeoutSec s excedido" }
            elseif ($proc.ExitCode -ne 0) { $failure = "Codigo de saida $($proc.ExitCode)" }
            if ($failure) {
                $failed++
                $tail = (([string]$stdout + "`n" + [string]$stderr) -split "`r?`n" | Where-Object { $_ } | Select-Object -Last 30) -join "`n"
                $failure = "$failure`n$tail"
                Write-Host "FAIL $suiteName" -ForegroundColor Red
            }
            $suites.Add([pscustomobject]@{ Name = $suiteName; Cases = $cases; Time = $watch.Elapsed.TotalSeconds; Failure = $failure })
        }
    }

    $totalTests = 0; $totalFailures = 0; $totalTime = 0.0
    $sb = New-Object System.Text.StringBuilder
    foreach ($s in $suites) {
        $count = $s.Cases.Count + $(if ($s.Failure) { 1 } else { 0 })
        if ($count -eq 0) { $count = 1 }
        $totalTests += $count; $totalTime += $s.Time
        if ($s.Failure) { $totalFailures++ }
        $time = $s.Time.ToString('0.000', [Globalization.CultureInfo]::InvariantCulture)
        [void]$sb.AppendLine("  <testsuite name=""$(ConvertTo-XmlText $s.Name)"" tests=""$count"" failures=""$(if ($s.Failure) {1} else {0})"" time=""$time"">")
        foreach ($c in $s.Cases) {
            [void]$sb.AppendLine("    <testcase classname=""$(ConvertTo-XmlText $s.Name)"" name=""$(ConvertTo-XmlText $c)""/>")
        }
        if ($s.Failure) {
            [void]$sb.AppendLine("    <testcase classname=""$(ConvertTo-XmlText $s.Name)"" name=""exit""><failure message=""$(ConvertTo-XmlText (($s.Failure -split "`n")[0]))"">$(ConvertTo-XmlText $s.Failure)</failure></testcase>")
        } elseif ($s.Cases.Count -eq 0) {
            [void]$sb.AppendLine("    <testcase classname=""$(ConvertTo-XmlText $s.Name)"" name=""exit""/>")
        }
        [void]$sb.AppendLine('  </testsuite>')
    }
    $timeTotal = $totalTime.ToString('0.000', [Globalization.CultureInfo]::InvariantCulture)
    $xml = "<?xml version=""1.0"" encoding=""UTF-8""?>`n<testsuites name=""litesic-$Level"" tests=""$totalTests"" failures=""$totalFailures"" time=""$timeTotal"">`n$($sb.ToString())</testsuites>`n"
    $junitFull = Join-Path $repoRoot $JUnitPath
    New-Item -ItemType Directory -Force (Split-Path -Parent $junitFull) | Out-Null
    [IO.File]::WriteAllText($junitFull, $xml, (New-Object System.Text.UTF8Encoding($false)))
    Write-Host "JUnit: $JUnitPath ($totalTests casos, $totalFailures falha(s), $($suites.Count) suite(s))"
}
finally {
    Pop-Location
}
if ($failed -gt 0 -or $suites.Count -eq 0) { exit 1 }
exit 0
