# Teste une carte Mokto qui a cree son propre wifi (Mokto-NOM), puis remet le PC sur son wifi habituel.
# Le PC perd internet une a trois minutes.
#
#   powershell -ExecutionPolicy Bypass -File outils/carte.ps1 -Verif                 regarde seulement, ne coupe rien
#   powershell -ExecutionPolicy Bypass -File outils/carte.ps1                        lit /etat
#   powershell -ExecutionPolicy Bypass -File outils/carte.ps1 -Nom bureau -Reset     renomme, relit, redemarre par USB, relit
#   powershell -ExecutionPolicy Bypass -File outils/carte.ps1 -Requetes '/set?v=1,/set?v=2&h=dodo'     vitesse de chaque reglage
#
# -MotDePasse : celui du wifi de la carte ; sinon il est lu par USB.
# -Carte salon : choisit la carte s'il y en a plusieurs. -Journal : fichier du resultat. -Delai : secondes avant la coupure.
# Garder ce fichier en ASCII : PowerShell 5.1 lit mal les accents sans BOM.
param(
  [string]$Nom, [string[]]$Requetes = @(), [switch]$Reset, [switch]$Verif,
  [string]$Carte, [string]$Journal = "$env:TEMP\mokto-carte.txt", [int]$Delai = 0, [string]$MotDePasse
)
[Console]::OutputEncoding = [Text.Encoding]::UTF8      # netsh ecrit en UTF-8 : sans cela, rien n'est reconnu dans une fenetre a part
$MDP = $MotDePasse; $PROFIL = 'mokto-test'; $URL = 'http://192.168.4.1'; $SECOURS = 420

Add-Type -Namespace Mokto -Name Wlan -MemberDefinition @'
[DllImport("wlanapi.dll")] public static extern uint WlanOpenHandle(uint v, IntPtr r, out uint n, out IntPtr h);
[DllImport("wlanapi.dll")] public static extern uint WlanScan(IntPtr h, ref Guid g, IntPtr s, IntPtr i, IntPtr r);
[DllImport("wlanapi.dll")] public static extern uint WlanCloseHandle(IntPtr h, IntPtr r);
'@

function Dire($t) { $l = "$(Get-Date -Format HH:mm:ss) $t"; Write-Host $l; Add-Content -Path $Journal -Value $l -Encoding UTF8 }

function Get-Ssid { foreach ($l in netsh wlan show interfaces) { if ($l -match '^\s*SSID\s*:\s*(.+?)\s*$') { return $Matches[1] } } }

function Get-Mokto {                           # les wifi Mokto-... visibles, apres une vraie recherche
  $v = 0; $h = [IntPtr]::Zero; $g = [Guid]$wifi.InterfaceGuid
  if ([Mokto.Wlan]::WlanOpenHandle(2, [IntPtr]::Zero, [ref]$v, [ref]$h) -eq 0) {
    [void][Mokto.Wlan]::WlanScan($h, [ref]$g, [IntPtr]::Zero, [IntPtr]::Zero, [IntPtr]::Zero)
    Start-Sleep 4; [void][Mokto.Wlan]::WlanCloseHandle($h, [IntPtr]::Zero)
  }
  foreach ($l in netsh wlan show networks) { if ($l -match '^\s*SSID\s*\d+\s*:\s*(Mokto-\S+)\s*$') { $Matches[1] } }
}

function Join-Wifi($ssid) {
  $f = "$env:TEMP\mokto-profil.xml"
  @"
<?xml version="1.0"?>
<WLANProfile xmlns="http://www.microsoft.com/networking/WLAN/profile/v1"><name>$PROFIL</name>
<SSIDConfig><SSID><name>$([Security.SecurityElement]::Escape($ssid))</name></SSID></SSIDConfig><connectionType>ESS</connectionType><connectionMode>manual</connectionMode>
<MSM><security><authEncryption><authentication>WPA2PSK</authentication><encryption>AES</encryption><useOneX>false</useOneX></authEncryption>
<sharedKey><keyType>passPhrase</keyType><protected>false</protected><keyMaterial>$MDP</keyMaterial></sharedKey></security></MSM></WLANProfile>
"@ | Set-Content $f -Encoding ASCII
  [void](netsh wlan add profile "filename=$f" "interface=$($wifi.Name)" user=current); Remove-Item $f
  [void](netsh wlan connect "name=$PROFIL" "ssid=$ssid" "interface=$($wifi.Name)")
  for ($i = 0; $i -lt 10; $i++) { Start-Sleep 1; if ((Get-Ssid) -eq $ssid) { return } }
}

function Read-Etat([string[]]$noms) {          # rejoint la carte sous l'un de ces noms, le premier d'abord ; $null si rien en 100 s
  $fin = (Get-Date).AddSeconds(100)
  while ((Get-Date) -lt $fin) {
    $vus = @(Get-Mokto)
    foreach ($s in $noms) {
      if ((Get-Ssid) -ne $s) { if ($vus -notcontains $s) { continue }; Join-Wifi $s }
      for ($i = 0; $i -lt 4 -and (Get-Ssid) -eq $s; $i++) {
        $r = curl.exe -s -m 5 "$URL/etat"
        if ($r) { try { $e = ($r -join '') | ConvertFrom-Json } catch { $e = $null }; if ($e.nom) { $e | Add-Member ssid $s; return $e } }
        Start-Sleep 1
      }
    }
  }
}

function Show-Etat($titre, $e) {
  if (!$e) { Dire "$titre : PAS DE REPONSE"; return }
  Dire "$titre : wifi=$($e.ssid) nom=$($e.nom) demarrages=$($e.demarrages) memoireReglages=$($e.memoireReglages) visage=$($e.visage) visageEnregistre=$($e.visageEnregistre) humeur=$($e.humeur) auto=$($e.auto) ips=$($e.ips) msImage=$($e.msImage) memoireLibre=$($e.memoireLibre) version=$($e.version)"
}

function Get-PortCarte {
  foreach ($d in Get-CimInstance Win32_PnPEntity -Filter "DeviceID LIKE 'USB\\VID_303A%'") { if ($d.Name -match '\((COM\d+)\)') { return $Matches[1] } }
}

function Reset-Carte($port) {                  # comme un appui sur RST
  $p = New-Object System.IO.Ports.SerialPort $port, 115200
  try { $p.DtrEnable = $false; $p.RtsEnable = $false; $p.Open(); $p.RtsEnable = $true; Start-Sleep -Milliseconds 200; $p.RtsEnable = $false; Start-Sleep 1 }
  finally { if ($p.IsOpen) { $p.Close() } }
}

Set-Content -Path $Journal -Value '' -Encoding UTF8
$wifi = Get-NetAdapter -Physical | Where-Object { $_.Status -eq 'Up' -and $_.NdisPhysicalMedium -eq 9 } | Select-Object -First 1
$maison = Get-Ssid; $port = Get-PortCarte; $garde = $null; $coupe = $false
try {
  if (!$wifi -or !$maison) { throw 'le PC doit etre connecte en wifi au depart' }
  if ($maison -like 'Mokto-*') { throw 'le PC est deja sur le wifi de la carte : remets-le sur ton wifi habituel' }
  $vus = @()                                   # Windows oublie souvent des reseaux : plusieurs recherches
  for ($i = 0; $i -lt 10 -and ($i -lt 2 -or !$vus.Count); $i++) { $vus = @(@($vus) + @(Get-Mokto) | Select-Object -Unique) }
  Dire "carte wifi : $($wifi.Name) ; retour prevu sur : $maison ; USB : $port ; cartes vues : $($vus -join ', ')"
  if ($Verif) { return }
  if (!$MDP -and $port) {                      # chaque carte a son mot de passe : on le demande par le cable
    for ($i = 0; $i -lt 3 -and !$l; $i++) { $l = powershell -NoProfile -ExecutionPolicy Bypass -File "$PSScriptRoot\usb.ps1" -Commandes wifi -Port $port | Where-Object { $_ -match '^\{"type":"wifi"' } | Select-Object -Last 1 }      # une reponse USB se perd parfois
    if ($l) { $MDP = ($l | ConvertFrom-Json).motDePasse }
  }
  if (!$MDP) { $MDP = 'moktofaces' }           # firmware d'avant la 0.4
  if ($Carte) { $vus = @($vus | Where-Object { $_ -eq "Mokto-$Carte" }) }
  if ($vus.Count -ne 1) { throw "il faut une seule carte, $($vus.Count) trouvee(s) : preciser -Carte NOM" }
  if ($Reset -and !$port) { throw 'carte absente en USB, -Reset impossible' }

  # filet : un autre processus remet le wifi si celui-ci meurt
  $cmd = "Start-Sleep $SECOURS; netsh wlan connect 'name=$($maison -replace "'", "''")' 'interface=$($wifi.Name)'"
  $garde = Start-Process powershell -PassThru -WindowStyle Hidden -ArgumentList '-NoProfile', '-EncodedCommand', ([Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($cmd)))
  Start-Sleep $Delai; $coupe = $true

  $noms = $vus; $e = Read-Etat $noms; Show-Etat 'avant' $e
  if (!$e) { throw 'impossible de joindre la carte' }
  foreach ($q in $Requetes -split ',' | Where-Object { $_ }) {
    $r = (curl.exe -s -m 8 $(if ($q -like '/set*') { @('-X', 'POST', '-H', "Origin: $URL") }) "$URL$q") -join ''
    if ($q -like '/set*' -and $r -match '"nom"') { Start-Sleep 6; $e = Read-Etat $noms; Show-Etat $q $e } else { Dire "$q : $r" }      # 6 s : la vitesse est mesuree sur 2 s
  }
  if ($Nom) {
    if ($e.nom -eq $Nom) { throw "la carte s'appelle deja $Nom : choisir un autre nom" }
    $r = (curl.exe -s -m 8 -X POST -H "Origin: $URL" "$URL/set?nom=$([Uri]::EscapeDataString($Nom))") -join ''
    Dire "/set?nom=$Nom : $(if ($r -match 'erreur') { $r } elseif ($r) { 'accepte' } else { 'pas de reponse' })"
    $noms = @("Mokto-$Nom") + $noms
    Start-Sleep 6; $e = Read-Etat $noms; Show-Etat 'apres renommage' $e
  }
  if ($Reset) {
    Reset-Carte $port; Dire "redemarrage par $port"
    Start-Sleep 5; $e = Read-Etat $noms; Show-Etat 'apres RST' $e
  }
  if ($Nom) { Dire $(if ($e.nom -eq $Nom) { "RESULTAT : le nom $Nom est garde" } else { "RESULTAT : ECHEC, nom final = $($e.nom)" }) }
} catch { Dire "ERREUR : $_" }
finally {
  if ($coupe) {
    for ($i = 0; $i -lt 5 -and (Get-Ssid) -ne $maison; $i++) { [void](netsh wlan connect "name=$maison" "interface=$($wifi.Name)"); Start-Sleep 6 }
    [void](netsh wlan delete profile "name=$PROFIL" "interface=$($wifi.Name)")
    Dire "wifi du PC : $(Get-Ssid)"
  }
  if ($garde -and (!$coupe -or (Get-Ssid) -eq $maison)) { Stop-Process -Id $garde.Id -ErrorAction SilentlyContinue }
  Dire 'FIN'
}
