$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
  $characters = Get-Content -Encoding utf8 -Raw -LiteralPath ui.js,game.js,battle.js,battleUI.js,battleView.js,index.html
  $text = [System.IO.Path]::GetTempFileName()
  $font = [System.IO.Path]::GetTempFileName()
  Set-Content -LiteralPath $text -Value $characters -Encoding utf8
  pyftsubset assets/brush.woff2 --text-file=$text --flavor=woff2 --output-file=$font
  if ($LASTEXITCODE -ne 0) { throw "Cannot subset brush font" }
  $data = [Convert]::ToBase64String([IO.File]::ReadAllBytes($font))
  Set-Content -Encoding ascii -LiteralPath assets/font.css -Value "@font-face{font-family:Brush;src:url(data:font/woff2;base64,$data) format('woff2');font-display:swap}"
} finally {
  if ($text) { Remove-Item -LiteralPath $text }
  if ($font) { Remove-Item -LiteralPath $font }
  Pop-Location
}
