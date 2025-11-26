const mysql = require('mysql2/promise');

async function test() {
  console.log('🔍 اختبار طرق الاتصال المختلفة...\n');
  
  // Try 1: Socket authentication (MariaDB default)
  try {
    console.log('1️⃣ محاولة الاتصال عبر Unix Socket...');
    const conn = await mysql.createConnection({
      socketPath: '/var/run/mysqld/mysqld.sock',
      user: 'root'
    });
    console.log('✅ نجح الاتصال عبر Unix Socket!');
    
    // Create database and user
    await conn.query("CREATE DATABASE IF NOT EXISTS inventory_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;");
    console.log('✅ تم إنشاء قاعدة البيانات');
    
    await conn.query("CREATE USER IF NOT EXISTS 'inventory_user'@'localhost' IDENTIFIED BY 'inventory_password_123';");
    await conn.query("GRANT ALL PRIVILEGES ON inventory_management.* TO 'inventory_user'@'localhost';");
    await conn.query("FLUSH PRIVILEGES;");
    console.log('✅ تم إنشاء المستخدم ومنح الصلاحيات');
    
    await conn.end();
    
    // Test new user
    console.log('\n2️⃣ اختبار الاتصال بالمستخدم الجديد...');
    const conn2 = await mysql.createConnection({
      host: 'localhost',
      user: 'inventory_user',
      password: 'inventory_password_123',
      database: 'inventory_management'
    });
    console.log('✅ نجح الاتصال بالمستخدم الجديد!');
    await conn2.end();
    
    // Update .env
    const fs = require('fs');
    const envContent = `DB_HOST=localhost
DB_USER=inventory_user
DB_PASSWORD=inventory_password_123
DB_NAME=inventory_management
PORT=3000
JWT_SECRET=your-secret-key-change-in-production
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:5174
NODE_ENV=development
`;
    fs.writeFileSync('.env', envContent);
    console.log('✅ تم تحديث ملف .env\n');
    
    return true;
  } catch (err) {
    console.log('❌ فشل:', err.message);
    return false;
  }
}

test().then(success => process.exit(success ? 0 : 1));
