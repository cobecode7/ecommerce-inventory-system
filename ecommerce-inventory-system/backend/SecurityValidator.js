/**
 * ====================================================
 * Security & Input Validation Middleware
 * ====================================================
 */

const Joi = require('joi');

class SecurityValidator {
    // مخططات التحقق من صحة البيانات
    static schemas = {
        inventoryUpdate: Joi.object({
            productId: Joi.number().integer().positive().required(),
            warehouseId: Joi.number().integer().positive().required(),
            quantity: Joi.number().integer().required(),
            transactionType: Joi.string().valid('IN', 'OUT', 'ADJUSTMENT', 'RETURN', 'TRANSFER').required(),
            reference: Joi.object({
                type: Joi.string().valid('SALE', 'PURCHASE', 'TRANSFER', 'ADJUSTMENT', 'RETURN'),
                id: Joi.number().integer().positive(),
                notes: Joi.string().max(500)
            }).optional()
        }),

        reserveStock: Joi.object({
            productId: Joi.number().integer().positive().required(),
            warehouseId: Joi.number().integer().positive().required(),
            quantity: Joi.number().integer().positive().required()
        }),

        updateAlert: Joi.object({
            status: Joi.string().valid('ACTIVE', 'ACKNOWLEDGED', 'RESOLVED').required()
        }),

        createTransfer: Joi.object({
            productId: Joi.number().integer().positive().required(),
            fromWarehouseId: Joi.number().integer().positive().required(),
            toWarehouseId: Joi.number().integer().positive().required(),
            quantity: Joi.number().integer().positive().required(),
            reason: Joi.string().max(500).optional(),
            requestedBy: Joi.number().integer().positive().optional()
        }),

        queryParams: Joi.object({
            warehouseId: Joi.number().integer().positive().optional(),
            priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH', 'CRITICAL').optional(),
            limit: Joi.number().integer().min(1).max(100).optional(),
            days: Joi.number().integer().min(1).max(365).optional()
        })
    };

    /**
     * Middleware للتحقق من صحة البيانات
     */
    static validate(schema) {
        return (req, res, next) => {
            const { error, value } = schema.validate(req.body, {
                abortEarly: false,
                stripUnknown: true
            });

            if (error) {
                const errors = error.details.map(detail => ({
                    field: detail.path.join('.'),
                    message: detail.message
                }));

                return res.status(400).json({
                    success: false,
                    error: 'Validation Error',
                    details: errors
                });
            }

            req.validatedData = value;
            next();
        };
    }

    /**
     * التحقق من معاملات Query
     */
    static validateQuery(schema) {
        return (req, res, next) => {
            const { error, value } = schema.validate(req.query, {
                abortEarly: false,
                stripUnknown: true
            });

            if (error) {
                const errors = error.details.map(detail => ({
                    field: detail.path.join('.'),
                    message: detail.message
                }));

                return res.status(400).json({
                    success: false,
                    error: 'Query Validation Error',
                    details: errors
                });
            }

            req.validatedQuery = value;
            next();
        };
    }

    /**
     * التحقق من معاملات Params
     */
    static validateParams(paramName, type = 'number') {
        return (req, res, next) => {
            const value = req.params[paramName];
            
            if (!value) {
                return res.status(400).json({
                    success: false,
                    error: `${paramName} is required`
                });
            }

            if (type === 'number') {
                const numValue = parseInt(value);
                if (isNaN(numValue) || numValue <= 0) {
                    return res.status(400).json({
                        success: false,
                        error: `${paramName} must be a positive number`
                    });
                }
                req.params[paramName] = numValue;
            }

            next();
        };
    }

    /**
     * تحديد معدل الطلبات (Rate Limiting)
     */
    static rateLimitConfig = {
        windowMs: 15 * 60 * 1000, // 15 دقيقة
        max: 100, // حد أقصى 100 طلب لكل IP
        message: {
            success: false,
            error: 'Too many requests, please try again later'
        }
    };

    /**
     * تطهير النصوص من SQL Injection
     */
    static sanitizeString(str) {
        if (typeof str !== 'string') return str;
        
        // إزالة الأحرف الخطرة
        return str
            .replace(/[<>]/g, '')
            .replace(/'/g, "''")
            .trim()
            .substring(0, 1000); // حد أقصى للطول
    }

    /**
     * التحقق من الأذونات (Placeholder للتطوير المستقبلي)
     */
    static checkPermission(requiredRole) {
        return (req, res, next) => {
            // TODO: تنفيذ نظام الأذونات
            // في الوقت الحالي، نسمح بجميع الطلبات
            next();
        };
    }

    /**
     * تسجيل محاولات مشبوهة
     */
    static logSuspiciousActivity(req, reason) {
        console.warn('[SECURITY]', {
            timestamp: new Date().toISOString(),
            ip: req.ip,
            method: req.method,
            path: req.path,
            reason: reason,
            userAgent: req.get('user-agent')
        });
    }

    /**
     * حماية من SQL Injection في استعلامات مخصصة
     */
    static validateSQLInput(value) {
        const dangerousPatterns = [
            /(\bOR\b.*=.*)/i,
            /(\bAND\b.*=.*)/i,
            /(UNION.*SELECT)/i,
            /(DROP.*TABLE)/i,
            /(INSERT.*INTO)/i,
            /(DELETE.*FROM)/i,
            /--/,
            /\/\*/,
            /xp_/i
        ];

        for (const pattern of dangerousPatterns) {
            if (pattern.test(value)) {
                return false;
            }
        }
        return true;
    }
}

module.exports = SecurityValidator;
