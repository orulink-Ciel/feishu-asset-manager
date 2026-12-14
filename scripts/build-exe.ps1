param(
    [switch]$CreateDesktopShortcut
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$RootDir = Split-Path -Parent $PSScriptRoot
$AssetsDir = Join-Path $RootDir "assets"
$IconPath = Join-Path $AssetsDir "app.ico"
$CsPath = Join-Path $RootDir "launcher\Program.cs"
$ExePath = Join-Path $RootDir "设备管理助手.exe"
$CscPath = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"

if (-not (Test-Path $CscPath)) {
    throw "未找到 .NET Framework 编译器: $CscPath"
}

if (-not (Test-Path $AssetsDir)) {
    New-Item -ItemType Directory -Path $AssetsDir -Force | Out-Null
}

# 1. Generate multi-size blue rounded-square 'O' icon (16, 32, 48, 256)
Add-Type -AssemblyName System.Drawing

function New-RoundedRectPath {
    param([float]$x, [float]$y, [float]$w, [float]$h, [float]$r)
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $r * 2
    $path.AddArc($x, $y, $d, $d, 180, 90)
    $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
    $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
    $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
    $path.CloseFigure()
    return $path
}

function New-IconPngBytes {
    param([int]$Size)
    $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.Clear([System.Drawing.Color]::Transparent)

    $pad = [Math]::Max(1, [int]($Size * 0.06))
    $rectSize = $Size - ($pad * 2)
    $radius = [Math]::Max(2, [float]($Size * 0.22))
    $bgPath = New-RoundedRectPath -x $pad -y $pad -w $rectSize -h $rectSize -r $radius

    $c1 = [System.Drawing.Color]::FromArgb(255, 37, 99, 235)   # #2563EB
    $c2 = [System.Drawing.Color]::FromArgb(255, 29, 78, 216)   # #1D4ED8
    $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        (New-Object System.Drawing.PointF(0, 0)),
        (New-Object System.Drawing.PointF($Size, $Size)),
        $c1,
        $c2
    )
    $g.FillPath($brush, $bgPath)

    # White 'O' ring
    $ringMargin = [float]($Size * 0.26)
    $ringSize = $Size - ($ringMargin * 2)
    $strokeWidth = [Math]::Max(2.0, [float]($Size * 0.14))
    $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::White, $strokeWidth)
    $g.DrawEllipse($pen, $ringMargin, $ringMargin, $ringSize, $ringSize)

    $pen.Dispose()
    $brush.Dispose()
    $bgPath.Dispose()
    $g.Dispose()

    $ms = New-Object System.IO.MemoryStream
    $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    $bytes = $ms.ToArray()
    $ms.Dispose()
    return ,$bytes
}

$sizes = @(16, 32, 48, 256)
$frames = @()
foreach ($s in $sizes) {
    $frames += ,@{ Size = $s; Data = (New-IconPngBytes -Size $s) }
}

$fs = [System.IO.File]::Open($IconPath, [System.IO.FileMode]::Create, [System.IO.FileAccess]::Write)
$bw = New-Object System.IO.BinaryWriter($fs)
# ICONDIR header: reserved(2)=0, type(2)=1, count(2)
$bw.Write([uint16]0)
$bw.Write([uint16]1)
$bw.Write([uint16]$frames.Count)

$offset = 6 + (16 * $frames.Count)
foreach ($f in $frames) {
    $dimByte = if ($f.Size -ge 256) { [byte]0 } else { [byte]$f.Size }
    $bw.Write($dimByte)                   # width
    $bw.Write($dimByte)                   # height
    $bw.Write([byte]0)                    # color count
    $bw.Write([byte]0)                    # reserved
    $bw.Write([uint16]1)                  # planes
    $bw.Write([uint16]32)                 # bpp
    $bw.Write([uint32]$f.Data.Length)     # bytes in res
    $bw.Write([uint32]$offset)            # image offset
    $offset += $f.Data.Length
}
foreach ($f in $frames) {
    $bw.Write($f.Data)
}
$bw.Close()
$fs.Close()
Write-Output "Generated icon: $IconPath"

# 2. Compile launcher/Program.cs -> 设备管理助手.exe
& $CscPath /nologo /utf8output /target:winexe /optimize+ "/win32icon:$IconPath" "/out:$ExePath" /r:System.dll /r:System.Windows.Forms.dll $CsPath
if ($LASTEXITCODE -ne 0) {
    throw "csc.exe compilation failed with exit code $LASTEXITCODE"
}
Write-Output "Built exe: $ExePath"

# 3. Optionally create Desktop shortcut (using Unicode IShellLinkW so Chinese paths never mangle)
if ($CreateDesktopShortcut) {
    Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;
using System.Text;

[ComImport]
[Guid("00021401-0000-0000-C000-000000000046")]
public class ShellLink { }

[ComImport]
[InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
[Guid("000214F9-0000-0000-C000-000000000046")]
public interface IShellLinkW
{
    void GetPath([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszFile, int cchMaxPath, IntPtr pfd, int fFlags);
    void GetIDList(out IntPtr ppidl);
    void SetIDList(IntPtr pidl);
    void GetDescription([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszName, int cchMaxName);
    void SetDescription([MarshalAs(UnmanagedType.LPWStr)] string pszName);
    void GetWorkingDirectory([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszDir, int cchMaxPath);
    void SetWorkingDirectory([MarshalAs(UnmanagedType.LPWStr)] string pszDir);
    void GetArguments([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszArgs, int cchMaxPath);
    void SetArguments([MarshalAs(UnmanagedType.LPWStr)] string pszArgs);
    void GetHotkey(out short pwHotkey);
    void SetHotkey(short wHotkey);
    void GetShowCmd(out int piShowCmd);
    void SetShowCmd(int iShowCmd);
    void GetIconLocation([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder pszIconPath, int cchIconPath, out int piIcon);
    void SetIconLocation([MarshalAs(UnmanagedType.LPWStr)] string pszIconPath, int iIcon);
    void SetRelativePath([MarshalAs(UnmanagedType.LPWStr)] string pszPathRel, int dwReserved);
    void Resolve(IntPtr hwnd, int fFlags);
    void SetPath([MarshalAs(UnmanagedType.LPWStr)] string pszFile);
}

public static class ShortcutHelper
{
    public static void Create(string lnkPath, string targetPath, string workingDir, string iconPath, string description)
    {
        var link = (IShellLinkW)new ShellLink();
        link.SetPath(targetPath);
        link.SetWorkingDirectory(workingDir);
        link.SetIconLocation(iconPath, 0);
        link.SetDescription(description);
        var file = (IPersistFile)link;
        file.Save(lnkPath, false);
    }
}
"@
    $desktop = [Environment]::GetFolderPath("Desktop")
    $lnkPath = Join-Path $desktop "设备管理助手.lnk"
    [ShortcutHelper]::Create($lnkPath, $ExePath, $RootDir, $IconPath, "设备与资产管理桌面助手")
    Write-Output "Created shortcut: $lnkPath"
}
