Option Explicit

Dim fso, shell, appDir, port, baseUrl
Dim nodeExe, nodeCandidates, logPath, errMsg
Dim edgePath, edgeCandidates, candidate, i
Dim serverReady, launchCmd

Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

appDir = fso.GetParentFolderName(WScript.ScriptFullName)
port = "18920"
baseUrl = "http://127.0.0.1:" & port
logPath = appDir & "\server.log"

Function IsServerReady(url)
    On Error Resume Next
    Dim http, body
    Set http = CreateObject("WinHttp.WinHttpRequest.5.1")
    http.SetProxy 1
    http.SetTimeouts 500, 500, 500, 1000
    http.Open "GET", url & "/healthz", False
    http.Send
    If Err.Number = 0 And http.Status = 200 Then
        body = http.ResponseText
        If InStr(body, """ok"":true") > 0 Or InStr(body, """status"":""ready""") > 0 Then
            IsServerReady = True
            On Error GoTo 0
            Exit Function
        End If
    End If
    Err.Clear
    IsServerReady = False
    On Error GoTo 0
End Function

nodeExe = ""
nodeCandidates = Array( _
    "C:\Program Files\nodejs\node.exe", _
    "C:\Program Files (x86)\nodejs\node.exe", _
    shell.ExpandEnvironmentStrings("%LOCALAPPDATA%\Programs\nodejs\node.exe") _
)

For Each candidate In nodeCandidates
    If fso.FileExists(candidate) Then
        nodeExe = candidate
        Exit For
    End If
Next

If nodeExe = "" Then
    nodeExe = "node.exe"
End If

serverReady = IsServerReady(baseUrl)

If Not serverReady Then
    shell.CurrentDirectory = appDir
    launchCmd = "cmd.exe /c "" """ & nodeExe & """ """ & appDir & "\src\server.mjs"" --port " & port & " > """ & logPath & """ 2>&1 """
    shell.Run launchCmd, 0, False
    For i = 1 To 40
        WScript.Sleep 300
        If IsServerReady(baseUrl) Then
            serverReady = True
            Exit For
        End If
    Next
End If

If Not serverReady Then
    errMsg = "Failed to start local server on " & baseUrl & "." & vbCrLf & "Check log: " & logPath
    MsgBox errMsg, 16, "设备与资产管理助手"
    WScript.Quit 1
End If

edgePath = ""
edgeCandidates = Array( _
    "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe", _
    "C:\Program Files\Microsoft\Edge\Application\msedge.exe", _
    shell.ExpandEnvironmentStrings("%LOCALAPPDATA%\Microsoft\Edge\Application\msedge.exe") _
)

For Each candidate In edgeCandidates
    If fso.FileExists(candidate) Then
        edgePath = candidate
        Exit For
    End If
Next

If edgePath <> "" Then
    shell.Run """" & edgePath & """ --app=" & baseUrl, 1, False
Else
    shell.Run "msedge.exe --app=" & baseUrl, 1, False
End If
