/**
 * ====================================================
 * E-Commerce Inventory Management System - Main Entry
 * ====================================================
 */

const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();

const InventoryManager = require('./backend/InventoryManager');
const InventoryAlerts = require('./backend/InventoryAlerts');
const InventoryAnalytics = require('./backend/InventoryAnalytics');
const WarehouseManager = require('./backend/WarehouseManager');
const SecurityValidator = require('./backend/SecurityValidator');

const app = express();
const PORT = process.env.PORT || 3000;

// Security Middleware
const allowedOrigins = process.env.ALLOWED_ORIGINS 
    ? process.env.ALLOWED_ORIGINS.split(',').map(origin => origin.trim())
    : '*';

app.use(cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));

// Body parsing with size limits
app.use(bodyParser.json({ limit: '10kb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10kb' }));

// Security headers
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    next();
});

// Request logging
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    next();
});

// Database connection pool
const dbPool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'inventory_management',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Initialize managers
const inventoryManager = new InventoryManager(dbPool);
const alertSystem = new InventoryAlerts(dbPool);
const analytics = new InventoryAnalytics(dbPool);
const warehouseManager = new WarehouseManager(dbPool);

// ====================================================
// API Routes - Inventory Management
// ====================================================

/**
 * الحصول على المخزون الحالي لمنتج
 */
app.get('/api/inventory/:productId',
    SecurityValidator.validateParams('productId'),
    SecurityValidator.validateQuery(SecurityValidator.schemas.queryParams),
    async (req, res) => {
        try {
            const { productId } = req.params;
            const { warehouseId } = req.validatedQuery;
            
            const inventory = await inventoryManager.getCurrentStock(
                productId, 
                warehouseId || null
            );
            
            res.json({
                success: true,
                data: inventory
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                error: error.message
            });
        }
    }
);

/**
 * تحديث المخزون
 */
app.post('/api/inventory/update', 
    SecurityValidator.validate(SecurityValidator.schemas.inventoryUpdate),
    async (req, res) => {
        try {
            const { productId, warehouseId, quantity, transactionType, reference } = req.validatedData;
            
            const result = await inventoryManager.updateStock(
                productId,
                warehouseId,
                quantity,
                transactionType,
                reference
            );
            
            res.json({
                success: true,
                data: result
            });
        } catch (error) {
            res.status(400).json({
                success: false,
                error: error.message
            });
        }
    }
);

/**
 * حجز كمية من المخزون
 */
app.post('/api/inventory/reserve',
    SecurityValidator.validate(SecurityValidator.schemas.reserveStock),
    async (req, res) => {
        try {
            const { productId, warehouseId, quantity } = req.validatedData;
            
            const result = await inventoryManager.reserveStock(
                productId,
                warehouseId,
                quantity
            );
            
            res.json({
                success: true,
                data: result
            });
        } catch (error) {
            res.status(400).json({
                success: false,
                error: error.message
            });
        }
    }
);

// ====================================================
// API Routes - Alerts
// ====================================================

/**
 * فحص وإرسال التنبيهات
 */
app.get('/api/alerts/check', async (req, res) => {
    try {
        const alerts = await alertSystem.checkAndSendAlerts();
        
        res.json({
            success: true,
            count: alerts.length,
            data: alerts
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * الحصول على التنبيهات النشطة
 */
app.get('/api/alerts', async (req, res) => {
    try {
        const { priority } = req.query;
        const alerts = await alertSystem.getActiveAlerts(priority);
        
        res.json({
            success: true,
            data: alerts
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * تحديث حالة تنبيه
 */
app.put('/api/alerts/:alertId', async (req, res) => {
    try {
        const { alertId } = req.params;
        const { status } = req.body;
        
        await alertSystem.updateAlertStatus(alertId, status);
        
        res.json({
            success: true,
            message: 'تم تحديث حالة التنبيه'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// ====================================================
// API Routes - Analytics
// ====================================================

/**
 * التقرير اليومي
 */
app.get('/api/analytics/daily-report', async (req, res) => {
    try {
        const report = await analytics.generateDailyReport();
        
        res.json({
            success: true,
            data: report
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * مؤشرات الأداء الرئيسية
 */
app.get('/api/analytics/kpis', async (req, res) => {
    try {
        const kpis = await analytics.getKPIs();
        
        res.json({
            success: true,
            data: kpis
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * المنتجات الحرجة
 */
app.get('/api/analytics/critical-products', async (req, res) => {
    try {
        const { limit } = req.query;
        const products = await analytics.getCriticalProducts(limit || 10);
        
        res.json({
            success: true,
            data: products
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * تحليل ABC
 */
app.get('/api/analytics/abc-analysis', async (req, res) => {
    try {
        const analysis = await analytics.getABCAnalysis();
        
        res.json({
            success: true,
            data: analysis
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * أداء منتج محدد
 */
app.get('/api/analytics/product/:productId', async (req, res) => {
    try {
        const { productId } = req.params;
        const { days } = req.query;
        
        const performance = await analytics.getProductPerformance(
            productId,
            days || 30
        );
        
        res.json({
            success: true,
            data: performance
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// ====================================================
// API Routes - Warehouse Management
// ====================================================

/**
 * اقتراحات تحويل المخزون
 */
app.get('/api/warehouse/transfer-suggestions', async (req, res) => {
    try {
        const suggestions = await warehouseManager.suggestStockTransfers();
        
        res.json({
            success: true,
            data: suggestions
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * إنشاء تحويل مخزون
 */
app.post('/api/warehouse/transfer', async (req, res) => {
    try {
        const transferData = req.body;
        const result = await warehouseManager.createStockTransfer(transferData);
        
        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * إكمال تحويل مخزون
 */
app.put('/api/warehouse/transfer/:transferId/complete', async (req, res) => {
    try {
        const { transferId } = req.params;
        const result = await warehouseManager.completeStockTransfer(transferId);
        
        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * إحصائيات مستودع
 */
app.get('/api/warehouse/:warehouseId/statistics', async (req, res) => {
    try {
        const { warehouseId } = req.params;
        const stats = await warehouseManager.getWarehouseStatistics(warehouseId);
        
        res.json({
            success: true,
            data: stats
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * تحسين توزيع المخزون
 */
app.get('/api/warehouse/optimize/:productId', async (req, res) => {
    try {
        const { productId } = req.params;
        const optimization = await warehouseManager.optimizeStockAllocation(productId);
        
        res.json({
            success: true,
            data: optimization
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// ====================================================
// Health Check
// ====================================================

app.get('/health', async (req, res) => {
    try {
        await dbPool.query('SELECT 1');
        res.json({
            status: 'healthy',
            database: 'connected',
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(503).json({
            status: 'unhealthy',
            database: 'disconnected',
            error: error.message
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 نظام إدارة المخزون يعمل على المنفذ ${PORT}`);
    console.log(`📊 الوثائق: http://localhost:${PORT}/api`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n🛑 جاري إيقاف الخادم...');
    await dbPool.end();
    process.exit(0);
});
