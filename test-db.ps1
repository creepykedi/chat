# Test Database Management Script for Windows PowerShell

param(
    [Parameter(Mandatory=$true)]
    [ValidateSet("start", "stop", "clean", "restart", "logs", "test", "status")]
    [string]$Action
)

switch ($Action) {
    "start" {
        Write-Host "Starting test database environment..." -ForegroundColor Green
        docker-compose -f docker-compose.test.yml up -d
        Write-Host "Test environment started!" -ForegroundColor Green
        Write-Host "Test Database: postgresql://postgres:postgres@localhost:5435/test_db" -ForegroundColor Cyan
        Write-Host "Test Redis: redis://localhost:6380" -ForegroundColor Cyan
        Write-Host "Test Backend: http://localhost:3001" -ForegroundColor Cyan
    }
    
    "stop" {
        Write-Host "Stopping test database environment..." -ForegroundColor Yellow
        docker-compose -f docker-compose.test.yml down
        Write-Host "Test environment stopped!" -ForegroundColor Green
    }
    
    "clean" {
        Write-Host "Cleaning test database environment..." -ForegroundColor Yellow
        docker-compose -f docker-compose.test.yml down -v
        docker-compose -f docker-compose.test.yml rm -f
        Write-Host "Test environment cleaned!" -ForegroundColor Green
    }
    
    "restart" {
        Write-Host "Restarting test database environment..." -ForegroundColor Yellow
        docker-compose -f docker-compose.test.yml down
        docker-compose -f docker-compose.test.yml up -d
        Write-Host "Test environment restarted!" -ForegroundColor Green
    }
    
    "logs" {
        Write-Host "Showing test environment logs..." -ForegroundColor Cyan
        docker-compose -f docker-compose.test.yml logs -f
    }
    
    "status" {
        Write-Host "Test environment status:" -ForegroundColor Cyan
        docker-compose -f docker-compose.test.yml ps
    }
    
    "test" {
        Write-Host "Running E2E tests with test database..." -ForegroundColor Magenta
        docker-compose -f docker-compose.test.yml exec test-backend npm run test:e2e:db
    }
}