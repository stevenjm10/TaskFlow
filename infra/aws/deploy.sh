#!/usr/bin/env bash
# Creates or updates a TaskFlow environment on AWS with taskflow-stack.yaml.
# Run it in AWS CloudShell (already signed in, no access keys needed) or anywhere
# the AWS CLI is configured.
#
#   ./infra/aws/deploy.sh qa   <dockerhub-user>/taskflow:qa
#   ./infra/aws/deploy.sh prod <dockerhub-user>/taskflow:prod
#
# Optional: KEY_NAME=vockey (AWS Academy key pair) and SSH_CIDR=<your-ip>/32 to allow SSH.
#
# The secrets of the environment are generated the first time and kept in
# ~/taskflow-<env>-secrets.env (outside the repository). Later runs reuse them.
set -euo pipefail

ENVIRONMENT="${1:-}"
IMAGE="${2:-}"
if [[ "$ENVIRONMENT" != "qa" && "$ENVIRONMENT" != "prod" ]] || [[ -z "$IMAGE" ]]; then
  echo "Usage: $0 qa|prod <dockerhub-user>/taskflow:<qa|prod>" >&2
  exit 1
fi

STACK="taskflow-$ENVIRONMENT"
TEMPLATE="$(cd "$(dirname "$0")" && pwd)/taskflow-stack.yaml"
REGION="${AWS_REGION:-$(aws configure get region || true)}"
REGION="${REGION:-us-east-1}"
export AWS_REGION="$REGION"

# Default VPC and two default subnets in the zones a and b of the region.
VPC=$(aws ec2 describe-vpcs --filters Name=is-default,Values=true --query 'Vpcs[0].VpcId' --output text)
SUBNETS=$(aws ec2 describe-subnets \
  --filters Name=vpc-id,Values="$VPC" Name=default-for-az,Values=true \
            Name=availability-zone,Values="${REGION}a","${REGION}b" \
  --query 'Subnets[].SubnetId' --output text | tr '\t' ',')
echo "Region $REGION · VPC $VPC · subnets $SUBNETS"

SECRETS_FILE="$HOME/taskflow-$ENVIRONMENT-secrets.env"
if [[ ! -f "$SECRETS_FILE" ]]; then
  umask 077
  {
    echo "DB_PASSWORD=$(openssl rand -hex 16)"
    echo "SEED_ADMIN_PASSWORD=$(openssl rand -hex 8)"
    echo "SEED_MEMBER_PASSWORD=$(openssl rand -hex 8)"
    echo "WEBHOOK_SECRET=$(openssl rand -hex 24)"
    echo "SOAP_API_KEY=$(openssl rand -hex 24)"
    echo "REALTIME_TOKEN_SECRET=$(openssl rand -hex 24)"
  } > "$SECRETS_FILE"
  echo "Secrets generated in $SECRETS_FILE"
fi
# shellcheck disable=SC1090
source "$SECRETS_FILE"

aws cloudformation deploy \
  --stack-name "$STACK" \
  --template-file "$TEMPLATE" \
  --no-fail-on-empty-changeset \
  --parameter-overrides \
    EnvironmentName="$ENVIRONMENT" \
    DockerImage="$IMAGE" \
    VpcId="$VPC" \
    SubnetIds="$SUBNETS" \
    DBPassword="$DB_PASSWORD" \
    SeedAdminPassword="$SEED_ADMIN_PASSWORD" \
    SeedMemberPassword="$SEED_MEMBER_PASSWORD" \
    WebhookSecret="$WEBHOOK_SECRET" \
    SoapApiKey="$SOAP_API_KEY" \
    RealtimeTokenSecret="$REALTIME_TOKEN_SECRET" \
    KeyName="${KEY_NAME:-}" \
    SshCidr="${SSH_CIDR:-}"

aws cloudformation describe-stacks --stack-name "$STACK" --query 'Stacks[0].Outputs' --output table

APP_URL=$(aws cloudformation describe-stacks --stack-name "$STACK" \
  --query "Stacks[0].Outputs[?OutputKey=='AppUrl'].OutputValue | [0]" --output text)
echo "Waiting for $APP_URL/api/health ..."
for _ in $(seq 1 40); do
  if curl -fsS "$APP_URL/api/health"; then
    echo
    echo "TaskFlow $ENVIRONMENT is running: $APP_URL"
    echo "Users: admin@taskflow.local and member@taskflow.local (passwords in $SECRETS_FILE)"
    exit 0
  fi
  sleep 15
done
echo "The health check did not answer yet; check the target group of the load balancer." >&2
exit 1
