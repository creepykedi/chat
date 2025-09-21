# Test Database Setup

This project now includes a separate test database configuration for better test isolation and reliability.

## Overview

The test database setup provides:
- **Isolated test database** (`test_db`) separate from the main database
- **Separate Redis instance** for test caching
- **Temporary storage** using tmpfs for faster test execution
- **Clean test environment** that doesn't interfere with development

## Quick Start

### Windows PowerShell
```powershell
# Start test environment
.\test-db.ps1 -Action start

# Run E2E tests with test database
.\test-db.ps1 -Action test

# Stop test environment
.\test-db.ps1 -Action stop
```

### Linux/macOS Bash
```bash
# Start test environment
./test-db.sh start

# Run E2E tests with test database
./test-db.sh test

# Stop test environment
./test-db.sh stop
```

### Manual Docker Commands
```bash
# Start test environment
docker-compose -f docker-compose.test.yml up -d

# Run tests in test environment
docker-compose -f docker-compose.test.yml exec test-backend npm run test:e2e:db

# Stop test environment
docker-compose -f docker-compose.test.yml down
```

## Configuration

### Test Database Connection
- **Host**: localhost
- **Port**: 5435 (different from main database port 5434)
- **Database**: test_db
- **User**: postgres
- **Password**: postgres

### Test Redis Connection
- **Host**: localhost  
- **Port**: 6380 (different from main Redis port 6379)

### Test Backend API
- **URL**: http://localhost:3001 (different from main backend port 3000)

## Environment Variables

The test setup automatically configures these environment variables:

```bash
DB_HOST=test-db (or localhost when running outside Docker)
DB_PORT=5432 (internal) / 5435 (external)
DB_NAME=test_db
REDIS_HOST=test-redis (or localhost when running outside Docker)  
REDIS_PORT=6379 (internal) / 6380 (external)
NODE_ENV=test
```

## Test Database Features

### 1. **Temporary Storage**
- Uses tmpfs for database and Redis storage
- Faster I/O operations
- Automatically cleaned up when containers stop

### 2. **Test Isolation** 
- Separate database prevents test data from affecting development
- Each test run starts with a clean database state
- User seeding ensures required test data exists

### 3. **Easy Management**
```bash
# Clean up everything (removes volumes)
.\test-db.ps1 -Action clean

# Restart with fresh database
.\test-db.ps1 -Action restart

# View logs
.\test-db.ps1 -Action logs
```

## Integration with E2E Tests

The E2E tests automatically:
1. **Detect test environment** using `NODE_ENV=test` and database name
2. **Seed required test data** (test user `vector@desp.me`)
3. **Use unique timestamps** in chat names to prevent conflicts
4. **Clean up properly** after test completion

## Running Both Environments

You can run both the main development environment and test environment simultaneously:

```bash
# Main development environment
docker-compose -f docker-compose.multi.yml up -d

# Test environment (in parallel)
docker-compose -f docker-compose.test.yml up -d
```

Each uses different ports so they don't conflict.

## Benefits

### ✅ **Test Isolation**
- Tests don't interfere with development data
- Predictable test outcomes
- Clean state for each test run

### ✅ **Performance**
- tmpfs storage for faster database operations
- Dedicated test infrastructure
- Parallel execution with development environment

### ✅ **Reliability** 
- Consistent test environment
- No dependency on external database state
- Automatic cleanup and seeding

### ✅ **Developer Experience**
- Simple management scripts
- Clear separation of concerns
- Easy to debug test-specific issues

## Troubleshooting

### Port Conflicts
If you see port conflicts, ensure the main development environment is using different ports:
- Main DB: 5434, Test DB: 5435
- Main Redis: 6379, Test Redis: 6380  
- Main Backend: 3000, Test Backend: 3001

### Database Connection Issues
Check that the test database is running:
```bash
docker-compose -f docker-compose.test.yml ps
```

### Test Failures
View test environment logs:
```bash
.\test-db.ps1 -Action logs
```

## Migration from Old Setup

The old E2E tests that ran against the main database will continue to work, but for better isolation, use the new test database setup:

**Old way:**
```bash
docker-compose -f docker-compose.multi.yml exec backend-1 npm run test:e2e
```

**New way (recommended):**
```bash
.\test-db.ps1 -Action start
.\test-db.ps1 -Action test
```