$FrontendDir = Join-Path $PSScriptRoot "..\..\frontend"

Write-Host "⏳ [Windows PowerShell] Checking frontend syntax with Vite build..." -ForegroundColor Cyan

if (Test-Path $FrontendDir) {
    Push-Location $FrontendDir
    
    try {
        # اجرای بیلد آزمایشی در ویندوز بدون تولید فایل فیزیکی
        $buildOutput = npm run build 2>&1
        $buildExitCode = $LASTEXITCODE
        
        if ($buildExitCode -ne 0) {
            Write-Host "❌ Error: Frontend build failed! Check your React/Tailwind syntax." -ForegroundColor Red
            Write-Host $buildOutput -ForegroundColor Yellow
            Pop-Location
            exit 1
        }
        
        Write-Host "✅ Frontend syntax cleared successfully." -ForegroundColor Green
    }
    catch {
        Write-Host "❌ Error: An exception occurred during build check." -ForegroundColor Red
        Write-Host $_.Exception.Message -ForegroundColor Yellow
        Pop-Location
        exit 1
    }
    finally {
        Pop-Location
    }
}
else {
    Write-Host "⚠️ Warning: Frontend directory not found at $FrontendDir" -ForegroundColor Yellow
}

exit 0