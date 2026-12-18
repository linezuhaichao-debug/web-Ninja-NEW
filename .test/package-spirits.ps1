$ErrorActionPreference='Stop'
$files = @('assets','spine','output','design','index.html','ArtBible.html','README.md','AGENTS.md','build-font.ps1') + (Get-ChildItem -File *.css,*.js,*.cjs | Select-Object -ExpandProperty Name)
$package = '.test/continuous-release.zip'
Compress-Archive -LiteralPath $files -DestinationPath $package -CompressionLevel Optimal -Force
$folder = New-Item -ItemType Directory -Path ".test/continuous-verify-$(Get-Date -Format yyyyMMdd-HHmmss)"
Expand-Archive -LiteralPath $package -DestinationPath $folder.FullName
foreach ($item in (Get-ChildItem $folder.FullName -Recurse -File)) {
  $name = [IO.Path]::GetRelativePath($folder.FullName, $item.FullName)
  if((Get-FileHash -LiteralPath $name).Hash -ne (Get-FileHash -LiteralPath $item.FullName).Hash) { throw "Package mismatch in $name" }
}
Push-Location $folder.FullName
try {
  node test.cjs
  if ($LASTEXITCODE) {throw 'Logic checks failed'}
  $atlas=(Get-FileHash assets/combat.png).Hash
  node export-combat.cjs
  if ($LASTEXITCODE -or ((Get-FileHash assets/combat.png).Hash -ne $atlas)) {throw 'Atlas differs after regeneration'}
  $spirits=(Get-FileHash assets/spirit-actions.png).Hash
  node export-spirits.cjs
  if ($LASTEXITCODE -or ((Get-FileHash assets/spirit-actions.png).Hash -ne $spirits)) {throw 'Spirit atlas differs after regeneration'}
  node bundle.cjs
  if($LASTEXITCODE -or (Get-FileHash NinjaWars.html).Hash -ne (Get-FileHash ../../NinjaWars.html).Hash){throw 'Bundle differs after regeneration'}
  Write-Output 'Regenerated atlas and HTML match.'
} finally { Pop-Location }
Copy-Item -LiteralPath $package -Destination NinjaWars.zip -Force
Get-Item NinjaWars.zip,NinjaWars.html,output/continuous-battle.mp4 | Select-Object Name,Length,LastWriteTime

