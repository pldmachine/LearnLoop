' Uruchamia Pomodoro (ikona w zasobniku + okienko) bez okna konsoli.
Set fso = CreateObject("Scripting.FileSystemObject")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
CreateObject("WScript.Shell").Run "powershell.exe -NoProfile -STA -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & dir & "\pomodoro.ps1""", 0, False
