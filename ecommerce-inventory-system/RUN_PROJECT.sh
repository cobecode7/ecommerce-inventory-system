#!/bin/bash
echo "========================================="
echo "🚀 تشغيل نظام إدارة المخزون"
echo "========================================="
echo ""
echo "⚠️  ملاحظة: يجب إعداد قاعدة البيانات أولاً باستخدام:"
echo "   sudo mariadb < quick_setup.sql"
echo "   npm run init-db"
echo ""
echo "هل تريد المتابعة؟ (y/n)"
read -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "تم الإلغاء"
    exit 0
fi

# Kill existing backend
if [ -f backend.pid ]; then
    OLD_PID=$(cat backend.pid)
    if ps -p $OLD_PID > /dev/null 2>&1; then
        echo "⏹️  إيقاف Backend السابق..."
        kill $OLD_PID 2>/dev/null
        sleep 2
    fi
fi

# Start backend
echo "▶️  تشغيل Backend..."
nohup npm start > backend.log 2>&1 &
echo $! > backend.pid
echo "✅ Backend يعمل (PID: $(cat backend.pid))"
echo "📊 المنفذ: http://localhost:3000"

# Wait and test
sleep 3
curl -s http://localhost:3000/health | head -3

echo ""
echo "✅ النظام يعمل!"
echo ""
echo "📝 الأوامر المفيدة:"
echo "  tail -f backend.log        # مراقبة السجل"
echo "  kill \$(cat backend.pid)     # إيقاف Backend"
echo ""
