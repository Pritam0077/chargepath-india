Option Explicit
' Task Scheduler starts the trusted local publisher without opening a console.
Dim shell, args, env, node, gitDir
Set shell = CreateObject("WScript.Shell")
Set args = WScript.Arguments
Set env = shell.Environment("Process")
node = args(0)
gitDir = args(1)
env("PATH") = gitDir & ";" & env("PATH")
WScript.Quit shell.Run(Chr(34) & node & Chr(34) & " .\publish.mjs", 0, True)
