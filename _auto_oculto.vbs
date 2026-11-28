' Ejecuta _auto.bat sin mostrar ninguna ventana.
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
carpeta = fso.GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = carpeta
sh.Run "cmd /c """ & carpeta & "\_auto.bat""", 0, True
