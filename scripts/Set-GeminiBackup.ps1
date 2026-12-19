$ErrorActionPreference = 'Stop'
$envPath = Join-Path (Split-Path $PSScriptRoot -Parent) '.env'
$secret = Read-Host 'Paste backup Gemini API key (input hidden)' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try {
    $key = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr).Trim()
    $key = $key.Trim([char]0xFEFF, [char]0x200B).Trim()
    $key = $key -replace '^(?i)(?:export\s+)?(?:GEMINI_BACKUP_API_KEY|GEMINI_API_KEY|GOOGLE_API_KEY)\s*=\s*', ''
    $key = $key.Trim().Trim([char]34, [char]39).Trim()
    if ([string]::IsNullOrWhiteSpace($key)) {
        throw 'No key was entered. Run again and paste with right-click or Ctrl+Shift+V.'
    }
    if ($key -notmatch '^[A-Za-z0-9_-]{20,200}$') {
        throw 'The pasted value contains unexpected characters or has an unusual length. Copy only the API key from Google AI Studio and try again. Nothing was saved.'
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
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
    $key = $null
    $content = $null
    $line = $null
    $secret.Dispose()
}
