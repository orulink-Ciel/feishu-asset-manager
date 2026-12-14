param(
    [string]$ItemsJsonPath = "",
    [string]$Title = "",
    [string]$Code = "",
    [string]$BadgeText = "固定资产",
    [string]$WarnText = "",
    [string]$PrinterName = "",
    [string]$LogoPath = "",
    [string]$BrandText = "FIXED ASSET",
    [string]$OutputDir = "",
    [switch]$DryRun
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Add-Type -AssemblyName System.Drawing
if ($PSVersionTable.PSEdition -eq 'Core') {
    Add-Type -AssemblyName System.Drawing.Common
}

# Code 128B encoding table: value 0..106 -> bar/space widths (sum = 11, Stop = 13)
$script:CODE128_PATTERNS = @(
    "212222","222122","222221","121223","121322","131222","122213","122312","132212","221213",
    "221312","231212","112232","122132","122231","113222","123122","123221","223211","221132",
    "221231","213212","223112","312131","311222","321122","321221","312212","322112","322211",
    "212123","212321","232121","111323","131123","131321","112313","132113","132311","211313",
    "231113","231311","112133","112331","132131","113123","113321","133121","313121","211331",
    "231131","213113","213311","213131","311123","311321","331121","312113","312311","332111",
    "314111","221411","431111","111224","111422","121124","121421","141122","141221","112214",
    "112412","122114","122411","142112","142211","241211","221114","413111","241112","134111",
    "111242","121142","121241","114212","124112","124211","411212","421112","421211","212141",
    "214121","412121","111143","111341","131141","114113","114311","411113","411311","113141",
    "114131","311141","411131","211412","211214","211232","2331112"
)

function Get-Code128BModules {
    param([string]$Text)
    if ([string]::IsNullOrEmpty($Text)) {
        throw "Barcode text cannot be empty."
    }
    $values = New-Object System.Collections.Generic.List[int]
    $values.Add(104) # Start B
    $checksum = 104
    $chars = $Text.ToCharArray()
    for ($i = 0; $i -lt $chars.Length; $i++) {
        $ascii = [int][char]$chars[$i]
        if ($ascii -lt 32 -or $ascii -gt 126) {
            throw "Unsupported character in Code 128B: '$($chars[$i])' (ASCII $ascii)"
        }
        $val = $ascii - 32
        $values.Add($val)
        $checksum += ($i + 1) * $val
    }
    $values.Add($checksum % 103)
    $values.Add(106) # Stop

    $sb = New-Object System.Text.StringBuilder
    foreach ($v in $values) {
        [void]$sb.Append($script:CODE128_PATTERNS[$v])
    }
    return $sb.ToString()
}

function Load-CroppedLogo {
    param([string]$Path)
    if ([string]::IsNullOrWhiteSpace($Path) -or -not (Test-Path -LiteralPath $Path)) {
        return $null
    }
    $src = [System.Drawing.Bitmap]::FromFile($Path)
    try {
        # Crop at (82, 458, 835, 83) clamped to image bounds
        $x = [Math]::Max(0, [Math]::Min(82, $src.Width - 1))
        $y = [Math]::Max(0, [Math]::Min(458, $src.Height - 1))
        $w = [Math]::Min(835, $src.Width - $x)
        $h = [Math]::Min(83, $src.Height - $y)
        if ($w -le 0 -or $h -le 0) {
            return $null
        }
        $cropRect = New-Object System.Drawing.Rectangle($x, $y, $w, $h)
        $cropped = $src.Clone($cropRect, $src.PixelFormat)
        return $cropped
    } finally {
        $src.Dispose()
    }
}

function Draw-Label {
    param(
        [System.Drawing.Graphics]$G,
        [hashtable]$Item,
        [System.Drawing.Image]$LogoImg
    )
    # 50mm x 30mm at 203 DPI = 400 x 240 pixels
    $W = 400
    $H = 240

    $G.PageUnit = [System.Drawing.GraphicsUnit]::Pixel
    $G.Clear([System.Drawing.Color]::White)
    $G.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::None
    $G.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::SingleBitPerPixelGridFit
    $G.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

    $blackBrush = [System.Drawing.Brushes]::Black
    $whiteBrush = [System.Drawing.Brushes]::White
    $blackPen = New-Object System.Drawing.Pen([System.Drawing.Color]::Black, 2)

    try {
        # 1. Top row: Logo on left, Badge on top-right
        if ($null -ne $LogoImg) {
            $logoH = 22
            $logoW = [int][Math]::Round($LogoImg.Width * ($logoH / [double]$LogoImg.Height))
            if ($logoW -gt 235) { $logoW = 235 }
            $G.DrawImage($LogoImg, (New-Object System.Drawing.Rectangle(14, 10, $logoW, $logoH)))
        } else {
            $fallbackFont = New-Object System.Drawing.Font("Microsoft YaHei", 13, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
            $G.DrawString($BrandText, $fallbackFont, $blackBrush, 14, 12)
            $fallbackFont.Dispose()
        }

        $badge = if ($Item.badgeText) { [string]$Item.badgeText } else { "固定资产" }
        $badgeFont = New-Object System.Drawing.Font("Microsoft YaHei", 13, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
        $badgeRect = New-Object System.Drawing.Rectangle(292, 8, 94, 24)
        $G.FillRectangle($blackBrush, $badgeRect)
        $sfCenter = New-Object System.Drawing.StringFormat
        $sfCenter.Alignment = [System.Drawing.StringAlignment]::Center
        $sfCenter.LineAlignment = [System.Drawing.StringAlignment]::Center
        $G.DrawString($badge, $badgeFont, $whiteBrush, (New-Object System.Drawing.RectangleF(292, 8, 94, 24)), $sfCenter)
        $badgeFont.Dispose()

        # Thin horizontal divider below header (no side borders!)
        $G.DrawLine($blackPen, 14, 37, 386, 37)

        # 2. Title
        $titleText = if ($Item.title) { [string]$Item.title } else { [string]$Item.code }
        $titleSize = 24
        if ($titleText.Length -gt 14) { $titleSize = 20 }
        if ($titleText.Length -gt 20) { $titleSize = 16 }
        $titleFont = New-Object System.Drawing.Font("Microsoft YaHei", $titleSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
        $G.DrawString($titleText, $titleFont, $blackBrush, (New-Object System.Drawing.RectangleF(12, 42, 376, 34)), $sfCenter)
        $titleFont.Dispose()

        # 3. Optional high-contrast warning bar
        $warn = if ($Item.warnText) { ([string]$Item.warnText).Trim() } else { "" }
        $barcodeY = 82
        $barcodeH = 114
        if ($warn.Length -gt 0) {
            $warnRect = New-Object System.Drawing.Rectangle(14, 78, 372, 26)
            $G.FillRectangle($blackBrush, $warnRect)
            $warnSize = if ($warn.Length -gt 18) { 13 } else { 15 }
            $warnFont = New-Object System.Drawing.Font("Microsoft YaHei", $warnSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
            $G.DrawString($warn, $warnFont, $whiteBrush, (New-Object System.Drawing.RectangleF(14, 78, 372, 26)), $sfCenter)
            $warnFont.Dispose()
            $barcodeY = 110
            $barcodeH = 86
        }

        # 4. Native 203 DPI zero-scaling Code 128B 1D barcode (2 dots bar width, pure white quiet zones)
        $codeText = ([string]$Item.code).Trim()
        $pattern = Get-Code128BModules -Text $codeText
        $totalModules = 0
        foreach ($ch in $pattern.ToCharArray()) {
            $totalModules += ([int]$ch - [int][char]'0')
        }
        $dotWidth = 2
        if (($totalModules * $dotWidth) -gt ($W - 24)) {
            $dotWidth = 1
        }
        $barcodeW = $totalModules * $dotWidth
        $startX = [int][Math]::Floor(($W - $barcodeW) / 2.0)
        $curX = $startX
        $isBar = $true
        foreach ($ch in $pattern.ToCharArray()) {
            $runModules = [int]$ch - [int][char]'0'
            $runPx = $runModules * $dotWidth
            if ($isBar) {
                $G.FillRectangle($blackBrush, $curX, $barcodeY, $runPx, $barcodeH)
            }
            $curX += $runPx
            $isBar = -not $isBar
        }

        # 5. Human-readable code text below barcode
        $codeFont = New-Object System.Drawing.Font("Consolas", 18, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
        $G.DrawString($codeText, $codeFont, $blackBrush, (New-Object System.Drawing.RectangleF(10, 200, 380, 30)), $sfCenter)
        $codeFont.Dispose()
        $sfCenter.Dispose()
    } finally {
        $blackPen.Dispose()
    }
}

# Load items
$items = @()
if ($ItemsJsonPath -ne "") {
    if (-not (Test-Path -LiteralPath $ItemsJsonPath)) {
        throw "ItemsJsonPath not found: $ItemsJsonPath"
    }
    $raw = Get-Content -LiteralPath $ItemsJsonPath -Raw -Encoding UTF8
    $parsed = $raw | ConvertFrom-Json
    if ($parsed -is [System.Array]) {
        foreach ($p in $parsed) {
            $items += @{
                title     = [string]$p.title
                code      = [string]$p.code
                badgeText = if ($p.badgeText) { [string]$p.badgeText } else { "固定资产" }
                warnText  = if ($p.warnText) { [string]$p.warnText } else { "" }
            }
        }
    } else {
        $items += @{
            title     = [string]$parsed.title
            code      = [string]$parsed.code
            badgeText = if ($parsed.badgeText) { [string]$parsed.badgeText } else { "固定资产" }
            warnText  = if ($parsed.warnText) { [string]$parsed.warnText } else { "" }
        }
    }
} elseif ($Code -ne "") {
    $items += @{
        title     = if ($Title -ne "") { $Title } else { $Code }
        code      = $Code
        badgeText = $BadgeText
        warnText  = $WarnText
    }
} else {
    throw "Either -ItemsJsonPath or -Code must be provided."
}

if ($items.Count -eq 0) {
    throw "No label items to print."
}

$logoImg = Load-CroppedLogo -Path $LogoPath
$previews = @()

try {
    if ($DryRun) {
        if ($OutputDir -eq "") {
            $OutputDir = Join-Path $env:TEMP "asset-labels"
        }
        if (-not (Test-Path -LiteralPath $OutputDir)) {
            [void](New-Item -ItemType Directory -Path $OutputDir -Force)
        }
        $ts = Get-Date -Format "yyyyMMddHHmmssfff"
        for ($i = 0; $i -lt $items.Count; $i++) {
            $it = $items[$i]
            $bmp = New-Object System.Drawing.Bitmap(400, 240)
            $bmp.SetResolution(203, 203)
            $g = [System.Drawing.Graphics]::FromImage($bmp)
            try {
                Draw-Label -G $g -Item $it -LogoImg $logoImg
            } finally {
                $g.Dispose()
            }
            $safeCode = ($it.code -replace '[^a-zA-Z0-9_-]', '_')
            $outPath = Join-Path $OutputDir "label_${ts}_${i}_${safeCode}.png"
            $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
            $bmp.Dispose()
            $previews += $outPath
        }
    } else {
        if ([string]::IsNullOrWhiteSpace($PrinterName)) {
            throw "PrinterName is required when not running in -DryRun mode."
        }
        $printDoc = New-Object System.Drawing.Printing.PrintDocument
        $printDoc.PrinterSettings.PrinterName = $PrinterName
        if (-not $printDoc.PrinterSettings.IsValid) {
            throw "Printer '$PrinterName' is not installed or invalid."
        }
        $paperSize = New-Object System.Drawing.Printing.PaperSize("50x30mm", 197, 118)
        $printDoc.DefaultPageSettings.PaperSize = $paperSize
        $printDoc.DefaultPageSettings.Margins = New-Object System.Drawing.Printing.Margins(0, 0, 0, 0)
        $printDoc.DocumentName = "Asset Labels ($($items.Count))"

        $script:pageIndex = 0
        $printDoc.add_PrintPage({
            param($sender, $e)
            $it = $items[$script:pageIndex]
            Draw-Label -G $e.Graphics -Item $it -LogoImg $logoImg
            $script:pageIndex++
            $e.HasMorePages = ($script:pageIndex -lt $items.Count)
        })
        $printDoc.Print()
        $printDoc.Dispose()
    }
} finally {
    if ($null -ne $logoImg) {
        $logoImg.Dispose()
    }
}

$result = @{
    ok       = $true
    dryRun   = [bool]$DryRun
    printer  = $PrinterName
    count    = $items.Count
    previews = $previews
}
$result | ConvertTo-Json -Compress
