$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot)
$t = Join-Path $env:TEMP ('MoonriseSet-'+[guid]::NewGuid().ToString('N'))
New-Item -Force -ItemType Directory "$t/Assets/Editor","$t/Packages","$t/ProjectSettings" | Out-Null
Set-Content "$t/Packages/manifest.json" -Encoding ascii -Value '{"dependencies":{"com.unity.ugui":"1.0.0","com.unity.modules.imageconversion":"1.0.0","com.unity.modules.jsonserialize":"1.0.0"}}'
Copy-Item Source/MoonAudit.cs "$t/Assets/Editor"
Copy-Item sprites.json $t
Copy-Item -Path 'Unity/Assets/*' -Destination "$t/Assets" -Recurse -Force
Write-Output $t
$p=Start-Process -FilePath 'C:/Program Files/Unity/Hub/Editor/2022.3.62f2/Editor/Unity.exe' -ArgumentList @('-batchmode','-nographics','-quit','-projectPath',$t,'-executeMethod','MoonAudit.Run','-logFile',"$t/verify.log") -WindowStyle Hidden -Wait -PassThru
if ($p.ExitCode -ne 0 -or !(Test-Path "$t/unity-results.csv")) {
 Get-Content "$t/verify.log" -Tail 56
 throw 'Check Unity import'
}
$assets=(Resolve-Path "$t/Assets").Path
Get-ChildItem -Path "$t/Assets" -Recurse -Force -Filter '*.meta' | Where-Object {$_.FullName -like '*Moonrise*' -and $_.FullName -notlike '*Assets\Editor*'} | ForEach-Object {
 $rel=$_.FullName.Substring($assets.Length+1)
 Copy-Item -LiteralPath $_.FullName -Destination (Join-Path 'Unity/Assets' $rel) -Force
}
Copy-Item "$t/unity-results.csv" Proof/unity-results.csv
Select-String 'MOON_OK' -Path "$t/verify.log"
