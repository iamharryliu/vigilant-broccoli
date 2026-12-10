#!/bin/bash
set -euo pipefail

# Creates or reconciles the GCS bucket holding Terraform state for both roots.
# It lives outside Terraform because the infrastructure root cannot create the
# bucket its own state sits in. Safe to rerun: every setting and the full IAM
# policy are reapplied on each run.

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
source "${SCRIPT_DIR}/../../config.sh"

BUCKET_URL="gs://${TF_STATE_BUCKET}"
NONCURRENT_VERSION_RETENTION_DAYS=90
OPERATOR="${TF_STATE_OPERATOR:-$(gcloud config get-value account 2>/dev/null)}"
CI_SA="github-actions@${GCP_PROJECT}.iam.gserviceaccount.com"
DRIFT_SA="github-actions-tf-drift@${GCP_PROJECT}.iam.gserviceaccount.com"

if [ -z "$OPERATOR" ]; then
  echo "No active gcloud account. Run: pnpm gcp:login (or set TF_STATE_OPERATOR)" >&2
  exit 1
fi

TMP_DIR=$(mktemp -d)
trap 'rm -rf "$TMP_DIR"' EXIT

if gcloud storage buckets describe "$BUCKET_URL" --project="$GCP_PROJECT" > /dev/null 2>&1; then
  echo "Bucket ${BUCKET_URL} exists; reconciling settings..."
else
  echo "Creating ${BUCKET_URL} in ${GCP_REGION}..."
  gcloud storage buckets create "$BUCKET_URL" \
    --project="$GCP_PROJECT" \
    --location="$GCP_REGION" \
    --default-storage-class=STANDARD \
    --uniform-bucket-level-access \
    --public-access-prevention
fi

cat > "${TMP_DIR}/lifecycle.json" <<EOF
{
  "rule": [
    {
      "action": { "type": "Delete" },
      "condition": { "isLive": false, "daysSinceNoncurrentTime": ${NONCURRENT_VERSION_RETENTION_DAYS} }
    }
  ]
}
EOF

gcloud storage buckets update "$BUCKET_URL" \
  --project="$GCP_PROJECT" \
  --uniform-bucket-level-access \
  --public-access-prevention \
  --versioning \
  --lifecycle-file="${TMP_DIR}/lifecycle.json"

# The whole policy is replaced rather than amended: a new bucket's default
# policy gives projectEditor/projectViewer object access, which would extend
# state (and every secret in it) to anything holding roles/editor, such as the
# default compute SA. Project owners keep bucket admin through roles/owner.
cat > "${TMP_DIR}/iam.json" <<EOF
{
  "bindings": [
    { "role": "roles/storage.legacyBucketOwner", "members": ["projectOwner:${GCP_PROJECT}"] },
    { "role": "roles/storage.objectAdmin", "members": ["user:${OPERATOR}"] },
    { "role": "roles/storage.objectUser", "members": ["serviceAccount:${CI_SA}"] },
    { "role": "roles/storage.objectViewer", "members": ["serviceAccount:${DRIFT_SA}"] }
  ]
}
EOF

gcloud storage buckets set-iam-policy "$BUCKET_URL" "${TMP_DIR}/iam.json" \
  --project="$GCP_PROJECT" > /dev/null

echo "✓ ${BUCKET_URL} ready: versioned, noncurrent versions pruned after ${NONCURRENT_VERSION_RETENTION_DAYS} days; objectAdmin ${OPERATOR}, objectUser ${CI_SA}, objectViewer ${DRIFT_SA}"
