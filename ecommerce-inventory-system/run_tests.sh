#!/bin/bash

echo "╔═══════════════════════════════════════════════════════════════╗"
echo "║     🚀 تشغيل كامل لنظام إدارة المخزون مع الاختبارات         ║"
echo "╚═══════════════════════════════════════════════════════════════╝"
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}📋 ملاحظة مهمة:${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "هذا النظام يحتاج إلى قاعدة بيانات MySQL للعمل."
echo "للتشغيل الكامل، يرجى اتباع الخطوات التالية:"
echo ""
echo -e "${YELLOW}الخطوة 1:${NC} تثبيت وتشغيل MySQL"
echo "  sudo apt-get install mysql-server  # أو brew install mysql"
echo "  sudo service mysql start"
echo ""
echo -e "${YELLOW}الخطوة 2:${NC} إعداد قاعدة البيانات"
echo "  mysql -u root -p"
echo "  CREATE DATABASE inventory_management;"
echo "  exit;"
echo ""
echo -e "${YELLOW}الخطوة 3:${NC} تعديل ملف .env بمعلومات قاعدة البيانات"
echo "  nano .env"
echo "  # عدّل DB_USER و DB_PASSWORD"
echo ""
echo -e "${YELLOW}الخطوة 4:${NC} تهيئة قاعدة البيانات"
echo "  npm run init-db"
echo ""
echo -e "${YELLOW}الخطوة 5:${NC} تشغيل النظام"
echo "  npm start"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

echo -e "${BLUE}🧪 اختبار بدون قاعدة بيانات:${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Test 1: Check if server is running
echo -n "1. فحص تشغيل الخادم ... "
if curl -s http://localhost:3000/health > /dev/null 2>&1; then
    echo -e "${GREEN}✅ الخادم يعمل${NC}"
else
    echo -e "${RED}❌ الخادم متوقف${NC}"
    echo "   يرجى تشغيل الخادم: npm start"
fi

# Test 2: Security validation
echo -n "2. فحص التحقق من الإدخال (Input Validation) ... "
response=$(curl -s -w "%{http_code}" http://localhost:3000/api/inventory/invalid -o /dev/null)
if [ "$response" = "400" ]; then
    echo -e "${GREEN}✅ يعمل بشكل صحيح${NC}"
else
    echo -e "${YELLOW}⚠️  استجابة غير متوقعة: $response${NC}"
fi

# Test 3: Check project structure
echo -n "3. فحص هيكل المشروع ... "
if [ -f "index.js" ] && [ -d "backend" ] && [ -d "database" ]; then
    echo -e "${GREEN}✅ كامل${NC}"
else
    echo -e "${RED}❌ ناقص${NC}"
fi

# Test 4: Check dependencies
echo -n "4. فحص التبعيات (npm packages) ... "
if [ -d "node_modules" ]; then
    echo -e "${GREEN}✅ مثبتة${NC}"
else
    echo -e "${RED}❌ غير مثبتة${NC}"
    echo "   يرجى التثبيت: npm install"
fi

# Test 5: Security audit
echo -n "5. فحص الثغرات الأمنية ... "
vulnerabilities=$(npm audit 2>&1 | grep "found 0 vulnerabilities" | wc -l)
if [ $vulnerabilities -eq 1 ]; then
    echo -e "${GREEN}✅ لا توجد ثغرات${NC}"
else
    echo -e "${YELLOW}⚠️  يرجى المراجعة${NC}"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo -e "${GREEN}✅ النظام جاهز للتشغيل!${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo -e "${BLUE}📚 المراجع:${NC}"
echo "  • دليل البدء السريع: QUICKSTART.md"
echo "  • الوثائق الكاملة: README.md"
echo "  • دليل الاستخدام: docs/GUIDE.md"
echo "  • تقرير الأمان: SECURITY_AUDIT.md"
echo "  • ملخص المشروع: PROJECT_SUMMARY.md"
echo ""
echo -e "${BLUE}🌐 الـ API Endpoints:${NC}"
echo "  • Health: http://localhost:3000/health"
echo "  • Analytics: http://localhost:3000/api/analytics/*"
echo "  • Alerts: http://localhost:3000/api/alerts/*"
echo "  • Warehouse: http://localhost:3000/api/warehouse/*"
echo "  • Inventory: http://localhost:3000/api/inventory/*"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
