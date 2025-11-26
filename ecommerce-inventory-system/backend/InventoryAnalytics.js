/**
 * ====================================================
 * Inventory Analytics and Reporting System
 * ====================================================
 */

class InventoryAnalytics {
    constructor(db) {
        this.db = db;
    }

    /**
     * توليد تقرير يومي شامل
     */
    async generateDailyReport(date = new Date()) {
        const report = {
            date: date.toISOString().split('T')[0],
            kpis: await this.getKPIs(),
            criticalProducts: await this.getCriticalProducts(),
            inventoryTrends: await this.getInventoryTrends(7),
            activeAlerts: await this.getActiveAlertsCount(),
            warehouseStatus: await this.getWarehouseStatus()
        };
        
        return report;
    }

    /**
     * مؤشرات الأداء الرئيسية
     */
    async getKPIs() {
        const [totalValue] = await this.db.query(`
            SELECT SUM(i.current_quantity * p.cost_price) as total_value
            FROM inventory i
            JOIN products p ON i.product_id = p.id
        `);
        
        const [stockoutRate] = await this.db.query(`
            SELECT 
                COUNT(DISTINCT CASE WHEN i.current_quantity = 0 THEN i.product_id END) as out_of_stock,
                COUNT(DISTINCT i.product_id) as total_products
            FROM inventory i
        `);
        
        const inventoryTurnover = await this.getInventoryTurnover();
        const daysOfInventory = await this.getDaysOfInventory();
        
        return {
            totalInventoryValue: totalValue[0].total_value || 0,
            inventoryTurnover: inventoryTurnover,
            stockoutRate: stockoutRate[0].total_products > 0 
                ? ((stockoutRate[0].out_of_stock / stockoutRate[0].total_products) * 100).toFixed(2)
                : 0,
            daysOfInventory: daysOfInventory,
            totalProducts: stockoutRate[0].total_products,
            outOfStockProducts: stockoutRate[0].out_of_stock
        };
    }

    /**
     * حساب معدل دوران المخزون
     */
    async getInventoryTurnover(period = 30) {
        const [cogs] = await this.db.query(`
            SELECT SUM(it.quantity * p.cost_price) as cogs
            FROM inventory_transactions it
            JOIN products p ON it.product_id = p.id
            WHERE it.transaction_type = 'OUT'
            AND it.created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
        `, [period]);
        
        const [avgInventory] = await this.db.query(`
            SELECT AVG(i.current_quantity * p.cost_price) as avg_inventory
            FROM inventory i
            JOIN products p ON i.product_id = p.id
        `);
        
        const cogsValue = cogs[0].cogs || 0;
        const avgInvValue = avgInventory[0].avg_inventory || 1;
        
        return (cogsValue / avgInvValue).toFixed(2);
    }

    /**
     * حساب أيام تغطية المخزون
     */
    async getDaysOfInventory() {
        const [avgDailySales] = await this.db.query(`
            SELECT AVG(daily_sales) as avg_daily
            FROM (
                SELECT DATE(created_at) as sale_date, SUM(quantity) as daily_sales
                FROM inventory_transactions
                WHERE transaction_type = 'OUT'
                AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
                GROUP BY DATE(created_at)
            ) as daily_totals
        `);
        
        const [totalInventory] = await this.db.query(`
            SELECT SUM(current_quantity) as total
            FROM inventory
        `);
        
        const avgDaily = avgDailySales[0].avg_daily || 1;
        const total = totalInventory[0].total || 0;
        
        return Math.round(total / avgDaily);
    }

    /**
     * المنتجات الحرجة التي تحتاج انتباهاً
     */
    async getCriticalProducts(limit = 10) {
        const [results] = await this.db.query(`
            SELECT 
                p.id,
                p.name,
                p.sku,
                i.warehouse_id,
                w.name as warehouse_name,
                i.current_quantity,
                i.available_quantity,
                p.reorder_point,
                p.min_stock_level,
                CASE 
                    WHEN i.current_quantity = 0 THEN 0
                    WHEN i.current_quantity <= p.min_stock_level THEN 1
                    ELSE CEILING(i.current_quantity / GREATEST(daily_avg.avg_daily_sales, 1))
                END as days_to_stockout
            FROM inventory i
            JOIN products p ON i.product_id = p.id
            JOIN warehouses w ON i.warehouse_id = w.id
            LEFT JOIN (
                SELECT 
                    product_id,
                    AVG(daily_quantity) as avg_daily_sales
                FROM (
                    SELECT 
                        product_id,
                        DATE(created_at) as sale_date,
                        SUM(quantity) as daily_quantity
                    FROM inventory_transactions
                    WHERE transaction_type = 'OUT'
                    AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
                    GROUP BY product_id, DATE(created_at)
                ) as daily_sales
                GROUP BY product_id
            ) as daily_avg ON p.id = daily_avg.product_id
            WHERE i.current_quantity <= p.reorder_point
            ORDER BY days_to_stockout ASC, i.current_quantity ASC
            LIMIT ?
        `, [limit]);
        
        return results;
    }

    /**
     * اتجاهات المخزون
     */
    async getInventoryTrends(days = 7) {
        const [results] = await this.db.query(`
            SELECT 
                DATE(created_at) as date,
                SUM(CASE WHEN transaction_type = 'IN' THEN quantity ELSE 0 END) as stock_in,
                SUM(CASE WHEN transaction_type = 'OUT' THEN quantity ELSE 0 END) as stock_out,
                SUM(CASE WHEN transaction_type = 'IN' THEN quantity 
                         WHEN transaction_type = 'OUT' THEN -quantity 
                         ELSE 0 END) as net_change
            FROM inventory_transactions
            WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
            GROUP BY DATE(created_at)
            ORDER BY date DESC
        `, [days]);
        
        return results;
    }

    /**
     * عدد التنبيهات النشطة
     */
    async getActiveAlertsCount() {
        const [results] = await this.db.query(`
            SELECT 
                alert_type,
                priority,
                COUNT(*) as count
            FROM alerts
            WHERE status = 'ACTIVE'
            GROUP BY alert_type, priority
        `);
        
        return results;
    }

    /**
     * حالة المستودعات
     */
    async getWarehouseStatus() {
        const [results] = await this.db.query(`
            SELECT 
                w.id,
                w.name,
                w.code,
                w.capacity,
                w.location,
                COUNT(DISTINCT i.product_id) as product_count,
                SUM(i.current_quantity) as total_items,
                SUM(i.current_quantity * p.cost_price) as total_value,
                ROUND((SUM(i.current_quantity) / w.capacity) * 100, 2) as usage_percentage
            FROM warehouses w
            LEFT JOIN inventory i ON w.id = i.warehouse_id
            LEFT JOIN products p ON i.product_id = p.id
            GROUP BY w.id
        `);
        
        return results;
    }

    /**
     * تحليل أداء المنتج
     */
    async getProductPerformance(productId, days = 30) {
        const [transactions] = await this.db.query(`
            SELECT 
                DATE(created_at) as date,
                transaction_type,
                SUM(quantity) as total_quantity
            FROM inventory_transactions
            WHERE product_id = ?
            AND created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
            GROUP BY DATE(created_at), transaction_type
            ORDER BY date DESC
        `, [productId, days]);
        
        const [currentStock] = await this.db.query(`
            SELECT 
                SUM(current_quantity) as total_stock,
                SUM(reserved_quantity) as total_reserved,
                SUM(available_quantity) as total_available
            FROM inventory
            WHERE product_id = ?
        `, [productId]);
        
        return {
            transactions,
            currentStock: currentStock[0]
        };
    }

    /**
     * تقرير ABC Analysis
     */
    async getABCAnalysis() {
        const [results] = await this.db.query(`
            SELECT 
                p.id,
                p.name,
                p.sku,
                SUM(it.quantity * p.selling_price) as total_revenue,
                SUM(it.quantity) as total_quantity_sold
            FROM products p
            LEFT JOIN inventory_transactions it ON p.id = it.product_id
            WHERE it.transaction_type = 'OUT'
            AND it.created_at >= DATE_SUB(NOW(), INTERVAL 90 DAY)
            GROUP BY p.id
            ORDER BY total_revenue DESC
        `);
        
        // حساب نسبة الإيرادات التراكمية
        let totalRevenue = results.reduce((sum, item) => sum + (item.total_revenue || 0), 0);
        let cumulativeRevenue = 0;
        
        return results.map(product => {
            cumulativeRevenue += product.total_revenue || 0;
            const revenuePercentage = (cumulativeRevenue / totalRevenue) * 100;
            
            let category;
            if (revenuePercentage <= 80) category = 'A';
            else if (revenuePercentage <= 95) category = 'B';
            else category = 'C';
            
            return {
                ...product,
                category,
                revenuePercentage: revenuePercentage.toFixed(2)
            };
        });
    }
}

module.exports = InventoryAnalytics;
