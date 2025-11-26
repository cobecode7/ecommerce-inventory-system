#!/bin/bash

echo "╔══════════════════════════════════════════════════════════════╗"
echo "║         🧪 اختبار نظام إدارة المخزون - API Tests           ║"
echo "╚══════════════════════════════════════════════════════════════╝"
echo ""

BASE_URL="http://localhost:3000"

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test counter
PASSED=0
FAILED=0

test_endpoint() {
    local name=$1
    local method=$2
    local endpoint=$3
    local data=$4
    
    echo -n "Testing: $name ... "
    
    if [ "$method" = "GET" ]; then
        response=$(curl -s -w "\n%{http_code}" "$BASE_URL$endpoint")
    else
        response=$(curl -s -w "\n%{http_code}" -X "$method" "$BASE_URL$endpoint" \
            -H "Content-Type: application/json" \
            -d "$data")
    fi
    
    status_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    
    if [ "$status_code" -eq 200 ] || [ "$status_code" -eq 201 ]; then
        echo -e "${GREEN}✅ PASSED${NC} (HTTP $status_code)"
        PASSED=$((PASSED + 1))
        return 0
    else
        echo -e "${RED}❌ FAILED${NC} (HTTP $status_code)"
        FAILED=$((FAILED + 1))
        return 1
    fi
}

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "1️⃣  Health Check Tests"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

test_endpoint "Health Check" "GET" "/health"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "2️⃣  Analytics Tests"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

test_endpoint "Get KPIs" "GET" "/api/analytics/kpis"
test_endpoint "Get Daily Report" "GET" "/api/analytics/daily-report"
test_endpoint "Get Critical Products" "GET" "/api/analytics/critical-products?limit=5"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "3️⃣  Alerts Tests"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

test_endpoint "Check Alerts" "GET" "/api/alerts/check"
test_endpoint "Get Active Alerts" "GET" "/api/alerts"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "4️⃣  Warehouse Tests"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

test_endpoint "Get Transfer Suggestions" "GET" "/api/warehouse/transfer-suggestions"
test_endpoint "Get Warehouse Statistics" "GET" "/api/warehouse/1/statistics"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "5️⃣  Security Tests (Input Validation)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

echo -n "Testing: Invalid Product ID ... "
response=$(curl -s -w "\n%{http_code}" "$BASE_URL/api/inventory/abc")
status_code=$(echo "$response" | tail -n1)
if [ "$status_code" -eq 400 ]; then
    echo -e "${GREEN}✅ PASSED${NC} (HTTP $status_code - Validation Working)"
    PASSED=$((PASSED + 1))
else
    echo -e "${RED}❌ FAILED${NC} (HTTP $status_code)"
    FAILED=$((FAILED + 1))
fi

echo -n "Testing: Missing Required Fields ... "
response=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL/api/inventory/update" \
    -H "Content-Type: application/json" \
    -d '{"productId": 1}')
status_code=$(echo "$response" | tail -n1)
if [ "$status_code" -eq 400 ]; then
    echo -e "${GREEN}✅ PASSED${NC} (HTTP $status_code - Validation Working)"
    PASSED=$((PASSED + 1))
else
    echo -e "${RED}❌ FAILED${NC} (HTTP $status_code)"
    FAILED=$((FAILED + 1))
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📊 Test Summary"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo -e "Total Tests: $((PASSED + FAILED))"
echo -e "${GREEN}Passed: $PASSED${NC}"
echo -e "${RED}Failed: $FAILED${NC}"

if [ $FAILED -eq 0 ]; then
    echo ""
    echo -e "${GREEN}🎉 All tests passed! System is working correctly.${NC}"
    exit 0
else
    echo ""
    echo -e "${YELLOW}⚠️  Some tests failed. Please review.${NC}"
    exit 1
fi
