#!/usr/bin/env bash
set -euo pipefail

# End-to-end smoke test for the SproutShield backend.
# Usage: ./scripts/e2e-test.sh [API_BASE_URL]
# Defaults to http://localhost:8000

API_URL="${1:-http://localhost:8000}"

echo "Testing SproutShield backend at $API_URL"
echo "========================================="

# 1. Health
echo -n "Health check... "
curl -sf "$API_URL/health" > /dev/null
echo "OK"

# 2. Register
echo -n "Register parent... "
REGISTER_EMAIL="test-$(date +%s)@example.com"
REGISTER_NAME="Test Parent"
REGISTER_PASS="securepass123"
curl -sf -X POST "$API_URL/api/v1/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$REGISTER_EMAIL\",\"password\":\"$REGISTER_PASS\",\"name\":\"$REGISTER_NAME\"}" > /dev/null
echo "OK ($REGISTER_EMAIL)"

# 3. Login
echo -n "Login... "
LOGIN_RESPONSE=$(curl -sf -X POST "$API_URL/api/v1/auth/login" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=$REGISTER_EMAIL&password=$REGISTER_PASS")
PARENT_TOKEN=$(echo "$LOGIN_RESPONSE" | python3 -c "import sys,json; print(json.load(sys.stdin)['access_token'])")
echo "OK"

# 4. Create family
echo -n "Create family... "
FAMILY_RESPONSE=$(curl -sf -X POST "$API_URL/api/v1/families" \
  -H "Authorization: Bearer $PARENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Family"}')
FAMILY_ID=$(echo "$FAMILY_RESPONSE" | python3 -c "import sys,json; print(json.load(sys.stdin)['id'])")
echo "OK ($FAMILY_ID)"

# 5. Generate pairing code
echo -n "Generate pairing code... "
PAIRING_RESPONSE=$(curl -sf -X POST "$API_URL/api/v1/devices/pairing-code" \
  -H "Authorization: Bearer $PARENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"family_id\":\"$FAMILY_ID\",\"name\":\"Tim's Phone\",\"platform\":\"android\"}")
PAIRING_CODE=$(echo "$PAIRING_RESPONSE" | python3 -c "import sys,json; print(json.load(sys.stdin)['pairing_code'])")
echo "OK ($PAIRING_CODE)"

# 6. Pair device (as child app)
echo -n "Pair device... "
PAIR_RESPONSE=$(curl -sf -X POST "$API_URL/api/v1/devices/pair" \
  -H "Content-Type: application/json" \
  -d "{\"pairing_code\":\"$PAIRING_CODE\",\"device_name\":\"Tim's Phone\"}")
DEVICE_ID=$(echo "$PAIR_RESPONSE" | python3 -c "import sys,json; print(json.load(sys.stdin)['device_id'])")
DEVICE_TOKEN=$(echo "$PAIR_RESPONSE" | python3 -c "import sys,json; print(json.load(sys.stdin)['access_token'])")
echo "OK ($DEVICE_ID)"

# 7. Update policy (as parent)
echo -n "Update policy... "
curl -sf -X PUT "$API_URL/api/v1/devices/$DEVICE_ID/policy" \
  -H "Authorization: Bearer $PARENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"version":1,"rules":[{"type":"app","action":"block","target":"com.example.game","details":{}}]}' > /dev/null
echo "OK"

# 8. Get policy (as device)
echo -n "Get policy as device... "
POLICY=$(curl -sf "$API_URL/api/v1/devices/$DEVICE_ID/policy" \
  -H "Authorization: Bearer $DEVICE_TOKEN")
echo "OK"
echo "  Policy: $POLICY"

# 9. Send location (as device)
echo -n "Send location... "
curl -sf -X POST "$API_URL/api/v1/devices/$DEVICE_ID/location" \
  -H "Authorization: Bearer $DEVICE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"latitude":51.5074,"longitude":-0.1278}' > /dev/null
echo "OK"

# 10. Check in (as device)
echo -n "Check in... "
curl -sf -X POST "$API_URL/api/v1/devices/$DEVICE_ID/check-in" \
  -H "Authorization: Bearer $DEVICE_TOKEN" > /dev/null
echo "OK"

# 11. Send alert (as device)
echo -n "Send alert... "
curl -sf -X POST "$API_URL/api/v1/devices/$DEVICE_ID/alerts" \
  -H "Authorization: Bearer $DEVICE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"category":"blocked_app_attempt","severity":"medium","summary":"Child opened blocked app","details":"com.example.game"}' > /dev/null
echo "OK"

# 12. List alerts (as parent)
echo -n "List alerts... "
ALERTS=$(curl -sf "$API_URL/api/v1/families/$FAMILY_ID/alerts" \
  -H "Authorization: Bearer $PARENT_TOKEN")
echo "OK"
echo "  Alerts: $ALERTS"

echo ""
echo "========================================="
echo "End-to-end smoke test passed!"
