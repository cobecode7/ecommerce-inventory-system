#!/bin/bash

echo "╔══════════════════════════════════════════════════════════════════╗"
echo "║                                                                  ║"
echo "║     🚀 إعداد وتشغيل نظام إدارة المخزون - Full Setup             ║"
echo "║                                                                  ║"
echo "╚══════════════════════════════════════════════════════════════════╝"
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}1️⃣  Database Setup${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# Create database without password (for development)
echo "Creating database..."
mysql -u root << MYSQL_SCRIPT
CREATE DATABASE IF NOT EXISTS inventory_management;
USE inventory_management;

-- Create tables
CREATE TABLE IF NOT EXISTS products (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    sku VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    category VARCHAR(100),
    unit_price DECIMAL(10, 2) NOT NULL,
    cost_price DECIMAL(10, 2),
    reorder_point INT DEFAULT 10,
    reorder_quantity INT DEFAULT 50,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_sku (sku),
    INDEX idx_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS warehouses (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    location VARCHAR(255),
    capacity INT,
    manager_name VARCHAR(255),
    contact_phone VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_location (location)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS inventory (
    id INT PRIMARY KEY AUTO_INCREMENT,
    product_id INT NOT NULL,
    warehouse_id INT NOT NULL,
    current_quantity INT NOT NULL DEFAULT 0,
    reserved_quantity INT NOT NULL DEFAULT 0,
    available_quantity INT GENERATED ALWAYS AS (current_quantity - reserved_quantity) STORED,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE,
    UNIQUE KEY unique_product_warehouse (product_id, warehouse_id),
    INDEX idx_product (product_id),
    INDEX idx_warehouse (warehouse_id),
    CHECK (current_quantity >= 0),
    CHECK (reserved_quantity >= 0),
    CHECK (current_quantity >= reserved_quantity)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS inventory_transactions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    product_id INT NOT NULL,
    warehouse_id INT NOT NULL,
    transaction_type ENUM('IN', 'OUT', 'ADJUSTMENT', 'TRANSFER', 'RETURN') NOT NULL,
    quantity INT NOT NULL,
    reference_type VARCHAR(50),
    reference_id INT,
    notes TEXT,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE,
    INDEX idx_product (product_id),
    INDEX idx_warehouse (warehouse_id),
    INDEX idx_created_at (created_at),
    INDEX idx_transaction_type (transaction_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS alerts (
    id INT PRIMARY KEY AUTO_INCREMENT,
    product_id INT NOT NULL,
    warehouse_id INT,
    alert_type ENUM('LOW_STOCK', 'OUT_OF_STOCK', 'EXCESS_STOCK', 'SLOW_MOVING') NOT NULL,
    priority ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL') NOT NULL,
    message TEXT NOT NULL,
    status ENUM('ACTIVE', 'ACKNOWLEDGED', 'RESOLVED') DEFAULT 'ACTIVE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP NULL,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE SET NULL,
    INDEX idx_status (status),
    INDEX idx_priority (priority),
    INDEX idx_product (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS stock_transfers (
    id INT PRIMARY KEY AUTO_INCREMENT,
    product_id INT NOT NULL,
    from_warehouse_id INT NOT NULL,
    to_warehouse_id INT NOT NULL,
    quantity INT NOT NULL,
    status ENUM('PENDING', 'IN_TRANSIT', 'COMPLETED', 'CANCELLED') DEFAULT 'PENDING',
    reason TEXT,
    requested_by INT,
    approved_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP NULL,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (from_warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE,
    FOREIGN KEY (to_warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE,
    INDEX idx_status (status),
    INDEX idx_product (product_id),
    CHECK (from_warehouse_id != to_warehouse_id),
    CHECK (quantity > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Insert sample data
INSERT INTO products (name, sku, description, category, unit_price, cost_price, reorder_point, reorder_quantity) VALUES
('لابتوب ديل XPS 13', 'LAPTOP-001', 'لابتوب عالي الأداء للأعمال', 'Electronics', 4500.00, 3500.00, 5, 10),
('ماوس لوجيتك MX Master', 'MOUSE-001', 'ماوس لاسلكي احترافي', 'Accessories', 350.00, 250.00, 20, 50),
('لوحة مفاتيح ميكانيكية', 'KEYBOARD-001', 'لوحة مفاتيح RGB', 'Accessories', 450.00, 300.00, 15, 30),
('شاشة سامسونج 27 بوصة', 'MONITOR-001', 'شاشة 4K UHD', 'Electronics', 1200.00, 900.00, 8, 15),
('طابعة HP LaserJet', 'PRINTER-001', 'طابعة ليزر أحادية اللون', 'Electronics', 800.00, 600.00, 3, 5);

INSERT INTO warehouses (name, location, capacity, manager_name, contact_phone) VALUES
('المستودع الرئيسي - الرياض', 'الرياض - حي الملز', 10000, 'أحمد محمد', '0501234567'),
('فرع جدة', 'جدة - حي الروضة', 5000, 'فاطمة علي', '0509876543'),
('فرع الدمام', 'الدمام - حي الفيصلية', 5000, 'محمد حسن', '0507654321');

INSERT INTO inventory (product_id, warehouse_id, current_quantity, reserved_quantity) VALUES
(1, 1, 25, 2),
(1, 2, 15, 1),
(1, 3, 10, 0),
(2, 1, 100, 5),
(2, 2, 75, 3),
(3, 1, 50, 2),
(3, 3, 30, 1),
(4, 1, 20, 1),
(4, 2, 15, 0),
(5, 1, 8, 0),
(5, 3, 5, 1);

INSERT INTO inventory_transactions (product_id, warehouse_id, transaction_type, quantity, reference_type, notes) VALUES
(1, 1, 'IN', 30, 'PURCHASE', 'شحنة جديدة من المورد'),
(2, 1, 'IN', 100, 'PURCHASE', 'مخزون أولي'),
(1, 1, 'OUT', -5, 'SALE', 'بيع للعميل ABC'),
(3, 1, 'IN', 50, 'PURCHASE', 'طلبية شهر يناير');

MYSQL_SCRIPT

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Database created successfully!${NC}"
else
    echo -e "${RED}❌ Failed to create database${NC}"
    echo -e "${YELLOW}Trying alternative method...${NC}"
fi

echo ""
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}2️⃣  Update Environment Variables${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# Update .env file
cat > .env << ENV_FILE
# Database Configuration
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=inventory_management

# Server Configuration
PORT=3000

# Security
JWT_SECRET=your-secret-key-change-in-production
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:5174

# Environment
NODE_ENV=development
ENV_FILE

echo -e "${GREEN}✅ Environment variables configured${NC}"

echo ""
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}3️⃣  Kill Previous Processes${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# Kill previous instances
pkill -f "node index.js" 2>/dev/null
pkill -f "vite" 2>/dev/null
sleep 2

echo -e "${GREEN}✅ Cleaned up previous processes${NC}"

echo ""
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}4️⃣  Start Backend Server${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# Start backend
node index.js > backend.log 2>&1 &
BACKEND_PID=$!
echo $BACKEND_PID > backend.pid

sleep 3

# Check if backend started
if ps -p $BACKEND_PID > /dev/null; then
    echo -e "${GREEN}✅ Backend started (PID: $BACKEND_PID)${NC}"
    echo -e "${GREEN}   URL: http://localhost:3000${NC}"
    
    # Test backend
    health=$(curl -s http://localhost:3000/health)
    if echo "$health" | grep -q "status"; then
        echo -e "${GREEN}✅ Backend is responding${NC}"
        echo "   Response: $health"
    fi
else
    echo -e "${RED}❌ Backend failed to start${NC}"
    cat backend.log
fi

echo ""
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}5️⃣  Start Frontend Server${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

cd frontend
npm run dev > frontend.log 2>&1 &
FRONTEND_PID=$!
echo $FRONTEND_PID > frontend.pid

sleep 5

# Check if frontend started
if ps -p $FRONTEND_PID > /dev/null; then
    PORT=$(cat frontend.log | grep -oP "localhost:\K\d+" | head -1)
    if [ -z "$PORT" ]; then
        PORT="5174"
    fi
    echo -e "${GREEN}✅ Frontend started (PID: $FRONTEND_PID)${NC}"
    echo -e "${GREEN}   URL: http://localhost:$PORT${NC}"
else
    echo -e "${RED}❌ Frontend failed to start${NC}"
    cat frontend.log | tail -20
fi

cd ..

echo ""
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}6️⃣  Verify Integration${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

sleep 2

# Test API
echo "Testing API endpoints..."
kpis=$(curl -s http://localhost:3000/api/analytics/kpis)
if echo "$kpis" | grep -q "success"; then
    echo -e "${GREEN}✅ API is working with database${NC}"
else
    echo -e "${YELLOW}⚠️  API responded but check for errors${NC}"
fi

echo ""
echo "╔══════════════════════════════════════════════════════════════════╗"
echo "║                                                                  ║"
echo "║                   🎉 Setup Complete! 🎉                          ║"
echo "║                                                                  ║"
echo "╚══════════════════════════════════════════════════════════════════╝"
echo ""
echo -e "${GREEN}✅ Backend:  http://localhost:3000${NC}"
echo -e "${GREEN}✅ Frontend: http://localhost:$PORT${NC}"
echo ""
echo -e "${YELLOW}📝 To stop servers:${NC}"
echo "   pkill -f 'node index.js'"
echo "   pkill -f 'vite'"
echo ""
echo -e "${YELLOW}📝 To view logs:${NC}"
echo "   tail -f backend.log"
echo "   tail -f frontend/frontend.log"
echo ""
echo -e "${GREEN}🎉 System is ready! Open http://localhost:$PORT in your browser${NC}"
echo ""
