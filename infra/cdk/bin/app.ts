#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { DemoExtractorInteligenteStack } from '../lib/demo-extractor-stack';

const app = new cdk.App();

new DemoExtractorInteligenteStack(app, 'DemoExtractorInteligenteStack', {
  env: { 
    account: process.env.CDK_DEFAULT_ACCOUNT, 
    region: 'us-east-1' 
  },
  description: 'Demo Extractor Inteligente - Sistema de Procesamiento Inteligente de Facturas',
  tags: {
    Project: 'DemoExtractorInteligente',
    Creator: 'JuanMa',
    by: 'JuanMa',
    Purpose: 'Demo de extracción inteligente de facturas con IA'
  }
});
