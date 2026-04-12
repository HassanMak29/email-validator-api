#!/usr/bin/env bash

set -euo pipefail

BASE="${1:-https://email-validator-api.hassanmakhloufi.workers.dev}"
SECRET="${RAPIDAPI_PROXY_SECRET:-}"
PASS=0
FAIL=0

green() { printf '\033[32m  PASS\033[0m %s\n' "$1"; }
yellow() { printf '\033[33m  SKIP\033[0m %s\n' "$1"; }
red() { printf '\033[31m  FAIL\033[0m %s\n' "$1"; }

check_status() {
  local label="$1" expected="$2" url="$3"
  shift 3
  local status
  status=$(curl -s -o /tmp/email-validator-smoke.json -w '%{http_code}' "$@" "$url")
  if [[ "$status" == "$expected" ]]; then
    green "$label (HTTP $status)"
    PASS=$((PASS + 1))
  else
    red "$label — expected HTTP $expected, got $status"
    cat /tmp/email-validator-smoke.json | head -20
    FAIL=$((FAIL + 1))
  fi
}

echo "== Smoke tests against $BASE =="
echo

check_status "GET /health" 200 "$BASE/health"

if [[ -z "$SECRET" ]]; then
  check_status "GET /validate without auth is blocked" 401 "$BASE/validate?email=user%40gmail.com"
  echo
  yellow "Set RAPIDAPI_PROXY_SECRET to run full protected-endpoint checks"
  echo "Results: $PASS passed, $FAIL failed"
  [[ "$FAIL" -eq 0 ]]
  exit 0
fi

AUTH=(-H "X-RapidAPI-Proxy-Secret: $SECRET")

check_status "GET /validate with missing email" 400 "$BASE/validate" "${AUTH[@]}"
check_status "GET /validate with invalid syntax" 422 "$BASE/validate?email=not-an-email" "${AUTH[@]}"
check_status "GET /validate valid inbox" 200 "$BASE/validate?email=user%40gmail.com" "${AUTH[@]}"
check_status "GET /validate typo suggestion" 200 "$BASE/validate?email=user%40gmal.com" "${AUTH[@]}"
check_status "GET /validate disposable inbox" 200 "$BASE/validate?email=user%40mailinator.com" "${AUTH[@]}"

VALID_BODY=$(curl -s "${AUTH[@]}" "$BASE/validate?email=user%40gmail.com")
if echo "$VALID_BODY" | jq -e '.is_valid == true and .is_free_email == true and .provider_name == "Gmail"' >/dev/null; then
  green "Valid inbox response fields"
  PASS=$((PASS + 1))
else
  red "Expected valid Gmail response with provider metadata"
  echo "$VALID_BODY" | jq .
  FAIL=$((FAIL + 1))
fi

TYPO_BODY=$(curl -s "${AUTH[@]}" "$BASE/validate?email=user%40gmal.com")
if echo "$TYPO_BODY" | jq -e '.is_valid == false and (.autocorrect_suggestion | type == "string")' >/dev/null; then
  green "Typo suggestion returned"
  PASS=$((PASS + 1))
else
  red "Expected typo suggestion for gmal.com"
  echo "$TYPO_BODY" | jq .
  FAIL=$((FAIL + 1))
fi

DISPOSABLE_BODY=$(curl -s "${AUTH[@]}" "$BASE/validate?email=user%40mailinator.com")
if echo "$DISPOSABLE_BODY" | jq -e '.is_disposable == true' >/dev/null; then
  green "Disposable detection returned true"
  PASS=$((PASS + 1))
else
  red "Expected disposable detection for mailinator.com"
  echo "$DISPOSABLE_BODY" | jq .
  FAIL=$((FAIL + 1))
fi

FIRST_CACHE=$(curl -s "${AUTH[@]}" "$BASE/validate?email=user%40gmail.com")
SECOND_CACHE=$(curl -s "${AUTH[@]}" "$BASE/validate?email=user%40gmail.com")
if echo "$FIRST_CACHE" | jq -e '.cached == false' >/dev/null && echo "$SECOND_CACHE" | jq -e '.cached == true' >/dev/null; then
  green "Repeated lookup hits response cache"
  PASS=$((PASS + 1))
else
  red "Expected second identical request to return cached=true"
  printf '%s\n' "$FIRST_CACHE" | jq .
  printf '%s\n' "$SECOND_CACHE" | jq .
  FAIL=$((FAIL + 1))
fi

echo
echo "Results: $PASS passed, $FAIL failed"
[[ "$FAIL" -eq 0 ]]