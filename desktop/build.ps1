#requires -Version 7.0
param(
    [string] $OutputDirectory,
    [string] $WebViewSdkDirectory
)
$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
if (-not $OutputDirectory) { $OutputDirectory = Join-Path $repo '.cache/windows-game' }
$outputPath = [IO.Path]::GetFullPath($OutputDirectory)
$stage = Join-Path $outputPath 'stage'
[void][IO.Directory]::CreateDirectory($stage)

# Prefer an explicitly supplied or restored NuGet package directory. Otherwise
# fetch the same pinned package into the local build cache.
$sdkVersion = '1.0.3967.48'
if (-not $WebViewSdkDirectory) {
    $packageRoot = if ($env:NUGET_PACKAGES) { $env:NUGET_PACKAGES } else { Join-Path $env:USERPROFILE '.nuget/packages' }
    $restored = Join-Path $packageRoot "microsoft.web.webview2/$sdkVersion"
    if (Test-Path -LiteralPath $restored -PathType Container) { $WebViewSdkDirectory = $restored }
}
$redistributables = @{
    'Microsoft.Web.WebView2.Core.dll' = @('lib/net462/Microsoft.Web.WebView2.Core.dll', 'FCC07F6B8DDB7C90915DBEAA2D959880BC52266DD49D7FAB082F9DA698F2BF0C')
    'WebView2Loader.dll' = @('runtimes/win-x64/native/WebView2Loader.dll', 'BB5FDA5F2D3AAE5E0977AB28D8A8A00ACFD63D73748AAAC32DAF4FC6645B6677')
}
if ($WebViewSdkDirectory) {
    foreach ($name in $redistributables.Keys) {
        $path = Join-Path $WebViewSdkDirectory $redistributables[$name][0]
        Copy-Item -LiteralPath $path -Destination (Join-Path $stage $name) -Force
    }
} else {
    $packageName = "microsoft.web.webview2.$sdkVersion.nupkg"
    $package = Join-Path $outputPath $packageName
    $packageHash = 'C66357AC7F324EC9BCAFE5241706A023B4122D8C22300C31DE4B0EB220DB689E'
    if (-not (Test-Path -LiteralPath $package)) {
        $download = Join-Path $outputPath ([IO.Path]::GetRandomFileName())
        try {
            Invoke-WebRequest -Uri "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$sdkVersion/$packageName" -OutFile $download
            if ((Get-FileHash -LiteralPath $download).Hash -ne $packageHash) { throw 'Unexpected WebView2 NuGet package digest.' }
            [IO.File]::Move($download, $package, $true)
        } finally {
            [IO.File]::Delete($download)
        }
    }
    if ((Get-FileHash -LiteralPath $package).Hash -ne $packageHash) { throw 'Unexpected WebView2 NuGet package digest.' }
    $sdk = [IO.Compression.ZipFile]::OpenRead($package)
    try {
        foreach ($name in $redistributables.Keys) {
            $entry = $sdk.GetEntry($redistributables[$name][0])
            [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, (Join-Path $stage $name), $true)
        }
    } finally { $sdk.Dispose() }
}
foreach ($name in $redistributables.Keys) {
    if ((Get-FileHash -LiteralPath (Join-Path $stage $name)).Hash -ne $redistributables[$name][1]) {
        throw "Unexpected WebView2 SDK binary: $name"
    }
}
$core = Join-Path $stage 'Microsoft.Web.WebView2.Core.dll'

$nodePin = (Get-Content -LiteralPath (Join-Path $repo '.node-version') -Raw).Trim()
if ((& node -p process.versions.node) -ne $nodePin) { throw "Use the project's pinned Node $nodePin." }
$embedded = Join-Path $outputPath 'game.html'
& node (Join-Path $PSScriptRoot 'build-game.mjs') $embedded
if ($LASTEXITCODE -ne 0) { throw 'The desktop game build failed.' }

$sdkList = & dotnet --list-sdks
$entry = $sdkList | Where-Object { $_ -match '^10\.0\.401 \[.+\]$' } | Select-Object -First 1
if (-not ($entry -match '^10\.0\.401 \[(?<path>.+)\]$')) { throw 'Install the .NET SDK 10.0.401 (x64) to compile the Windows host.' }
$compiler = Join-Path $Matches.path '10.0.401/Roslyn/bincore/csc.dll'
$framework = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319'
$exe = Join-Path $stage 'InfinityGalaxy.exe'
$csc = @(
    $compiler, '/nologo', '/noconfig', '/nostdlib+', '/target:winexe', '/platform:x64', '/optimize+', '/deterministic+',
    '/langversion:5', '/utf8output', "/pathmap:$repo=/src",
    "/win32manifest:$(Join-Path $PSScriptRoot 'app.manifest')", "/win32icon:$(Join-Path $PSScriptRoot 'InfinityGalaxy.ico')",
    "/resource:$embedded,InfinityGalaxy.Game", "/out:$exe", "/reference:$core"
)
foreach ($lib in 'mscorlib', 'System', 'System.Core', 'System.Drawing', 'System.Windows.Forms') {
    $csc += "/reference:$(Join-Path $framework ($lib + '.dll'))"
}
$csc += (Join-Path $PSScriptRoot 'InfinityGalaxy.cs')
& dotnet @csc
if ($LASTEXITCODE -ne 0) { throw 'The native Windows host build failed.' }

Copy-Item -LiteralPath (Join-Path $repo 'LICENSE') -Destination (Join-Path $stage 'LICENSE.txt') -Force
Copy-Item -LiteralPath (Join-Path $repo 'public/THIRD_PARTY_NOTICES.txt') -Destination $stage -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'WEBVIEW2-LICENSE.txt') -Destination $stage -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'WEBVIEW2-NOTICE.txt') -Destination $stage -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'PLAY.txt') -Destination $stage -Force
$files = 'InfinityGalaxy.exe', 'Microsoft.Web.WebView2.Core.dll', 'WebView2Loader.dll', 'PLAY.txt', 'LICENSE.txt', 'THIRD_PARTY_NOTICES.txt', 'WEBVIEW2-LICENSE.txt', 'WEBVIEW2-NOTICE.txt'
Add-Type -AssemblyName System.IO.Compression
$archivePath = Join-Path $outputPath 'Infinity-Galaxy-Windows-x64.zip'
# A dated build and the same files at a different location produce the same archive.
$stream = [IO.File]::Open($archivePath, [IO.FileMode]::Create)
try {
    $archive = [IO.Compression.ZipArchive]::new($stream, [IO.Compression.ZipArchiveMode]::Create, $true)
    try {
        foreach ($name in $files) {
            $item = $archive.CreateEntry($name, [IO.Compression.CompressionLevel]::Optimal)
            $item.LastWriteTime = [DateTimeOffset]::new(2000,1,1,0,0,0,[TimeSpan]::Zero)
            $dest = $item.Open()
            $source = [IO.File]::OpenRead((Join-Path $stage $name))
            try { $source.CopyTo($dest) } finally { $source.Dispose(); $dest.Dispose() }
        }
    } finally { $archive.Dispose() }
} finally { $stream.Dispose() }
Write-Output ("Windows package: " + $archivePath)
Write-Output ("SHA-256: " + (Get-FileHash -LiteralPath $archivePath).Hash)
