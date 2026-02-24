#!/bin/bash

# Install dependencies
npm install

# Create deployment package
zip -r function.zip index.js node_modules package.json

# Deploy to Lambda (update FUNCTION_NAME)
aws lambda update-function-code \
  --function-name video-detection \
  --zip-file fileb://function.zip \
  --region us-east-1

echo "Lambda function deployed!"
