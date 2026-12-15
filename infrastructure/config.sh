#!/bin/bash

export GCP_PROJECT="vigilant-broccoli"
export GCP_REGION="us-central1"
export GCP_ZONE="us-central1-a"
# Must match the backend "gcs" blocks in infrastructure/terraform{,/vault}/main.tf.
export TF_STATE_BUCKET="vigilant-broccoli-tf-state"

export GITHUB_OWNER="iamharryliu"
export GITHUB_REPO="vigilant-broccoli"

export VM_NAME="vb-free-vm"
export VM_IMAGE_FAMILY="vb-vm"

export VAULT_KV_PATH="kv"
export VAULT_JWT_ISSUER="https://token.actions.githubusercontent.com"
