/**
 * ====================================================
 * Inventory Alert System
 * ====================================================
 */

class InventoryAlerts {
    constructor(db) {
        this.db = db;
        this.alertSettings = {
            'low_stock': { enabled: true, threshold: 10 },
            'out_of_stock': { enabled: true, threshold: 0 },
            'excess_stock': { enabled: true, threshold: 100 },
            'slow_moving': { enabled: true, days_threshold: 30 }
        };
    }

    /**
     * فحص وإرسال التنبيهات
     */
    async checkAndSendAlerts() {
        const alerts = [];
        
        // تنبيهات المخزون المنخفض
        const lowStockAlerts = await this.getLowStockAlerts();
        alerts.push(...lowStockAlerts);
        
        // تنبيهات المنتجات البطيئة
        const slowMovingAlerts = await this.getSlowMovingAlerts();
        alerts.push(...slowMovingAlerts);
        
        // تنبيهات المخزون الزائد
        const excessStockAlerts = await this.getExcessStockAlerts();
        alerts.push(...excessStockAlerts);
        
        // إرسال التنبيهات
        await this.sendAlerts(alerts);
        
        return alerts;
    }

    /**
     * الحصول على تنبيهات المخزون المنخفض
     */
    async getLowStockAlerts() {
        const [results] = await this.db.query(`
            SELECT 
                p.id as product_id,
                p.name as product_name,
                p.sku,
                i.warehouse_id,
                w.name as warehouse_name,
                i.current_quantity,
                i.available_quantity,
                p.reorder_point,
                p.min_stock_level
            FROM inventory i
            JOIN products p ON i.product_id = p.id
            JOIN warehouses w ON i.warehouse_id = w.id
            WHERE i.current_quantity <= p.reorder_point
            AND i.current_quantity > 0
        `);
        
        return results.map(product => ({
            type: 'LOW_STOCK',
            productId: product.product_id,
            productName: product.product_name,
            sku: product.sku,
            warehouseId: product.warehouse_id,
            warehouseName: product.warehouse_name,
            currentStock: product.current_quantity,
            availableStock: product.available_quantity,
            reorderPoint: product.reorder_point,
            message: `المخزون منخفض للمنتج "${product.product_name}" في ${product.warehouse_name}`,
            priority: product.current_quantity <= product.min_stock_level ? 'CRITICAL' : 'HIGH',
            suggestedAction: 'إعادة الطلب فوراً'
        }));
    }

    /**
     * الحصول على تنبيهات المنتجات البطيئة
     */
    async getSlowMovingAlerts() {
        const daysThreshold = this.alertSettings.slow_moving.days_threshold;
        
        const [results] = await this.db.query(`
            SELECT 
                p.id as product_id,
                p.name as product_name,
                p.sku,
                i.warehouse_id,
                w.name as warehouse_name,
                i.current_quantity,
                DATEDIFF(NOW(), MAX(it.created_at)) as days_no_sale
            FROM inventory i
            JOIN products p ON i.product_id = p.id
            JOIN warehouses w ON i.warehouse_id = w.id
            LEFT JOIN inventory_transactions it ON i.product_id = it.product_id 
                AND it.transaction_type = 'OUT'
            WHERE i.current_quantity > 0
            GROUP BY p.id, i.warehouse_id
            HAVING days_no_sale > ? OR days_no_sale IS NULL
        `, [daysThreshold]);
        
        return results.map(product => ({
            type: 'SLOW_MOVING',
            productId: product.product_id,
            productName: product.product_name,
            sku: product.sku,
            warehouseId: product.warehouse_id,
            warehouseName: product.warehouse_name,
            currentStock: product.current_quantity,
            daysNoSale: product.days_no_sale || 'لا توجد مبيعات',
            message: `المنتج "${product.product_name}" راكد منذ ${product.days_no_sale || 'فترة طويلة'} يوم`,
            priority: 'MEDIUM',
            suggestedAction: 'تفعيل عرض ترويجي أو خصم'
        }));
    }

    /**
     * الحصول على تنبيهات المخزون الزائد
     */
    async getExcessStockAlerts() {
        const [results] = await this.db.query(`
            SELECT 
                p.id as product_id,
                p.name as product_name,
                p.sku,
                i.warehouse_id,
                w.name as warehouse_name,
                i.current_quantity,
                p.reorder_point * 3 as max_recommended
            FROM inventory i
            JOIN products p ON i.product_id = p.id
            JOIN warehouses w ON i.warehouse_id = w.id
            WHERE i.current_quantity > (p.reorder_point * 3)
        `);
        
        return results.map(product => ({
            type: 'EXCESS_STOCK',
            productId: product.product_id,
            productName: product.product_name,
            sku: product.sku,
            warehouseId: product.warehouse_id,
            warehouseName: product.warehouse_name,
            currentStock: product.current_quantity,
            maxRecommended: product.max_recommended,
            message: `مخزون زائد للمنتج "${product.product_name}"`,
            priority: 'LOW',
            suggestedAction: 'النظر في تقليل الطلبات أو توزيع المخزون'
        }));
    }

    /**
     * إرسال التنبيهات
     */
    async sendAlerts(alerts) {
        for (const alert of alerts) {
            // إرسال إشعار داخل النظام
            await this.sendInAppNotification(alert);
            
            // إرسال إيميل للتنبيهات عالية الأولوية
            if (alert.priority === 'HIGH' || alert.priority === 'CRITICAL') {
                await this.sendEmailAlert(alert);
            }
            
            // إرسال رسالة للهاتف للتنبيهات الحرجة
            if (alert.priority === 'CRITICAL') {
                await this.sendSMSAlert(alert);
            }
        }
    }

    /**
     * إرسال إشعار داخل التطبيق
     */
    async sendInAppNotification(alert) {
        console.log(`[IN-APP] ${alert.priority}: ${alert.message}`);
        // يتم التكامل مع نظام الإشعارات الخاص بك
    }

    /**
     * إرسال تنبيه عبر البريد الإلكتروني
     */
    async sendEmailAlert(alert) {
        console.log(`[EMAIL] ${alert.priority}: ${alert.message}`);
        // يتم التكامل مع خدمة البريد الإلكتروني
    }

    /**
     * إرسال تنبيه عبر الرسائل النصية
     */
    async sendSMSAlert(alert) {
        console.log(`[SMS] ${alert.priority}: ${alert.message}`);
        // يتم التكامل مع خدمة الرسائل النصية
    }

    /**
     * الحصول على التنبيهات النشطة
     */
    async getActiveAlerts(priority = null) {
        let query = `
            SELECT 
                a.*,
                p.name as product_name,
                p.sku,
                w.name as warehouse_name
            FROM alerts a
            JOIN products p ON a.product_id = p.id
            LEFT JOIN warehouses w ON a.warehouse_id = w.id
            WHERE a.status = 'ACTIVE'
        `;
        
        const params = [];
        
        if (priority) {
            query += ' AND a.priority = ?';
            params.push(priority);
        }
        
        query += ' ORDER BY a.priority DESC, a.created_at DESC';
        
        const [results] = await this.db.query(query, params);
        return results;
    }

    /**
     * تحديث حالة التنبيه
     */
    async updateAlertStatus(alertId, status) {
        const resolvedAt = status === 'RESOLVED' ? new Date() : null;
        
        await this.db.query(
            'UPDATE alerts SET status = ?, resolved_at = ? WHERE id = ?',
            [status, resolvedAt, alertId]
        );
    }
}

module.exports = InventoryAlerts;
