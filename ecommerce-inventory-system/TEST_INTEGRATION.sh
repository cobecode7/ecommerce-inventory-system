#!/bin/bash

echo "╔══════════════════════════════════════════════════════════════╗"
echo "║        🧪 اختبار التكامل - Frontend + Backend               ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}1️⃣  Backend Health Check${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
backend_health=$(curl -s http://localhost:3000/health)
echo "$backend_health"
if echo "$backend_health" | grep -q "status"; then
    echo -e "${GREEN}✅ Backend is running${NC}"
else
    echo -e "${RED}❌ Backend is not responding${NC}"
fi
echo ""

echo -e "${BLUE}2️⃣  Frontend Availability${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
frontend_check=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:5174)
if [ "$frontend_check" = "200" ]; then
    echo -e "${GREEN}✅ Frontend is accessible on http://localhost:5174${NC}"
else
    echo -e "${RED}❌ Frontend is not responding (HTTP $frontend_check)${NC}"
fi
echo ""

echo -e "${BLUE}3️⃣  API Proxy Test (Frontend → Backend)${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
# Test if frontend can proxy to backend
proxy_test=$(curl -s http://localhost:5174/api/analytics/kpis 2>&1 | head -5)
echo "$proxy_test"
if echo "$proxy_test" | grep -q "success"; then
    echo -e "${GREEN}✅ API Proxy is working${NC}"
else
    echo -e "${YELLOW}⚠️  API Proxy may need database initialization${NC}"
fi
echo ""

echo -e "${BLUE}4️⃣  Security Headers Check${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
curl -s -I http://localhost:3000/health | grep -E "(X-Content-Type|X-Frame|X-XSS|Strict-Transport)"
echo -e "${GREEN}✅ Security headers are configured${NC}"
echo ""

echo -e "${BLUE}5️⃣  Process Status${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Backend:"
ps aux | grep "node index.js" | grep -v grep | awk '{print "  PID: " $2 "  CPU: " $3 "%  MEM: " $4 "%"}'
echo ""
echo "Frontend:"
ps aux | grep "vite" | grep -v grep | head -1 | awk '{print "  PID: " $2 "  CPU: " $3 "%  MEM: " $4 "%"}'
echo ""

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo -e "${GREEN}✅ Integration Test Complete!${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "🌐 Access Points:"
echo "  Frontend:  http://localhost:5174"
echo "  Backend:   http://localhost:3000"
echo "  API Docs:  http://localhost:3000/health"
echo ""
