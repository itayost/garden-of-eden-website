#!/usr/bin/env bash
# Checks supabase/migrations before a merge, so `supabase db push` in the Migrate
# workflow never meets a bad name, a repeated version or an out-of-order file.
#   scripts/ci/check-migrations.sh            names and repeated versions
#   scripts/ci/check-migrations.sh origin/main  also: every file added since that ref
#                                               is newer than the newest one there
set -euo pipefail

dir="supabase/migrations"
base="${1:-}"
status=0

bad_names="$(ls "$dir" | grep -vE '^([0-9]{14}|0[0-9]{2})_[a-z0-9_]+\.sql$' || true)"
if [ -n "$bad_names" ]; then
  echo "Migration files must be named YYYYMMDDHHMMSS_snake_case.sql:"
  echo "$bad_names"
  status=1
fi

repeated="$(ls "$dir" | sed -E 's/_.*//' | sort | uniq -d)"
if [ -n "$repeated" ]; then
  echo "These migration versions are used by more than one file:"
  echo "$repeated"
  status=1
fi

if [ -n "$base" ]; then
  newest="$(git ls-tree --name-only "$base" "$dir/" | xargs -n1 basename | sed -E 's/_.*//' | sort | tail -n1)"
  added="$(git diff --name-only --diff-filter=A "$base"...HEAD -- "$dir" | xargs -r -n1 basename)"
  for file in $added; do
    version="${file%%_*}"
    if ! [[ "$version" =~ ^[0-9]{14}$ ]]; then
      echo "$file: a new migration needs a 14-digit timestamp version."
      status=1
    elif [[ ! "$version" > "$newest" ]]; then
      echo "$file: its version is not newer than $newest, the newest migration on $base. Rename it with a current timestamp."
      status=1
    fi
  done
fi

if [ "$status" -eq 0 ]; then
  echo "Migration files OK."
fi
exit "$status"
