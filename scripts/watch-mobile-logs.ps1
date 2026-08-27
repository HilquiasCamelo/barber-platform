$ErrorActionPreference = "Stop"
$deviceId = "ZF5232BMQH"
$packageName = "com.hilquias.barberflow"

$connected = adb devices | Select-String "^$deviceId\s+device$"
if (-not $connected) {
  Write-Host "Motorola nao esta conectado ou autorizado no ADB." -ForegroundColor Red
  Read-Host "Pressione Enter para fechar"
  exit 1
}

adb -s $deviceId reverse tcp:8081 tcp:8081 | Out-Null
adb -s $deviceId reverse tcp:18080 tcp:80 | Out-Null
adb -s $deviceId shell monkey -p $packageName -c android.intent.category.LAUNCHER 1 | Out-Null

Clear-Host
Write-Host "BarberFlow - Android ao vivo" -ForegroundColor Cyan
Write-Host "Dispositivo: $deviceId | React Native + falhas Android" -ForegroundColor DarkGray
Write-Host "Ctrl+C encerra o acompanhamento.`n" -ForegroundColor Yellow
& adb -s $deviceId logcat -v color 'ReactNativeJS:V' 'AndroidRuntime:E' '*:S'
