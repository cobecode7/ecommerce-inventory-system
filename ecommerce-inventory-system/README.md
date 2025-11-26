# نظام إدارة المخزون للمتاجر الإلكترونية

## 📦 نظرة عامة

نظام إدارة مخزون متكامل وذكي للمتاجر الإلكترونية يوفر:
- ✅ تتبع دقيق للمخزون في الوقت الفعلي
- 🚨 تنبيهات ذكية تمنع نفاد المنتجات
- 📊 تحليلات متقدمة لتحسين التدفق النقدي
- 🏭 إدارة متكاملة للمستودعات المتعددة

## 🏗️ البنية التقنية

```
ecommerce-inventory-system/
├── backend/
│   ├── InventoryManager.js      # إدارة المخزون الأساسية
│   ├── InventoryAlerts.js       # نظام التنبيهات
│   ├── InventoryAnalytics.js    # التحليلات والتقارير
│   └── WarehouseManager.js      # إدارة المستودعات
├── database/
│   └── schema.sql               # هيكل قاعدة البيانات
├── frontend/                    # واجهة المستخدم (قريباً)
├── docs/                        # الوثائق
├── index.js                     # نقطة البداية
├── package.json
└── .env.example
```

## 🚀 التثبيت والإعداد

### المتطلبات الأساسية
- Node.js (v14 أو أحدث)
- MySQL (v5.7 أو أحدث)
- npm أو yarn

### خطوات التثبيت

1. **استنساخ المشروع**
```bash
cd ecommerce-inventory-system
```

2. **تثبيت الحزم**
```bash
npm install
```

3. **إعداد قاعدة البيانات**
```bash
# إنشاء قاعدة البيانات
mysql -u root -p -e "CREATE DATABASE inventory_management;"

# تنفيذ السكيما
mysql -u root -p inventory_management < database/schema.sql
```

4. **إعداد البيئة**
```bash
cp .env.example .env
# قم بتعديل ملف .env بمعلومات قاعدة البيانات الخاصة بك
```

5. **تشغيل النظام**
```bash
# للتطوير
npm run dev

# للإنتاج
npm start
```

## 📡 API Endpoints

### إدارة المخزون

#### الحصول على المخزون
```http
GET /api/inventory/:productId?warehouseId=1
```

#### تحديث المخزون
```http
POST /api/inventory/update
Content-Type: application/json

{
  "productId": 1,
  "warehouseId": 1,
  "quantity": 10,
  "transactionType": "IN",
  "reference": {
    "type": "PURCHASE",
    "id": 123,
    "notes": "استلام شحنة جديدة"
  }
}
```

#### حجز كمية
```http
POST /api/inventory/reserve
Content-Type: application/json

{
  "productId": 1,
  "warehouseId": 1,
  "quantity": 5
}
```

### التنبيهات

#### فحص التنبيهات
```http
GET /api/alerts/check
```

#### الحصول على التنبيهات النشطة
```http
GET /api/alerts?priority=HIGH
```

#### تحديث حالة تنبيه
```http
PUT /api/alerts/:alertId
Content-Type: application/json

{
  "status": "RESOLVED"
}
```

### التحليلات

#### التقرير اليومي
```http
GET /api/analytics/daily-report
```

#### مؤشرات الأداء
```http
GET /api/analytics/kpis
```

#### المنتجات الحرجة
```http
GET /api/analytics/critical-products?limit=10
```

#### تحليل ABC
```http
GET /api/analytics/abc-analysis
```

#### أداء منتج محدد
```http
GET /api/analytics/product/:productId?days=30
```

### إدارة المستودعات

#### اقتراحات التحويل
```http
GET /api/warehouse/transfer-suggestions
```

#### إنشاء تحويل
```http
POST /api/warehouse/transfer
Content-Type: application/json

{
  "productId": 1,
  "fromWarehouseId": 1,
  "toWarehouseId": 2,
  "quantity": 20,
  "reason": "موازنة المخزون",
  "requestedBy": 1
}
```

#### إكمال تحويل
```http
PUT /api/warehouse/transfer/:transferId/complete
```

#### إحصائيات مستودع
```http
GET /api/warehouse/:warehouseId/statistics
```

#### تحسين التوزيع
```http
GET /api/warehouse/optimize/:productId
```

## 🔒 الميزات الأمنية

- ✅ منع المخزون السالب
- ✅ التحكم في التزامن (Concurrency Control)
- ✅ معاملات قاعدة البيانات (Database Transactions)
- ✅ التحقق من صحة البيانات
- ✅ حجز الكميات للطلبات

## 📊 نظام التنبيهات

يوفر النظام 4 أنواع من التنبيهات:

1. **LOW_STOCK**: عندما يصل المخزون لنقطة إعادة الطلب
2. **OUT_OF_STOCK**: عندما ينفد المنتج تماماً
3. **EXCESS_STOCK**: عندما يزيد المخزون عن الحد الموصى به
4. **SLOW_MOVING**: عندما لا تتحرك المنتجات لفترة طويلة

### مستويات الأولوية
- **CRITICAL**: تحتاج تدخل فوري
- **HIGH**: مهمة وتحتاج انتباه
- **MEDIUM**: متوسطة الأهمية
- **LOW**: للعلم فقط

## 📈 مؤشرات الأداء الرئيسية (KPIs)

- **إجمالي قيمة المخزون**: القيمة الإجمالية للمخزون الحالي
- **معدل دوران المخزون**: عدد مرات بيع وتجديد المخزون
- **نسبة النفاد**: نسبة المنتجات المنفدة من المخزون
- **أيام تغطية المخزون**: عدد الأيام التي يغطيها المخزون الحالي

## 🎯 حالات الاستخدام

### 1. إضافة منتج جديد للمخزون
```javascript
// إضافة 100 قطعة للمستودع الرئيسي
POST /api/inventory/update
{
  "productId": 5,
  "warehouseId": 1,
  "quantity": 100,
  "transactionType": "IN",
  "reference": {
    "type": "PURCHASE",
    "notes": "شحنة جديدة"
  }
}
```

### 2. بيع منتج
```javascript
// بيع 3 قطع
POST /api/inventory/update
{
  "productId": 5,
  "warehouseId": 1,
  "quantity": -3,
  "transactionType": "OUT",
  "reference": {
    "type": "SALE",
    "id": 456
  }
}
```

### 3. تحويل بين مستودعات
```javascript
// تحويل 20 قطعة من الرياض إلى جدة
POST /api/warehouse/transfer
{
  "productId": 5,
  "fromWarehouseId": 1,
  "toWarehouseId": 3,
  "quantity": 20,
  "reason": "طلب مرتفع في المنطقة الغربية"
}
```

## 🧪 الاختبار

```bash
# تشغيل الاختبارات
npm test

# تشغيل الاختبارات مع التغطية
npm test -- --coverage
```

## 🔧 التطوير

### إضافة ميزة جديدة
1. أنشئ ملف جديد في مجلد `backend/`
2. قم بتصدير الكلاس أو الدالة
3. استيرده في `index.js`
4. أضف المسارات المناسبة

### قاعدة البيانات
- استخدم دائماً معاملات (Transactions) للعمليات الحرجة
- استخدم `FOR UPDATE` لقفل الصفوف عند التحديث
- تأكد من وجود Indexes على الأعمدة المستخدمة في الاستعلامات

## 📝 الترخيص

MIT License

## 🤝 المساهمة

نرحب بالمساهمات! يرجى:
1. Fork المشروع
2. إنشاء فرع للميزة (`git checkout -b feature/AmazingFeature`)
3. Commit التغييرات (`git commit -m 'Add AmazingFeature'`)
4. Push للفرع (`git push origin feature/AmazingFeature`)
5. فتح Pull Request

## 📞 الدعم

للمساعدة والدعم، يرجى فتح Issue في المشروع.

---

**ملاحظة**: هذا نظام قيد التطوير النشط. الميزات والواجهات قد تتغير.
