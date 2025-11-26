#!/bin/bash

echo "═══════════════════════════════════════════════════════════"
echo "🔍 Database Connection Diagnostic Report"
echo "═══════════════════════════════════════════════════════════"
echo ""

# Check .env file
echo "1️⃣ Checking .env configuration..."
echo "-----------------------------------------------------------"
if [ -f .env ]; then
    echo "✅ .env file exists"
    echo ""
    echo "Current configuration:"
    grep "^DB_" .env
    echo ""
    
    # Extract values
    DB_USER=$(grep "^DB_USER=" .env | cut -d'=' -f2)
    DB_PASSWORD=$(grep "^DB_PASSWORD=" .env | cut -d'=' -f2)
    DB_NAME=$(grep "^DB_NAME=" .env | cut -d'=' -f2)
    
    echo "Parsed values:"
    echo "  DB_USER: '$DB_USER'"
    echo "  DB_PASSWORD: '$DB_PASSWORD'"
    echo "  DB_NAME: '$DB_NAME'"
else
    echo "❌ .env file not found!"
fi

echo ""
echo "2️⃣ Testing database connections..."
echo "-----------------------------------------------------------"

# Test 1: Current .env credentials
echo "Test A: Trying with current .env credentials ($DB_USER)..."
mariadb -u "$DB_USER" -p"$DB_PASSWORD" -e "SELECT 'Connected!' as Status;" 2>&1 | head -3
STATUS1=$?

# Test 2: Try socket connection (current user)
echo ""
echo "Test B: Trying socket connection as current user..."
mariadb -e "SELECT 'Connected!' as Status;" 2>&1 | head -3
STATUS2=$?

# Test 3: Check if inventory_user exists
echo ""
echo "Test C: Checking if 'inventory_user' exists..."
mariadb -u inventory_user -pinventory_password_123 -e "SELECT 'User exists!' as Status;" 2>&1 | head -3
STATUS3=$?

echo ""
echo "3️⃣ Backend status..."
echo "-----------------------------------------------------------"
HEALTH=$(curl -s http://localhost:3000/health 2>&1)
echo "Backend response: $HEALTH"

if echo "$HEALTH" | grep -q "unhealthy"; then
    echo "❌ Backend is NOT connected to database"
elif echo "$HEALTH" | grep -q "healthy"; then
    echo "✅ Backend IS connected to database"
else
    echo "⚠️  Backend not responding"
fi

echo ""
echo "4️⃣ MariaDB service status..."
echo "-----------------------------------------------------------"
systemctl is-active mariadb 2>/dev/null && echo "✅ MariaDB is running" || echo "❌ MariaDB not running"

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "📋 DIAGNOSIS SUMMARY"
echo "═══════════════════════════════════════════════════════════"
echo ""

if [ $STATUS1 -eq 0 ]; then
    echo "✅ Connection with .env credentials: SUCCESS"
elif [ $STATUS3 -eq 0 ]; then
    echo "⚠️  inventory_user exists but .env has wrong credentials"
    echo "   FIX: Update .env to use inventory_user"
else
    echo "❌ Database user not created yet"
    echo "   FIX: Run 'sudo mariadb < quick_setup.sql'"
fi

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "🔧 RECOMMENDED FIX"
echo "═══════════════════════════════════════════════════════════"
echo ""

if [ $STATUS3 -ne 0 ]; then
    echo "Step 1: Create database user (requires sudo)"
    echo "  sudo mariadb < quick_setup.sql"
    echo ""
fi

echo "Step 2: Update .env file"
echo "  cat > .env << 'EOF'"
echo "DB_HOST=localhost"
echo "DB_USER=inventory_user"
echo "DB_PASSWORD=inventory_password_123"
echo "DB_NAME=inventory_management"
echo "PORT=3000"
echo "JWT_SECRET=your-secret-key-change-in-production"
echo "ALLOWED_ORIGINS=http://localhost:5173,http://localhost:5174"
echo "NODE_ENV=development"
echo "EOF"
echo ""

echo "Step 3: Initialize database"
echo "  npm run init-db"
echo ""

echo "Step 4: Restart backend"
echo "  pkill -f 'node index.js'"
echo "  npm start &"
echo ""

echo "Step 5: Verify"
echo "  curl http://localhost:3000/health"
echo ""
