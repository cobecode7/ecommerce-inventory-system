#!/bin/bash

echo "═══════════════════════════════════════════════════════════"
echo "🚀 Final Setup - Database Connection"
echo "═══════════════════════════════════════════════════════════"
echo ""
echo "This will:"
echo "  1. Create database user 'inventory_user'"
echo "  2. Create database 'inventory_management'"
echo "  3. Create all tables with sample data"
echo "  4. Restart backend with new credentials"
echo ""
echo "Press ENTER to continue (will ask for sudo password)..."
read

echo ""
echo "Step 1: Creating database user and database..."
sudo mariadb << 'SQLEOF'
-- Create user
CREATE USER IF NOT EXISTS 'inventory_user'@'localhost' IDENTIFIED BY 'inventory_password_123';

-- Create database
CREATE DATABASE IF NOT EXISTS inventory_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Grant privileges
GRANT ALL PRIVILEGES ON inventory_management.* TO 'inventory_user'@'localhost';
FLUSH PRIVILEGES;

-- Show success
SELECT '✅ Database user created successfully!' as Status;
SELECT '✅ Database created successfully!' as Status;
SQLEOF

if [ $? -eq 0 ]; then
    echo "✅ Database setup successful!"
else
    echo "❌ Database setup failed!"
    exit 1
fi

echo ""
echo "Step 2: Creating tables and sample data..."
npm run init-db

if [ $? -eq 0 ]; then
    echo "✅ Tables created successfully!"
else
    echo "❌ Table creation failed!"
    exit 1
fi

echo ""
echo "Step 3: Restarting backend..."
pkill -f 'node index.js'
sleep 2
npm start > backend.log 2>&1 &
echo $! > backend.pid
echo "✅ Backend restarted (PID: $(cat backend.pid))"

echo ""
echo "Step 4: Waiting for backend to start..."
sleep 3

echo ""
echo "Step 5: Testing connection..."
HEALTH=$(curl -s http://localhost:3000/health)
echo "Backend response: $HEALTH"

if echo "$HEALTH" | grep -q "healthy"; then
    echo ""
    echo "═══════════════════════════════════════════════════════════"
    echo "✅ SUCCESS! System is fully connected and working!"
    echo "═══════════════════════════════════════════════════════════"
    echo ""
    echo "🌐 URLs:"
    echo "  Backend:  http://localhost:3000"
    echo "  Frontend: http://localhost:5174"
    echo "  Health:   http://localhost:3000/health"
    echo ""
    echo "🧪 Test commands:"
    echo "  curl http://localhost:3000/api/analytics/kpis"
    echo "  curl http://localhost:3000/api/alerts/check"
    echo ""
else
    echo ""
    echo "⚠️  Backend started but connection needs verification"
    echo "Check: tail -f backend.log"
fi

echo ""
echo "═══════════════════════════════════════════════════════════"
