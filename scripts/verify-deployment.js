#!/usr/bin/env node

require('dotenv').config();

console.log('🔍 Verificando configuración de deployment...\n');

const checks = {
  'AWS_ACCESS_KEY_ID': process.env.AWS_ACCESS_KEY_ID,
  'AWS_SECRET_ACCESS_KEY': process.env.AWS_SECRET_ACCESS_KEY,
  'AWS_REGION': process.env.AWS_REGION,
  'PORT': process.env.PORT
};

let allGood = true;

for (const [key, value] of Object.entries(checks)) {
  if (value) {
    console.log(`✅ ${key}: Configurado`);
  } else {
    console.log(`❌ ${key}: FALTA`);
    allGood = false;
  }
}

console.log('\n📦 Verificando dependencias...');
const fs = require('fs');
const packageJson = JSON.parse(fs.readFileSync('./package.json', 'utf8'));

const requiredDeps = [
  '@aws-sdk/client-bedrock-runtime',
  'dotenv',
  'express'
];

requiredDeps.forEach(dep => {
  if (packageJson.dependencies[dep]) {
    console.log(`✅ ${dep}: Instalado`);
  } else {
    console.log(`❌ ${dep}: FALTA`);
    allGood = false;
  }
});

console.log('\n📁 Verificando archivos de deployment...');
const requiredFiles = [
  'amplify.yml',
  'buildspec.yml',
  '.github/workflows/deploy.yml',
  'server-simple.js',
  'public/index.html'
];

requiredFiles.forEach(file => {
  if (fs.existsSync(file)) {
    console.log(`✅ ${file}: Existe`);
  } else {
    console.log(`❌ ${file}: FALTA`);
    allGood = false;
  }
});

console.log('\n' + '='.repeat(50));
if (allGood) {
  console.log('✅ Todo listo para deployment!');
  process.exit(0);
} else {
  console.log('❌ Hay problemas que resolver antes del deployment');
  process.exit(1);
}
