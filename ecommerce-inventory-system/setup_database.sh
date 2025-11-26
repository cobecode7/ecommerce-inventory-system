#!/bin/bash

echo "🚀 إعداد قاعدة البيانات لنظام إدارة المخزون"
echo "=============================================="
echo ""

# إنشاء المستخدم وقاعدة البيانات
echo "📝 إنشاء مستخدم قاعدة البيانات..."
sudo mariadb << 'SQLEOF'
CREATE USER IF NOT EXISTS 'inventory_user'@'localhost' IDENTIFIED BY 'inventory_password_123';
CREATE DATABASE IF NOT EXISTS inventory_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
GRANT ALL PRIVILEGES ON inventory_management.* TO 'inventory_user'@'localhost';
FLUSH PRIVILEGES;
SELECT 'تم إنشاء المستخدم وقاعدة البيانات بنجاح!' as Status;
SQLEOF

echo ""
echo "⚙️  تحديث ملف .env..."
cat > .env << 'ENVEOF'
DB_HOST=localhost
DB_USER=inventory_user
DB_PASSWORD=inventory_password_123
DB_NAME=inventory_management
PORT=3000
JWT_SECRET=your-secret-key-change-in-production
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:5174
NODE_ENV=development
ENVEOF

echo "✅ تم تحديث ملف .env"
echo ""

# تنفيذ السكيما
echo "📊 تنفيذ السكيما..."
npm run init-db

echo ""
echo "🔍 التحقق من الجداول..."
mariadb -u inventory_user -pinventory_password_123 inventory_management -e "SHOW TABLES;"

echo ""
echo "✅ اكتمل الإعداد بنجاح!"
echo ""
echo "للتشغيل:"
echo "  npm start"
echo ""
