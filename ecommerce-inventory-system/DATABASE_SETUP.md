# 🗄️ إعداد قاعدة البيانات - MariaDB

## المشكلة الحالية
MariaDB يستخدم unix_socket authentication للمستخدم root، مما يتطلب sudo

## الحل: 3 خيارات

---

## ✅ الخيار 1: إنشاء مستخدم جديد (موصى به)

```bash
# الدخول إلى MariaDB كـ root
sudo mariadb

# إنشاء مستخدم جديد للمشروع
CREATE USER 'inventory_user'@'localhost' IDENTIFIED BY 'inventory_password_123';

# إنشاء قاعدة البيانات
CREATE DATABASE inventory_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# منح الصلاحيات
GRANT ALL PRIVILEGES ON inventory_management.* TO 'inventory_user'@'localhost';
FLUSH PRIVILEGES;

# الخروج
EXIT;
```

ثم قم بتحديث ملف `.env`:
```env
DB_USER=inventory_user
DB_PASSWORD=inventory_password_123
DB_NAME=inventory_management
```

---

## ✅ الخيار 2: تفعيل كلمة مرور لـ root

```bash
# الدخول إلى MariaDB
sudo mariadb

# تغيير طريقة المصادقة
ALTER USER 'root'@'localhost' IDENTIFIED BY 'root';
FLUSH PRIVILEGES;
EXIT;
```

ثم تحديث `.env`:
```env
DB_USER=root
DB_PASSWORD=root
```

---

## ✅ الخيار 3: استخدام sudo (سريع للتجربة)

```bash
# إنشاء قاعدة البيانات مباشرة
sudo mariadb -e "CREATE DATABASE IF NOT EXISTS inventory_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# تنفيذ السكيما
sudo mariadb inventory_management < database/schema.sql

# التحقق
sudo mariadb -e "USE inventory_management; SHOW TABLES;"
```

---

## 🚀 خطوات التهيئة الكاملة (الخيار 1 - موصى به)

### 1. إعداد قاعدة البيانات والمستخدم

```bash
# تشغيل هذا الأمر
sudo mariadb << 'EOF'
-- إنشاء المستخدم
CREATE USER IF NOT EXISTS 'inventory_user'@'localhost' IDENTIFIED BY 'inventory_password_123';

-- إنشاء قاعدة البيانات
CREATE DATABASE IF NOT EXISTS inventory_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- منح الصلاحيات
GRANT ALL PRIVILEGES ON inventory_management.* TO 'inventory_user'@'localhost';
FLUSH PRIVILEGES;

-- عرض القواعد
SHOW DATABASES;
EOF
```

### 2. تحديث ملف .env

```bash
cd /home/saleh/projects/1/ecommerce-inventory-system

cat > .env << 'EOF'
# Database Configuration
DB_HOST=localhost
DB_USER=inventory_user
DB_PASSWORD=inventory_password_123
DB_NAME=inventory_management

# Server Configuration
PORT=3000

# Security
JWT_SECRET=your-secret-key-change-in-production
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:5174

# Environment
NODE_ENV=development
EOF
```

### 3. تنفيذ السكيما

```bash
# تنفيذ ملف السكيما
mariadb -u inventory_user -pinventory_password_123 inventory_management < database/schema.sql

# أو استخدام النص المباشر
npm run init-db
```

### 4. التحقق من التهيئة

```bash
# الدخول إلى قاعدة البيانات
mariadb -u inventory_user -pinventory_password_123 inventory_management

# في MariaDB Shell
SHOW TABLES;
SELECT * FROM warehouses;
EXIT;
```

---

## 🧪 اختبار الاتصال

### اختبار سريع بـ Node.js

```bash
cd /home/saleh/projects/1/ecommerce-inventory-system

# اختبار الاتصال
node -e "
const mysql = require('mysql2/promise');
require('dotenv').config();

(async () => {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });
    console.log('✅ الاتصال بقاعدة البيانات نجح!');
    const [rows] = await connection.query('SHOW TABLES');
    console.log('📋 الجداول:', rows);
    await connection.end();
  } catch (err) {
    console.error('❌ فشل الاتصال:', err.message);
  }
})();
"
```

---

## 📊 التحقق من البيانات

```bash
# عرض المستودعات
mariadb -u inventory_user -pinventory_password_123 inventory_management \
  -e "SELECT * FROM warehouses;"

# عرض عدد الجداول
mariadb -u inventory_user -pinventory_password_123 inventory_management \
  -e "SELECT COUNT(*) as table_count FROM information_schema.tables WHERE table_schema='inventory_management';"
```

---

## 🔧 استكشاف الأخطاء

### خطأ: Access denied
```bash
# تحقق من المستخدم
sudo mariadb -e "SELECT user, host, plugin FROM mysql.user WHERE user='inventory_user';"

# أعد إنشاء المستخدم
sudo mariadb -e "DROP USER IF EXISTS 'inventory_user'@'localhost';"
# ثم أعد الخطوة 1
```

### خطأ: Database doesn't exist
```bash
# إنشاء القاعدة
sudo mariadb -e "CREATE DATABASE inventory_management;"
```

### خطأ: Can't connect to MySQL server
```bash
# تحقق من الخدمة
systemctl status mariadb

# إعادة تشغيل
sudo systemctl restart mariadb
```

---

## 📝 ملاحظات أمنية

1. **لا تستخدم كلمات مرور بسيطة في الإنتاج**
2. **غيّر JWT_SECRET في .env**
3. **استخدم HTTPS في الإنتاج**
4. **لا تشارك ملف .env**

---

## ✅ الأمر السريع (كل شيء في خطوة واحدة)

```bash
cd /home/saleh/projects/1/ecommerce-inventory-system

# إنشاء كل شيء
sudo mariadb << 'SQLEOF'
CREATE USER IF NOT EXISTS 'inventory_user'@'localhost' IDENTIFIED BY 'inventory_password_123';
CREATE DATABASE IF NOT EXISTS inventory_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
GRANT ALL PRIVILEGES ON inventory_management.* TO 'inventory_user'@'localhost';
FLUSH PRIVILEGES;
SQLEOF

# تحديث .env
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

# تنفيذ السكيما
npm run init-db

# تشغيل السيرفر
npm start
```

---

**جاهز للاستخدام!** ✅
