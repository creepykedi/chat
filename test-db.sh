#!/bin/bash

# Test Database Management Script

case "$1" in
  "start")
    echo "🚀 Starting test database environment..."
    docker-compose -f docker-compose.test.yml up -d
    echo "✅ Test environment started!"
    echo "📊 Test Database: postgresql://postgres:postgres@localhost:5435/test_db"
    echo "🔴 Test Redis: redis://localhost:6380"
    echo "🌐 Test Backend: http://localhost:3001"
    ;;
    
  "stop")
    echo "🛑 Stopping test database environment..."
    docker-compose -f docker-compose.test.yml down
    echo "✅ Test environment stopped!"
    ;;
    
  "clean")
    echo "🧹 Cleaning test database environment..."
    docker-compose -f docker-compose.test.yml down -v
    docker-compose -f docker-compose.test.yml rm -f
    echo "✅ Test environment cleaned!"
    ;;
    
  "restart")
    echo "🔄 Restarting test database environment..."
    docker-compose -f docker-compose.test.yml down
    docker-compose -f docker-compose.test.yml up -d
    echo "✅ Test environment restarted!"
    ;;
    
  "logs")
    echo "📋 Showing test environment logs..."
    docker-compose -f docker-compose.test.yml logs -f
    ;;
    
  "test")
    echo "🧪 Running E2E tests with test database..."
    docker-compose -f docker-compose.test.yml exec test-backend npm run test:e2e:db
    ;;
    
  *)
    echo "Test Database Management"
    echo "Usage: $0 {start|stop|clean|restart|logs|test}"
    echo ""
    echo "Commands:"
    echo "  start   - Start test database environment"
    echo "  stop    - Stop test database environment"  
    echo "  clean   - Stop and remove test database volumes"
    echo "  restart - Restart test database environment"
    echo "  logs    - Show test environment logs"
    echo "  test    - Run E2E tests with test database"
    echo ""
    echo "Example: $0 start && $0 test"
    exit 1
    ;;
esac