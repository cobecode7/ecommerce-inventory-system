/**
 * ====================================================
 * Database Initialization Script
 * ====================================================
 */

const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function initializeDatabase() {
    let connection;
    
    try {
        console.log('🔄 جاري الاتصال بقاعدة البيانات...');
        
        // الاتصال بدون تحديد قاعدة بيانات
        connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || ''
        });
        
        console.log('✅ تم الاتصال بنجاح');
        
        // إنشاء قاعدة البيانات إذا لم تكن موجودة
        const dbName = process.env.DB_NAME || 'inventory_management';
        console.log(`🔄 جاري إنشاء قاعدة البيانات: ${dbName}`);
        
        await connection.query(`CREATE DATABASE IF NOT EXISTS ${dbName}`);
        console.log(`✅ تم إنشاء قاعدة البيانات: ${dbName}`);
        
        // الاتصال بقاعدة البيانات المحددة
        await connection.query(`USE ${dbName}`);
        
        // قراءة وتنفيذ السكيما
        const schemaPath = path.join(__dirname, '../database/schema.sql');
        console.log('🔄 جاري تنفيذ السكيما...');
        
        const schema = fs.readFileSync(schemaPath, 'utf8');
        
        // تقسيم الاستعلامات وتنفيذها
        const queries = schema
            .split(';')
            .map(q => q.trim())
            .filter(q => q.length > 0);
        
        for (const query of queries) {
            await connection.query(query);
        }
        
        console.log('✅ تم تنفيذ السكيما بنجاح');
        
        // إضافة بيانات تجريبية
        console.log('🔄 جاري إضافة بيانات تجريبية...');
        await addSampleData(connection);
        console.log('✅ تم إضافة البيانات التجريبية');
        
        console.log('\n🎉 تم تهيئة قاعدة البيانات بنجاح!');
        
    } catch (error) {
        console.error('❌ خطأ في تهيئة قاعدة البيانات:', error.message);
        throw error;
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

async function addSampleData(connection) {
    // إضافة منتجات تجريبية
    await connection.query(`
        INSERT INTO products (name, sku, description, cost_price, selling_price, min_stock_level, reorder_point)
        VALUES 
        ('هاتف سامسونج S23', 'SAM-S23-001', 'هاتف ذكي من سامسونج', 2500.00, 3200.00, 5, 10),
        ('لابتوب ديل XPS 15', 'DELL-XPS15-001', 'لابتوب احترافي من ديل', 4500.00, 5800.00, 3, 8),
        ('سماعات سوني WH-1000XM5', 'SONY-WH1000-001', 'سماعات لاسلكية بخاصية إلغاء الضوضاء', 950.00, 1299.00, 10, 20),
        ('ماوس لوجيتك MX Master 3', 'LOG-MX3-001', 'ماوس لاسلكي احترافي', 280.00, 399.00, 15, 30),
        ('كيبورد ميكانيكي Keychron K2', 'KEY-K2-001', 'كيبورد ميكانيكي للماك والويندوز', 320.00, 449.00, 12, 25)
    `);
    
    // إضافة المخزون الأولي
    const [products] = await connection.query('SELECT id FROM products');
    const [warehouses] = await connection.query('SELECT id FROM warehouses');
    
    for (const product of products) {
        for (const warehouse of warehouses) {
            const randomQty = Math.floor(Math.random() * 50) + 10;
            await connection.query(`
                INSERT INTO inventory (product_id, warehouse_id, current_quantity)
                VALUES (?, ?, ?)
            `, [product.id, warehouse.id, randomQty]);
        }
    }
}

// تنفيذ السكريبت
if (require.main === module) {
    initializeDatabase()
        .then(() => process.exit(0))
        .catch(() => process.exit(1));
}

module.exports = { initializeDatabase };
