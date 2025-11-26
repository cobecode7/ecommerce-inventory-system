# 🔌 دليل الاتصال بقاعدة البيانات MariaDB

## 📋 الخطوات المطلوبة

### 1️⃣ تشغيل الأمر التالي لإعداد قاعدة البيانات

```bash
sudo mariadb < quick_setup.sql
```

سيطلب منك كلمة مرور sudo، ثم سيقوم بـ:
- ✅ إنشاء مستخدم: `inventory_user`
- ✅ إنشاء قاعدة بيانات: `inventory_management`
- ✅ منح الصلاحيات الكاملة

---

### 2️⃣ تحديث ملف .env (تم بالفعل)

الملف `.env` محدث بالإعدادات التالية:
```env
DB_HOST=localhost
DB_USER=inventory_user
DB_PASSWORD=inventory_password_123
DB_NAME=inventory_management
```

---

### 3️⃣ تنفيذ السكيما وإنشاء الجداول

```bash
npm run init-db
```

هذا سيقوم بـ:
- ✅ الاتصال بقاعدة البيانات
- ✅ إنشاء 6 جداول
- ✅ إضافة بيانات تجريبية (3 مستودعات)

---

### 4️⃣ التحقق من التهيئة

```bash
# عرض الجداول
mariadb -u inventory_user -pinventory_password_123 inventory_management -e "SHOW TABLES;"

# عرض المستودعات
mariadb -u inventory_user -pinventory_password_123 inventory_management -e "SELECT * FROM warehouses;"
```

---

## ⚡ الطريقة السريعة (كل شيء معاً)

```bash
cd /home/saleh/projects/1/ecommerce-inventory-system

# الخطوة 1: إعداد قاعدة البيانات
sudo mariadb < quick_setup.sql

# الخطوة 2: تنفيذ السكيما
npm run init-db

# الخطوة 3: التحقق
mariadb -u inventory_user -pinventory_password_123 inventory_management -e "SHOW TABLES;"

# الخطوة 4: تشغيل النظام
npm start
```

---

## 🧪 اختبار الاتصال

### اختبار بسيط
```bash
mariadb -u inventory_user -pinventory_password_123 -e "SELECT 'الاتصال ناجح!' as Status;"
```

### اختبار من Node.js
```bash
node -e "
const mysql = require('mysql2/promise');
require('dotenv').config();

(async () => {
  try {
    const conn = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });
    console.log('✅ الاتصال ناجح!');
    const [tables] = await conn.query('SHOW TABLES');
    console.log('📋 عدد الجداول:', tables.length);
    await conn.end();
  } catch (err) {
    console.error('❌ فشل:', err.message);
  }
})();
"
```

---

## 📊 هيكل قاعدة البيانات

بعد التهيئة، سيكون لديك:

```
inventory_management
├── products              (المنتجات)
├── warehouses           (المستودعات) ← 3 مستودعات تجريبية
├── inventory            (المخزون الحالي)
├── inventory_transactions (حركات المخزون)
├── alerts               (التنبيهات)
└── stock_transfers      (تحويلات المخزون)
```

---

## 🔍 استعلامات مفيدة

### عرض معلومات قاعدة البيانات
```sql
SELECT 
  TABLE_NAME,
  TABLE_ROWS,
  DATA_LENGTH,
  INDEX_LENGTH
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = 'inventory_management';
```

### عرض المستودعات
```sql
SELECT * FROM warehouses;
```

### إضافة منتج تجريبي
```sql
INSERT INTO products (name, sku, cost_price, selling_price, min_stock_level, reorder_point)
VALUES ('منتج تجريبي', 'SKU001', 50.00, 100.00, 10, 20);
```

---

## ❌ حل المشاكل

### المشكلة: Access denied
**الحل:**
```bash
# إعادة إنشاء المستخدم
sudo mariadb -e "DROP USER IF EXISTS 'inventory_user'@'localhost';"
sudo mariadb < quick_setup.sql
```

### المشكلة: Database doesn't exist
**الحل:**
```bash
sudo mariadb -e "CREATE DATABASE inventory_management;"
```

### المشكلة: Table doesn't exist
**الحل:**
```bash
npm run init-db
```

---

## 🎯 الخطوة التالية

بعد إعداد قاعدة البيانات بنجاح:

1. **تشغيل Backend:**
   ```bash
   npm start
   ```
   سيعمل على: http://localhost:3000

2. **اختبار API:**
   ```bash
   curl http://localhost:3000/health
   ```

3. **تشغيل Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   سيعمل على: http://localhost:5173

---

## 📝 ملاحظات

- اسم المستخدم: `inventory_user`
- كلمة المرور: `inventory_password_123`
- اسم القاعدة: `inventory_management`
- المنفذ: 3306 (افتراضي لـ MariaDB)

⚠️ **تحذير:** غيّر كلمة المرور في بيئة الإنتاج!

---

**جاهز للبدء! 🚀**
