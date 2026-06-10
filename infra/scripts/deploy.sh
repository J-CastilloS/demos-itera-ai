#!/usr/bin/env bash
# deploy.sh — empaqueta la Lambda, sube a S3 y despliega el stack completo via CloudFormation.
# Sin dependencia del bootstrap CDK roto.
set -euo pipefail

ACCOUNT_ID="963753594188"
REGION="us-east-1"
ASSET_BUCKET="sandbox-quicksuite-embedded-lambda-assets-${ACCOUNT_ID}"
STACK_NAME="sandbox-quicksuite-embedded-redshift-stack"
BACK_DIR="$(cd "$(dirname "$0")/../../src/back" && pwd)"
INFRA_DIR="$(cd "$(dirname "$0")/.." && pwd)"

echo "=== 1/5  Instalando dependencias del Lambda ==="
cd "$BACK_DIR"
npm install --omit=dev --silent

echo "=== 2/5  Empaquetando Lambda (embed-url-lambda.zip) ==="
rm -f /tmp/embed-url-lambda.zip
zip -qr /tmp/embed-url-lambda.zip . --exclude "local.mjs" --exclude "*.md" --exclude ".env*"
echo "       zip: $(du -sh /tmp/embed-url-lambda.zip | cut -f1)"

echo "=== 3/5  Creando bucket de assets (si no existe) ==="
aws s3api head-bucket --bucket "$ASSET_BUCKET" --region "$REGION" 2>/dev/null || \
  aws s3api create-bucket \
    --bucket "$ASSET_BUCKET" \
    --region "$REGION" \
    --output json > /dev/null
aws s3api put-bucket-tagging \
  --bucket "$ASSET_BUCKET" \
  --tagging 'TagSet=[{Key=proyecto,Value=Sandbox QuickSuite Embedded for Web Applications},{Key=cliente,Value=AWS/Itera},{Key=arquitecto,Value=Juan Castillo},{Key=PM,Value=Xiomara Valencia},{Key=Aprobador,Value=Daniela Guevara}]' 2>/dev/null || true

echo "=== 4/5  Subiendo Lambda a S3 ==="
aws s3 cp /tmp/embed-url-lambda.zip \
  "s3://${ASSET_BUCKET}/embed-url-lambda.zip" \
  --region "$REGION"

echo "=== 5/5  Sintetizando y desplegando stack ==="
cd "$INFRA_DIR"
npx cdk synth --quiet

aws cloudformation deploy \
  --template-file cdk.out/RedshiftStack.template.json \
  --stack-name "$STACK_NAME" \
  --capabilities CAPABILITY_NAMED_IAM \
  --region "$REGION" \
  --tags \
    proyecto="Sandbox QuickSuite Embedded for Web Applications" \
    cliente="AWS/Itera" \
    arquitecto="Juan Castillo" \
    PM="Xiomara Valencia" \
    Aprobador="Daniela Guevara"

echo ""
echo "=== Stack desplegado. Outputs: ==="
aws cloudformation describe-stacks \
  --stack-name "$STACK_NAME" \
  --region "$REGION" \
  --query 'Stacks[0].Outputs[].{Key:OutputKey,Value:OutputValue}' \
  --output table
