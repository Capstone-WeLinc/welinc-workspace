#!/usr/bin/env bash
# Reseeds the whole suite in one order (VRMS spec 0032): welinc-auth, VMMS, VRMS's fleet link,
# VRMS, then BMS. Without --confirm it only prints the plan and changes nothing.
#
# Usage (from the workspace root, in Git Bash on Windows or a terminal on Mac):
#   bash scripts/seed-demo.sh local                the plan, with row counts
#   bash scripts/seed-demo.sh local --confirm      runs every step, stops at the first that fails
#   bash scripts/seed-demo.sh staging              the plan and the image each job would run
#   bash scripts/seed-demo.sh staging --confirm    asks you to type staging, then runs each job
#
# Staging runs each step as its Container Apps job (AC-3), on the seed image the system's migrate
# job ran last, so the seed always matches the schema staging is on. It needs az logged in to the
# WeLinc subscription and jq (on the Mac: PATH="$HOME/.local/bin:$PATH"); the steps are in
# infra/RUNBOOK.md, Demo reseed.
#
# Every seed starts from its own cleanup, so running this again after a failure fixes a system
# left half seeded. It never runs on production.
set -u
cd "$(dirname "$0")/.." || exit 1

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
  local | staging) ;;
  prod | production)
    echo "Refused: the demo reseed never runs on production (spec 0032, AC-26)." >&2
    exit 1
    ;;
  *) usage ;;
esac

# What each step wipes, shared by both environments
WIPES_AUTH="upserts the seed people and OAuth clients, replaces the seed history; deletes nothing real"
WIPES_VMMS="wipes every VMMS table its seed owns (trucks, garages, schedules, work orders) and seeds them again"
WIPES_LINK_DRY="nothing: prints the plan and stops if two VRMS rows claim one VMMS record"
WIPES_LINK="links VRMS trucks and garages to VMMS by plate and name, archives the ones VMMS lacks"
WIPES_VRMS="wipes every ticket and what hangs off it (photos too), drivers, mechanics, knowledge and notifications; keeps trucks and garages"
WIPES_BMS="whatever that BMS service's own seed resets"
# Staging only: booking, dispatch and completion start over (BMS spec 0078)
WIPES_BMS_RESET="empties that BMS service's data (keeps price lists and crew) and seeds it again"

# ── Staging: one Container Apps job per step (AC-3, AC-3a, AC-4) ─────────────
# name | job | the migrate job whose image it runs | the command, as a JSON list | what it wipes
STAGING_RG=rg-welinc-staging
# VRMS's AI search data runs after the seed, not inside it: both at once ran the 2 GiB job out of
# memory (2026-12-04). It may fail without failing the reseed; the backend's catch up job fills it in.
STAGING_STEPS=(
  "Auth|auth-seed-staging|auth-migrate-staging|[\"sh\",\"-c\",\"npm run db:deploy && npm run seed && npm run seed:clients\"]|$WIPES_AUTH"
  "VMMS|vmms-seed-staging|vmms-migrate-staging|[\"npm\",\"run\",\"seed\"]|$WIPES_VMMS"
  "Link (dry run)|vrms-seed-staging|vrms-migrate-staging|[\"npm\",\"run\",\"fleet:link\"]|$WIPES_LINK_DRY"
  "Link|vrms-seed-staging|vrms-migrate-staging|[\"npm\",\"run\",\"fleet:link\",\"--\",\"--confirm\"]|$WIPES_LINK"
  "VRMS|vrms-seed-staging|vrms-migrate-staging|[\"sh\",\"-c\",\"GEMINI_API_KEY= npm run seed && (npm run ai:embed-all; true)\"]|$WIPES_VRMS"
  "BMS booking|bms-booking-seed-staging|bms-booking-migrate-staging|[\"npm\",\"run\",\"seed:reset\"]|$WIPES_BMS_RESET"
  "BMS dispatch|bms-dispatch-seed-staging|bms-dispatch-migrate-staging|[\"npm\",\"run\",\"seed:reset\"]|$WIPES_BMS_RESET"
  "BMS completion|bms-completion-seed-staging|bms-completion-migrate-staging|[\"npm\",\"run\",\"seed:reset\"]|$WIPES_BMS_RESET"
  "BMS analytics|bms-analytics-seed-staging|bms-analytics-migrate-staging|[\"npm\",\"run\",\"seed\"]|$WIPES_BMS"
)
# These two run more than one command over a reseed, so they go back to a harmless one at the end,
# even after a failure, and a start by hand never reseeds by surprise. The group seed jobs keep
# npm run seed, their only command (infra/env.bicep). The BMS jobs that run seed:reset go back to
# npm run seed, which only adds, so a start by hand never wipes.
RESET_JOBS="auth-seed-staging vrms-seed-staging"
RESET_COMMAND='["npm","run","env:check"]'
ADD_ONLY_JOBS="bms-booking-seed-staging bms-dispatch-seed-staging bms-completion-seed-staging"
POLL_SECONDS=10
POLL_LIMIT=210 # 35 minutes per step; the jobs themselves stop at 30

job_image() {
  az containerapp job show -g "$STAGING_RG" -n "$1" --query 'properties.template.containers[0].image' -o tsv 2>/dev/null
}

# Sets a job's image and command. Through the resource itself, not `job update --args`: az reads
# an argument like -c or --confirm as one of its own flags. Only the template changes; settings
# and secrets stay as Bicep set them.
set_job() {
  local job=$1 image=$2 cmd=$3 id url state
  id=$(az containerapp job show -g "$STAGING_RG" -n "$job" --query id -o tsv) || return 1
  url="https://management.azure.com$id?api-version=2024-03-01"
  az rest --method get --url "$url" -o json >"$TMP/job.json" || return 1
  jq --arg image "$image" --argjson cmd "$cmd" \
    '{properties: {template: (.properties.template | .containers[0] |= (.image = $image | .command = $cmd | del(.args)))}}' \
    "$TMP/job.json" >"$TMP/patch.json" || return 1
  az rest --method patch --url "$url" --body @"$TMP/patch.json" -o none || return 1
  for _ in $(seq 1 24); do
    state=$(az containerapp job show -g "$STAGING_RG" -n "$job" --query properties.provisioningState -o tsv)
    [ "$state" = Succeeded ] && return 0
    [ "$state" = Failed ] && { echo "The update of $job failed." >&2; return 1; }
    sleep 5
  done
  echo "The update of $job didn't finish in 2 minutes." >&2
  return 1
}

# Starts a job, waits for it, prints its log on failure (or always, with "show")
run_job() {
  local job=$1 show=${2:-} execution status=Running
  execution=$(az containerapp job start -g "$STAGING_RG" -n "$job" --query name -o tsv) || return 1
  echo "Started $execution"
  for _ in $(seq 1 "$POLL_LIMIT"); do
    sleep "$POLL_SECONDS"
    status=$(az containerapp job execution show -g "$STAGING_RG" -n "$job" \
      --job-execution-name "$execution" --query properties.status -o tsv)
    case "$status" in Succeeded | Failed | Stopped | Degraded) break ;; esac
  done
  echo "$job: $status"
  if [ "$status" != Succeeded ] || [ "$show" = show ]; then
    az containerapp job logs show -g "$STAGING_RG" -n "$job" --container "$job" \
      --execution "$execution" --format text --tail 200 2>/dev/null ||
      echo "(The log isn't readable yet: Log Analytics, ContainerAppConsoleLogs_CL, execution $execution.)"
  fi
  [ "$status" = Succeeded ]
}

reset_jobs() {
  local job image
  for job in $TOUCHED; do
    case " $ADD_ONLY_JOBS " in
      *" $job "*)
        if set_job "$job" "$(job_image "$job")" '["npm","run","seed"]'; then
          echo "Reset $job to npm run seed."
        else
          echo "Could not reset $job: set its command back to npm run seed by hand." >&2
        fi
        continue
        ;;
    esac
    case " $RESET_JOBS " in *" $job "*) ;; *) continue ;; esac
    image=$(job_image "$job")
    if set_job "$job" "$image" "$RESET_COMMAND"; then
      echo "Reset $job to npm run env:check."
    else
      echo "Could not reset $job: set its command back to npm run env:check by hand." >&2
    fi
  done
}

run_staging() {
  local name job from cmd wipes image i=0 problems="" answer status
  for tool in az jq; do
    command -v "$tool" >/dev/null 2>&1 ||
      { echo "$tool isn't on PATH (on the Mac: PATH=\"\$HOME/.local/bin:\$PATH\")." >&2; return 1; }
  done
  az account show --query name -o tsv >/dev/null 2>&1 || { echo "az isn't logged in: az login first." >&2; return 1; }

  echo "Environment: staging ($STAGING_RG, subscription $(az account show --query name -o tsv))"
  echo
  echo "Steps, in order (each job runs the seed image its migrate job ran last):"
  for step in "${STAGING_STEPS[@]}"; do
    IFS='|' read -r name job from cmd wipes <<<"$step"
    i=$((i + 1))
    image=$(job_image "$from")
    printf '  %d. %-15s %s: %s\n' "$i" "$name" "$job" "$(jq -r 'join(" ")' <<<"$cmd")"
    printf '     %-15s image %s\n' "" "${image##*/}"
    printf '     %-15s %s\n' "" "$wipes"
    if [ -z "$(job_image "$job")" ]; then
      problems="$problems\n  $job doesn't exist: run apply.sh staging --domains first (spec 0032 AC-4)"
    fi
    case "$image" in
      "") problems="$problems\n  $from doesn't exist, so $job has no image to run" ;;
      *k8se/quickstart*) problems="$problems\n  $from still runs the placeholder: deploy that repo to development first" ;;
    esac
  done
  echo
  echo "No row counts on staging: there is no read only database role there."

  if [ -n "$problems" ]; then
    echo
    printf 'Not ready:%b\n' "$problems"
    echo "Nothing was changed."
    return 1
  fi

  if [ "$confirm" != true ]; then
    echo
    echo "Dry run: nothing was changed. Run again with --confirm to reseed staging."
    return 0
  fi

  echo
  printf 'This wipes the staging demo data above. Type staging to go on: '
  read -r answer
  if [ "$answer" != staging ]; then
    echo "Aborted: nothing was changed."
    return 1
  fi

  TMP=$(mktemp -d)
  TOUCHED=""
  trap 'reset_jobs; rm -rf "$TMP"' EXIT

  i=0
  for step in "${STAGING_STEPS[@]}"; do
    IFS='|' read -r name job from cmd _ <<<"$step"
    i=$((i + 1))
    printf '\n== %d/%d %s\n' "$i" "${#STAGING_STEPS[@]}" "$name"
    case " $TOUCHED " in *" $job "*) ;; *) TOUCHED="$TOUCHED $job" ;; esac
    status=0
    set_job "$job" "$(job_image "$from")" "$cmd" || status=$?
    if [ "$status" -eq 0 ]; then
      # The dry run's plan is worth reading even when it passes
      if [ "$name" = "Link (dry run)" ]; then run_job "$job" show || status=$?; else run_job "$job" || status=$?; fi
    fi
    if [ "$status" -ne 0 ]; then
      echo >&2
      echo "Stopped at step $i, $name (exit $status). The steps after it did not run." >&2
      echo "Fix it, then run this again: each seed starts from its own cleanup." >&2
      return 1
    fi
  done

  echo
  echo "All $i steps passed. Temporary access and the web sessions in the auth seed run out within hours, so reseed on the demo morning (spec 0032 AC-19, AC-21)."
}

if [ "$env_name" = staging ]; then
  run_staging
  exit $?
fi

# ── The steps, in order (spec 0032, Run steps) ────────────────────────────────
# name | container | command | what it wipes
STEPS=(
  "Auth|welinc_auth_service|npm run db:deploy && npm run seed && npm run seed:clients|$WIPES_AUTH"
  "VMMS|welinc_vmms_backend|npm run seed|$WIPES_VMMS"
  "Link (dry run)|welinc_vrms_backend|npm run fleet:link|$WIPES_LINK_DRY"
  "Link|welinc_vrms_backend|npm run fleet:link -- --confirm|$WIPES_LINK"
  "VRMS|welinc_vrms_backend|npm run seed|$WIPES_VRMS"
  "BMS booking|welinc_bms_booking|npm run seed|$WIPES_BMS"
  "BMS dispatch|welinc_bms_dispatch|npm run seed|$WIPES_BMS"
  "BMS completion|welinc_bms_completion|npm run seed|$WIPES_BMS"
  "BMS analytics|welinc_bms_analytics|npm run seed|$WIPES_BMS"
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
