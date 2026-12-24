# Parle a un Mokto branche en USB, sans couper le wifi (docs/usb.md). Fermer le site ou tout autre programme qui tient le port.
#
#   powershell -ExecutionPolicy Bypass -File outils/usb.ps1                                         lit l'etat
#   powershell -ExecutionPolicy Bypass -File outils/usb.ps1 -Commandes 'visage 2;mesure 1000' -Duree 20
#
# 'pause 5' dans les commandes : ecoute 5 secondes avant la suite.
# Ouvrir le port peut redemarrer la carte : on attend qu'elle reponde. Garder ce fichier en ASCII.
param([string]$Commandes = 'etat', [int]$Duree = 3, [string]$Port)
[Console]::OutputEncoding = [Text.Encoding]::UTF8
if (-not $Port) {
  $c = Get-CimInstance Win32_PnPEntity | Where-Object { $_.DeviceID -match 'VID_303A' -and $_.Name -match '\(COM\d+\)' } | Select-Object -First 1
  if (-not $c) { Write-Host 'Aucune carte vue en USB.'; exit 1 }
  $Port = [regex]::Match($c.Name, 'COM\d+').Value
}
$s = New-Object IO.Ports.SerialPort $Port, 115200
$s.Encoding = New-Object Text.UTF8Encoding $false; $s.NewLine = "`n"; $s.ReadTimeout = 300; $s.WriteTimeout = 2000
$s.DtrEnable = $false; $s.RtsEnable = $false
function Read-Ligne { try { $s.ReadLine().Trim() } catch [TimeoutException] { $null } }
function Read-Pendant([int]$n) { $f = (Get-Date).AddSeconds($n); while ((Get-Date) -lt $f) { $l = Read-Ligne; if ($l) { Write-Host $l } } }
$code = 0
try {
  $s.Open(); $pret = $false; $fin = (Get-Date).AddSeconds(40)
  while (-not $pret -and (Get-Date) -lt $fin) {      # "mesure 0" sert d'appel : la carte repond ok
    try { $s.WriteLine('mesure 0') } catch [TimeoutException] {}
    for ($i = 0; $i -lt 4 -and -not $pret; $i++) { $l = Read-Ligne; if ($l -match '"type":"ok"') { $pret = $true } elseif ($l) { Write-Host $l } }
  }
  if (-not $pret) { Write-Host "Pas de reponse sur $Port : firmware d'avant la 0.3 ?"; $code = 1 }
  else {
    Start-Sleep -Milliseconds 500; $s.DiscardInBuffer()
    foreach ($q in $Commandes -split ';') { if ($q -match '^\s*pause (\d+)') { Read-Pendant $Matches[1] } else { $s.WriteLine($q.Trim()) } }
    Read-Pendant $Duree
    $s.WriteLine('mesure 0')
  }
} catch { Write-Host $_.Exception.Message; $code = 1 } finally { if ($s.IsOpen) { $s.Close() } }
exit $code
