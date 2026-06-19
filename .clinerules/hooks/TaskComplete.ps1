Write-Host "🏁 [Windows PowerShell] Task completed. Checking Redis container status..." -ForegroundColor Cyan

# بررسی روشن بودن کانتینر ردیس در داکرِ ویندوز
try {
    $DockerCheck = docker ps 2>$null | Select-String "cafe_redis"
    
    if ($DockerCheck) {
        $flushResult = docker exec cafe_redis redis-cli flushall 2>&1
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host "🧹 Redis cache cleared successfully inside Docker container." -ForegroundColor Green
        }
        else {
            Write-Host "⚠️ Warning: Failed to flush Redis cache." -ForegroundColor Yellow
            Write-Host $flushResult -ForegroundColor Yellow
        }
    }
    else {
        Write-Host "⚠️ Warning: cafe_redis container is not running. Skipping cache flush." -ForegroundColor Yellow
    }
}
catch {
    Write-Host "⚠️ Warning: Docker is not available or not running. Skipping cache flush." -ForegroundColor Yellow
    Write-Host $_.Exception.Message -ForegroundColor Gray
}

exit 0