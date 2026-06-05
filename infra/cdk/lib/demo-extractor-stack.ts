import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import * as path from 'path';

export class DemoExtractorInteligenteStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const bucket = new s3.Bucket(this, 'Bucket', {
      bucketName: `demo-extractor-inteligente-itera-juanma-s3-${this.account}`,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
      cors: [{ allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.POST], allowedOrigins: ['*'], allowedHeaders: ['*'] }],
    });

    const table = new dynamodb.Table(this, 'Table', {
      tableName: 'demo-extractor-inteligente-itera-juanma-dynamodb',
      partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    const fn = new lambda.Function(this, 'Function', {
      functionName: 'demo-extractor-inteligente-itera-juanma-lambda',
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../../lambda'), { exclude: ['node_modules', '*.zip'] }),
      timeout: cdk.Duration.seconds(300),
      memorySize: 1024,
      environment: { BUCKET_NAME: bucket.bucketName, TABLE_NAME: table.tableName },
    });

    bucket.grantReadWrite(fn);
    table.grantReadWriteData(fn);
    fn.addToRolePolicy(new iam.PolicyStatement({
      actions: [
        // Sync APIs (single-page PDFs / images)
        'textract:AnalyzeDocument',
        'textract:DetectDocumentText',
        // Async APIs (multi-page and scanned PDFs via OCR)
        'textract:StartDocumentTextDetection',
        'textract:GetDocumentTextDetection',
        'textract:StartDocumentAnalysis',
        'textract:GetDocumentAnalysis',
        'bedrock:InvokeModel',
        'rekognition:DetectText',
      ],
      resources: ['*'],
    }));

    const url = fn.addFunctionUrl({ authType: lambda.FunctionUrlAuthType.NONE, cors: { allowedOrigins: ['*'] } });

    new cdk.CfnOutput(this, 'ApiUrl', { value: url.url });
  }
}
