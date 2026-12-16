$ErrorActionPreference = 'Stop'
$vendorDirectory = Join-Path $PSScriptRoot '../vendor/stockfish'
New-Item -ItemType Directory -Path $vendorDirectory -Force | Out-Null
$version = '18.0.8'
$revision = '93c994592dcf3b4b21052ab925e9b534df9c0918'
$downloads = @{
  'stockfish-18-lite-single.js' = "https://unpkg.com/stockfish@$version/bin/stockfish-18-lite-single.js"
  'stockfish-18-lite-single.wasm' = "https://unpkg.com/stockfish@$version/bin/stockfish-18-lite-single.wasm"
  'Copying.txt' = "https://raw.githubusercontent.com/nmrugg/stockfish.js/$revision/Copying.txt"
  'AUTHORS' = "https://raw.githubusercontent.com/nmrugg/stockfish.js/$revision/AUTHORS"
  'stockfish.js-18.0.8-source.tar.gz' = "https://codeload.github.com/nmrugg/stockfish.js/tar.gz/$revision"
  'nn-9067e33176e8.nnue' = 'https://tests.stockfishchess.org/api/nn/nn-9067e33176e8.nnue'
}
foreach ($download in $downloads.GetEnumerator()) {
  if (Test-Path -LiteralPath (Join-Path $vendorDirectory $download.Key)) { continue }
  Invoke-WebRequest -Uri $download.Value -OutFile (Join-Path $vendorDirectory $download.Key) -UseBasicParsing
  Write-Output "Descargado: $($download.Key)"
}
