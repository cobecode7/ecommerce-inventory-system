/**
 * ====================================================
 * Inventory Management System - Main Class
 * ====================================================
 */

class InventoryManager {
    constructor(db) {
        this.db = db;
        this.transactionQueue = [];
    }

    /**
     * تحديث المخزون مع منع القيم السالبة
     */
    async updateStock(productId, warehouseId, quantityChange, transactionType, reference) {
        const connection = await this.db.getConnection();
        
        try {
            await connection.beginTransaction();
            
            // الحصول على المخزون الحالي
            const [inventory] = await connection.query(
                'SELECT current_quantity FROM inventory WHERE product_id = ? AND warehouse_id = ? FOR UPDATE',
                [productId, warehouseId]
            );
            
            if (inventory.length === 0) {
                throw new Error(`المنتج ${productId} غير موجود في المستودع ${warehouseId}`);
            }
            
            const currentStock = inventory[0].current_quantity;
            const newStock = currentStock + quantityChange;
            
            // التحقق من عدم وجود كمية سالبة
            if (newStock < 0) {
                throw new Error(
                    `لا يمكن أن يصبح المخزون سالباً. المخزون الحالي: ${currentStock}, التغيير المطلوب: ${quantityChange}`
                );
            }
            
            // تحديث المخزون
            await connection.query(
                'UPDATE inventory SET current_quantity = ? WHERE product_id = ? AND warehouse_id = ?',
                [newStock, productId, warehouseId]
            );
            
            // تسجيل الحركة
            await connection.query(
                `INSERT INTO inventory_transactions 
                (product_id, warehouse_id, transaction_type, quantity, previous_stock, new_stock, reference_type, reference_id, notes)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    productId, 
                    warehouseId, 
                    transactionType, 
                    quantityChange, 
                    currentStock, 
                    newStock,
                    reference?.type || null,
                    reference?.id || null,
                    reference?.notes || null
                ]
            );
            
            // التحقق من نقطة إعادة الطلب
            await this.checkReorderPoint(connection, productId, warehouseId, newStock);
            
            await connection.commit();
            
            return {
                success: true,
                previousStock: currentStock,
                newStock: newStock,
                change: quantityChange
            };
            
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    /**
     * التحقق من نقطة إعادة الطلب وإرسال تنبيه
     */
    async checkReorderPoint(connection, productId, warehouseId, currentStock) {
        const [product] = await connection.query(
            'SELECT reorder_point, min_stock_level, name FROM products WHERE id = ?',
            [productId]
        );
        
        if (product.length === 0) return;
        
        const { reorder_point, min_stock_level, name } = product[0];
        
        // تنبيه نفاد المخزون
        if (currentStock === 0) {
            await this.createAlert(connection, {
                alertType: 'OUT_OF_STOCK',
                productId,
                warehouseId,
                priority: 'CRITICAL',
                message: `المنتج "${name}" نفذ من المخزون`,
                suggestedAction: 'إعادة الطلب فوراً'
            });
        }
        // تنبيه المخزون المنخفض
        else if (currentStock <= reorder_point) {
            await this.createAlert(connection, {
                alertType: 'LOW_STOCK',
                productId,
                warehouseId,
                priority: 'HIGH',
                message: `المخزون منخفض للمنتج "${name}". الكمية الحالية: ${currentStock}`,
                suggestedAction: `إعادة الطلب. نقطة إعادة الطلب: ${reorder_point}`
            });
        }
    }

    /**
     * إنشاء تنبيه جديد
     */
    async createAlert(connection, alertData) {
        // التحقق من عدم وجود تنبيه مشابه نشط
        const [existingAlert] = await connection.query(
            `SELECT id FROM alerts 
             WHERE product_id = ? AND warehouse_id = ? AND alert_type = ? AND status = 'ACTIVE'`,
            [alertData.productId, alertData.warehouseId, alertData.alertType]
        );
        
        if (existingAlert.length > 0) {
            return; // تنبيه موجود بالفعل
        }
        
        await connection.query(
            `INSERT INTO alerts 
            (alert_type, product_id, warehouse_id, priority, message, suggested_action)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                alertData.alertType,
                alertData.productId,
                alertData.warehouseId,
                alertData.priority,
                alertData.message,
                alertData.suggestedAction
            ]
        );
    }

    /**
     * الحصول على المخزون الحالي
     */
    async getCurrentStock(productId, warehouseId = null) {
        let query = `
            SELECT 
                i.product_id,
                p.name as product_name,
                p.sku,
                i.warehouse_id,
                w.name as warehouse_name,
                i.current_quantity,
                i.reserved_quantity,
                i.available_quantity,
                p.reorder_point,
                p.min_stock_level
            FROM inventory i
            JOIN products p ON i.product_id = p.id
            JOIN warehouses w ON i.warehouse_id = w.id
            WHERE i.product_id = ?
        `;
        
        const params = [productId];
        
        if (warehouseId) {
            query += ' AND i.warehouse_id = ?';
            params.push(warehouseId);
        }
        
        const [result] = await this.db.query(query, params);
        return result;
    }

    /**
     * حجز كمية من المخزون (للطلبات)
     */
    async reserveStock(productId, warehouseId, quantity) {
        const connection = await this.db.getConnection();
        
        try {
            await connection.beginTransaction();
            
            const [inventory] = await connection.query(
                'SELECT current_quantity, reserved_quantity FROM inventory WHERE product_id = ? AND warehouse_id = ? FOR UPDATE',
                [productId, warehouseId]
            );
            
            if (inventory.length === 0) {
                throw new Error('المنتج غير موجود');
            }
            
            const available = inventory[0].current_quantity - inventory[0].reserved_quantity;
            
            if (available < quantity) {
                throw new Error(`الكمية المتاحة غير كافية. المتاح: ${available}`);
            }
            
            await connection.query(
                'UPDATE inventory SET reserved_quantity = reserved_quantity + ? WHERE product_id = ? AND warehouse_id = ?',
                [quantity, productId, warehouseId]
            );
            
            await connection.commit();
            return { success: true, reservedQuantity: quantity };
            
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    /**
     * إطلاق الكمية المحجوزة
     */
    async releaseReservedStock(productId, warehouseId, quantity) {
        await this.db.query(
            'UPDATE inventory SET reserved_quantity = reserved_quantity - ? WHERE product_id = ? AND warehouse_id = ?',
            [quantity, productId, warehouseId]
        );
    }
}

module.exports = InventoryManager;
