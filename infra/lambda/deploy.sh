#!/bin/bash

echo "🧹 Limpiando node_modules anteriores..."
cd "$(dirname "$0")"
rm -rf node_modules package-lock.json

echo "📦 Instalando dependencias..."
npm install

echo "📦 Empaquetando Lambda..."
zip -r function.zip index.mjs package.json package-lock.json node_modules/ -x "*.git*" -x "*.DS_Store"

echo "🚀 Desplegando a AWS Lambda..."
aws lambda update-function-code \
  --function-name demo-extractor-inteligente-itera-juanma-lambda \
  --zip-file fileb://function.zip \
  --region us-east-1

echo "✅ Lambda actualizada!"
echo "⏳ Esperando a que la función esté lista..."
aws lambda wait function-updated \
  --function-name demo-extractor-inteligente-itera-juanma-lambda \
  --region us-east-1

echo "✨ Despliegue completado!"
