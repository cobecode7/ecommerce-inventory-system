#!/bin/bash

echo "🔧 إعداد قاعدة البيانات يدوياً..."

# محاولة الاتصال بـ MariaDB وإنشاء قاعدة البيانات
mariadb -e "CREATE DATABASE IF NOT EXISTS inventory_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;" 2>/dev/null

if [ $? -eq 0 ]; then
    echo "✅ تم إنشاء قاعدة البيانات بنجاح"
    mariadb inventory_management < database/schema.sql 2>/dev/null
    if [ $? -eq 0 ]; then
        echo "✅ تم تنفيذ السكيما بنجاح"
        mariadb inventory_management -e "SHOW TABLES;"
    fi
else
    echo "⚠️ يحتاج صلاحيات sudo - نستخدم npm run init-db بدلاً من ذلك"
fi
