-- إنشاء المستخدم
CREATE USER IF NOT EXISTS 'inventory_user'@'localhost' IDENTIFIED BY 'inventory_password_123';

-- إنشاء قاعدة البيانات
CREATE DATABASE IF NOT EXISTS inventory_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- منح الصلاحيات
GRANT ALL PRIVILEGES ON inventory_management.* TO 'inventory_user'@'localhost';
FLUSH PRIVILEGES;

-- التحقق
SHOW DATABASES LIKE 'inventory%';
SELECT CONCAT('✅ تم إنشاء المستخدم: ', user, '@', host) as Status FROM mysql.user WHERE user='inventory_user';
