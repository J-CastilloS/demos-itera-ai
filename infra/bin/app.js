#!/usr/bin/env node
const cdk = require('aws-cdk-lib');
const { RedshiftStack } = require('../lib/redshift-stack');

const app = new cdk.App();

new RedshiftStack(app, 'RedshiftStack', {
  // Nombre de stack descriptivo y fijo (lo usa el comando de deploy por CLI).
  stackName: 'sandbox-quicksuite-embedded-redshift-stack',
  description: 'Redshift Serverless con datos de prueba para Sandbox QuickSuite Embedded for Web Applications',
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT || '963753594188',
    region: process.env.CDK_DEFAULT_REGION || 'us-east-1'
  },
  // Sin regla de version de bootstrap: el template se despliega directo por CLI.
  synthesizer: new cdk.DefaultStackSynthesizer({ generateBootstrapVersionRule: false })
});

// Tags globales en todos los recursos que soportan etiquetado.
cdk.Tags.of(app).add('proyecto',    'Sandbox QuickSuite Embedded for Web Applications');
cdk.Tags.of(app).add('cliente',     'AWS/Itera');
cdk.Tags.of(app).add('arquitecto',  'Juan Castillo');
cdk.Tags.of(app).add('PM',          'Xiomara Valencia');
cdk.Tags.of(app).add('Aprobador',   'Daniela Guevara');
