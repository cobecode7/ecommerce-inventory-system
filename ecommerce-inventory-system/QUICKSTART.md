# 🚀 دليل البدء السريع

## الخطوة 1: تثبيت المتطلبات

تأكد من تثبيت:
- ✅ Node.js v14+ 
- ✅ MySQL 5.7+
- ✅ npm أو yarn

## الخطوة 2: إعداد قاعدة البيانات

### أ) إنشاء قاعدة البيانات يدوياً
```bash
mysql -u root -p
CREATE DATABASE inventory_management;
exit;
```

### ب) أو استخدام السكريبت التلقائي
```bash
npm run init-db
```

## الخطوة 3: تعديل الإعدادات

عدّل ملف `.env` بمعلومات قاعدة البيانات الخاصة بك:
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=كلمة_المرور_الخاصة_بك
DB_NAME=inventory_management
PORT=3000
```

## الخطوة 4: تشغيل النظام

```bash
# للتطوير (مع إعادة التشغيل التلقائية)
npm run dev

# أو للإنتاج
npm start
```

## الخطوة 5: اختبار النظام

### 1. فحص الصحة
```bash
curl http://localhost:3000/health
```

يجب أن تحصل على:
```json
{
  "status": "healthy",
  "database": "connected",
  "timestamp": "2024-..."
}
```

### 2. الحصول على مؤشرات الأداء
```bash
curl http://localhost:3000/api/analytics/kpis
```

### 3. فحص التنبيهات
```bash
curl http://localhost:3000/api/alerts/check
```

### 4. الحصول على المنتجات الحرجة
```bash
curl http://localhost:3000/api/analytics/critical-products
```

## أمثلة عملية

### إضافة مخزون لمنتج
```bash
curl -X POST http://localhost:3000/api/inventory/update \
  -H "Content-Type: application/json" \
  -d '{
    "productId": 1,
    "warehouseId": 1,
    "quantity": 50,
    "transactionType": "IN",
    "reference": {
      "type": "PURCHASE",
      "notes": "شحنة جديدة"
    }
  }'
```

### بيع منتج
```bash
curl -X POST http://localhost:3000/api/inventory/update \
  -H "Content-Type: application/json" \
  -d '{
    "productId": 1,
    "warehouseId": 1,
    "quantity": -5,
    "transactionType": "OUT",
    "reference": {
      "type": "SALE",
      "id": 123
    }
  }'
```

### الحصول على مخزون منتج
```bash
curl http://localhost:3000/api/inventory/1?warehouseId=1
```

### إنشاء تحويل بين مستودعات
```bash
curl -X POST http://localhost:3000/api/warehouse/transfer \
  -H "Content-Type: application/json" \
  -d '{
    "productId": 1,
    "fromWarehouseId": 1,
    "toWarehouseId": 2,
    "quantity": 10,
    "reason": "توزيع المخزون",
    "requestedBy": 1
  }'
```

## استكشاف الأخطاء

### المشكلة: لا يمكن الاتصال بقاعدة البيانات
**الحل:**
1. تأكد من تشغيل MySQL
2. تحقق من معلومات الاتصال في `.env`
3. تأكد من وجود قاعدة البيانات

### المشكلة: خطأ في المنفذ (Port already in use)
**الحل:**
1. غير المنفذ في `.env`
2. أو أوقف العملية المستخدمة للمنفذ 3000

### المشكلة: خطأ في الحزم
**الحل:**
```bash
rm -rf node_modules package-lock.json
npm install
```

## البيانات التجريبية

النظام يأتي مع بيانات تجريبية:
- ✅ 5 منتجات نموذجية
- ✅ 3 مستودعات
- ✅ مخزون أولي عشوائي

## الخطوات التالية

1. استكشف الـ API من خلال Postman أو curl
2. راجع الوثائق في `docs/GUIDE.md`
3. ابدأ بتخصيص النظام حسب احتياجاتك
4. أضف منتجاتك الخاصة

## المساعدة

- 📖 اقرأ `README.md` للتفاصيل الكاملة
- 📚 راجع `docs/GUIDE.md` للأمثلة المتقدمة
- 💬 افتح Issue للمشاكل التقنية

---

🎉 **مبروك! نظام إدارة المخزون جاهز للاستخدام**
