#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:-http://localhost}"
ORIGIN="$(printf '%s' "$BASE_URL" | sed -E 's#^([^/]+//[^/]+).*$#\1#')"
DIRECTOR_EMAIL="${DIRECTOR_EMAIL:-director@gmail.com}"
DIRECTOR_PASSWORD="${DIRECTOR_PASSWORD:-diR!8812}"
COOKIE_FILE=".director-feature.cookies"

cleanup() {
  rm -f "$COOKIE_FILE"
}

trap cleanup EXIT

json_field() {
  local json="$1"
  local key="$2"
  printf '%s' "$json" | sed -n "s/.*\"$key\": *\"\\([^\"]*\\)\".*/\\1/p" | head -n 1
}

json_number_field() {
  local json="$1"
  local key="$2"
  printf '%s' "$json" | sed -n "s/.*\"$key\": *\\([0-9][0-9]*\\).*/\\1/p" | head -n 1
}

curl_json() {
  local method="$1"
  local url="$2"
  local body="${3:-}"

  if [[ -n "$body" ]]; then
    curl -k -sS -f \
      -b "$COOKIE_FILE" \
      -c "$COOKIE_FILE" \
      -H "Content-Type: application/json" \
      -H "Origin: $ORIGIN" \
      -X "$method" \
      -d "$body" \
      "$url"
  else
    curl -k -sS -f \
      -b "$COOKIE_FILE" \
      -c "$COOKIE_FILE" \
      -H "Content-Type: application/json" \
      -H "Origin: $ORIGIN" \
      -X "$method" \
      "$url"
  fi
}

curl -k -sS -f \
  -c "$COOKIE_FILE" \
  -H "Content-Type: application/json" \
  -H "Origin: $ORIGIN" \
  -X POST \
  -d "{\"email\":\"$DIRECTOR_EMAIL\",\"password\":\"$DIRECTOR_PASSWORD\"}" \
  "$BASE_URL/api/auth/login/director" > /dev/null
echo "[PASS] director login"

category_settings="$(curl_json GET "$BASE_URL/api/director/category-priorities")"
network_priority="$(printf '%s' "$category_settings" | sed -n 's/.*{"category":"network","priority":"\([^"]*\)".*/\1/p')"
if [[ -z "$network_priority" ]]; then
  echo "[FAIL] network category priority not found" >&2
  exit 1
fi
echo "[PASS] category priority settings"

services_response="$(curl_json GET "$BASE_URL/api/services")"
service_id="$(json_number_field "$services_response" "id")"
if [[ -z "$service_id" ]]; then
  echo "[FAIL] active service not found" >&2
  exit 1
fi
echo "[PASS] active service available"

ticket_response="$(curl_json POST "$BASE_URL/api/tickets/submit" "{\"email\":\"smoke-director-feature@example.com\",\"clientName\":\"Smoke Client\",\"phone\":\"+70000000000\",\"serviceId\":$service_id,\"category\":\"network\",\"message\":\"Smoke check ticket without user priority\"}")"
ticket_id="$(json_number_field "$ticket_response" "id")"
ticket_priority="$(json_field "$ticket_response" "priority")"
if [[ -z "$ticket_id" || "$ticket_priority" != "$network_priority" ]]; then
  echo "[FAIL] ticket priority $ticket_priority did not match category priority $network_priority" >&2
  exit 1
fi
echo "[PASS] ticket created without user priority"

updated_ticket="$(curl_json PATCH "$BASE_URL/api/director/tickets/$ticket_id/priority" '{"priority":"critical"}')"
updated_priority="$(json_field "$updated_ticket" "priority")"
if [[ "$updated_priority" != "critical" ]]; then
  echo "[FAIL] director priority update failed" >&2
  exit 1
fi
echo "[PASS] director ticket priority update"

backup_response="$(curl_json POST "$BASE_URL/api/director/backups" '{}')"
backup_file="$(json_field "$backup_response" "fileName")"
if [[ -z "$backup_file" ]]; then
  echo "[FAIL] backup file name missing" >&2
  exit 1
fi
echo "[PASS] backup create"

backup_list="$(curl_json GET "$BASE_URL/api/director/backups")"
printf '%s' "$backup_list" | grep -q "$backup_file" || {
  echo "[FAIL] created backup not listed" >&2
  exit 1
}
echo "[PASS] backup list"

settings_response="$(curl_json PUT "$BASE_URL/api/director/backups/settings" '{"enabled":false,"intervalMinutes":60}')"
settings_interval="$(json_number_field "$settings_response" "intervalMinutes")"
if [[ "$settings_interval" != "60" ]]; then
  echo "[FAIL] backup settings update failed" >&2
  exit 1
fi
echo "[PASS] backup settings"

restore_response="$(curl_json POST "$BASE_URL/api/director/backups/$backup_file/restore" "{\"password\":\"$DIRECTOR_PASSWORD\",\"confirmation\":\"RESTORE\"}")"
restore_file="$(json_field "$restore_response" "fileName")"
if [[ "$restore_file" != "$backup_file" ]]; then
  echo "[FAIL] backup restore failed" >&2
  exit 1
fi
echo "[PASS] backup restore"
