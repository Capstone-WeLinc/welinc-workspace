#!/usr/bin/env bash
# Reseeds the whole suite in one order (VRMS spec 0032): welinc-auth, VMMS, VRMS's fleet link,
# VRMS, then BMS. Without --confirm it only prints the plan and changes nothing.
#
# Usage (from the workspace root, in Git Bash on Windows or a terminal on Mac):
#   bash scripts/seed-demo.sh local              the plan, with row counts
#   bash scripts/seed-demo.sh local --confirm    runs every step, stops at the first that fails
#
# Every seed starts from its own cleanup, so running this again after a failure fixes a system
# left half seeded. It never runs on production.
set -u
cd "$(dirname "$0")/.."

usage() {
  echo "Usage: bash scripts/seed-demo.sh <local|staging> [--confirm]" >&2
  exit 1
}

env_name=""
confirm=false
for arg in "$@"; do
  case "$arg" in
    --confirm) confirm=true ;;
    -*) usage ;;
    *) [ -z "$env_name" ] && env_name=$arg || usage ;;
  esac
done

case "$env_name" in
  local) ;;
  staging)
    # Spec 0032 milestone 5 (AC-3) adds the Container Apps jobs; until then staging is refused
    echo "The staging path isn't built yet (spec 0032, milestone 5). Nothing was changed." >&2
    exit 1
    ;;
  prod | production)
    echo "Refused: the demo reseed never runs on production (spec 0032, AC-26)." >&2
    exit 1
    ;;
  *) usage ;;
esac

# ── The steps, in order (spec 0032, Run steps) ────────────────────────────────
# name | container | command | what it wipes
STEPS=(
  "Auth|welinc_auth_service|npm run db:deploy && npm run seed && npm run seed:clients|upserts the seed people and OAuth clients; deletes nothing real"
  "VMMS|welinc_vmms_backend|npm run seed|wipes every VMMS table its seed owns (trucks, garages, schedules, work orders) and seeds them again"
  "Link (dry run)|welinc_vrms_backend|npm run fleet:link|nothing: prints the plan and stops if two VRMS rows claim one VMMS record"
  "Link|welinc_vrms_backend|npm run fleet:link -- --confirm|links VRMS trucks and garages to VMMS by plate and name, archives the ones VMMS lacks"
  "VRMS|welinc_vrms_backend|npm run seed|wipes every ticket and what hangs off it, drivers, mechanics, knowledge and notifications; keeps trucks and garages"
  "BMS booking|welinc_bms_booking|npm run seed|whatever BMS's booking seed resets"
  "BMS dispatch|welinc_bms_dispatch|npm run seed|whatever BMS's dispatch seed resets"
  "BMS completion|welinc_bms_completion|npm run seed|whatever BMS's completion seed resets"
  "BMS analytics|welinc_bms_analytics|npm run seed|whatever BMS's analytics seed resets"
)

running() {
  [ "$(docker inspect -f '{{.State.Running}}' "$1" 2>/dev/null)" = "true" ]
}

# One count per table, through the database container's own login (values never printed)
count() {
  local db=$1 table=$2 n
  if ! running "$db"; then
    echo "not running"
    return
  fi
  n=$(docker exec "$db" sh -c "psql -U \"\$POSTGRES_USER\" -d \"\$POSTGRES_DB\" -tAc 'select count(*) from $table'" 2>/dev/null | tr -d '[:space:]')
  echo "${n:-no table}"
}

print_counts() {
  echo "Rows today:"
  printf '  %-34s %s\n' "auth users" "$(count welinc_auth_db users)"
  printf '  %-34s %s\n' "VMMS vehicles" "$(count welinc_vmms_db vehicles)"
  printf '  %-34s %s\n' "VMMS maintenance_schedules" "$(count welinc_vmms_db maintenance_schedules)"
  printf '  %-34s %s\n' "VRMS vehicles" "$(count welinc_vrms_db vehicles)"
  printf '  %-34s %s\n' "VRMS repair_tickets" "$(count welinc_vrms_db repair_tickets)"
  printf '  %-34s %s\n' "VRMS attachments" "$(count welinc_vrms_db attachments)"
  printf '  %-34s %s\n' "BMS bookings" "$(count welinc_bms_booking_db bookings)"
}

echo "Environment: $env_name"
echo
echo "Steps, in order:"
i=0
missing=""
for step in "${STEPS[@]}"; do
  IFS='|' read -r name container command wipes <<<"$step"
  i=$((i + 1))
  printf '  %d. %-15s docker exec %s %s\n' "$i" "$name" "$container" "$command"
  printf '     %-15s %s\n' "" "$wipes"
  if ! running "$container"; then
    case " $missing " in *" $container "*) ;; *) missing="$missing $container" ;; esac
  fi
done
echo
print_counts

if [ -n "$missing" ]; then
  echo
  echo "Not running:$missing"
  echo "Start those stacks first (docker compose -f docker-compose.<system>.yml up -d), or the run stops at their step."
fi

if [ "$confirm" != true ]; then
  echo
  echo "Dry run: nothing was changed. Run again with --confirm to reseed."
  exit 0
fi

i=0
for step in "${STEPS[@]}"; do
  IFS='|' read -r name container command _ <<<"$step"
  i=$((i + 1))
  printf '\n== %d/%d %s\n' "$i" "${#STEPS[@]}" "$name"
  docker exec "$container" sh -c "$command"
  status=$?
  if [ "$status" -ne 0 ]; then
    echo >&2
    echo "Stopped at step $i, $name (exit $status). The steps after it did not run." >&2
    echo "Fix it, then run this again: each seed starts from its own cleanup." >&2
    exit 1
  fi
done

echo
echo "All $i steps passed."
print_counts
