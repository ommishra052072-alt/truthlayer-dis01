param([switch]$FromClipboard)
$ErrorActionPreference = 'Stop'
$envPath = Join-Path (Split-Path $PSScriptRoot -Parent) '.env'
$ptr = [IntPtr]::Zero
$secret = $null
try {
    if ($FromClipboard) {
        $key = Get-Clipboard -Raw
    } else {
        $secret = Read-Host 'Paste backup Gemini API key (input hidden)' -AsSecureString
        $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
        $key = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
    }
    if ([string]::IsNullOrWhiteSpace($key)) { throw 'No text found. Copy the API key first.' }
    $key = $key.Trim().Trim([char]0xFEFF, [char]0x200B).Trim()
    $key = $key -replace '(?i)^(?:export\s+)?(?:GEMINI_BACKUP_API_KEY|GEMINI_API_KEY|GOOGLE_API_KEY)\s*=\s*', ''
    $key = $key.Trim().Trim([char]34, [char]39).Trim()
    if ($key -notmatch '^[A-Za-z0-9_.-]{20,200}$') {
        throw 'The copied value is not a single API key. In Google AI Studio, use the Copy button beside the key, then retry. Nothing was saved.'
    }
    $content = if (Test-Path -LiteralPath $envPath) { [IO.File]::ReadAllText($envPath) } else { '' }
    $line = 'GEMINI_BACKUP_API_KEY=' + $key
    $pattern = '(?m)^\s*GEMINI_BACKUP_API_KEY\s*=.*$'
    if ([regex]::IsMatch($content, $pattern)) {
        $content = [regex]::Replace($content, $pattern, $line)
    } else {
        $content = $content.TrimEnd() + [Environment]::NewLine + $line + [Environment]::NewLine
    }
    [IO.File]::WriteAllText($envPath, $content, (New-Object Text.UTF8Encoding($false)))
    Write-Host 'Backup key saved to the local server .env file.'
} finally {
    if ($ptr -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
    if ($null -ne $secret) { $secret.Dispose() }
    $key = $null
    $content = $null
    $line = $null
}
