; Extra steps for the Windows uninstaller.
!macro customUnInstall
  ; Remove the "start at login" entry the app may have created (name must match LOGIN_ITEM_NAME in main.js).
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Crackdown"
!macroend
