const { Stack, CfnOutput, Duration } = require('aws-cdk-lib');
const ec2 = require('aws-cdk-lib/aws-ec2');
const iam = require('aws-cdk-lib/aws-iam');
const lambda = require('aws-cdk-lib/aws-lambda');
const apigw = require('aws-cdk-lib/aws-apigatewayv2');
const apigwIntegrations = require('aws-cdk-lib/aws-apigatewayv2-integrations');
const secretsmanager = require('aws-cdk-lib/aws-secretsmanager');
const redshiftserverless = require('aws-cdk-lib/aws-redshiftserverless');
const amplify = require('aws-cdk-lib/aws-amplify');

const ACCOUNT_ID = '963753594188';
const REGION     = 'us-east-1';

// QuickSight public IP range para us-east-1 (acceso QuickSight -> Redshift).
const QUICKSIGHT_US_EAST_1_CIDR = '52.23.63.224/27';

class RedshiftStack extends Stack {
  constructor(scope, id, props) {
    super(scope, id, props);

    // -----------------------------------------------------------------
    // VPC (requerida por Redshift Serverless).
    // -----------------------------------------------------------------
    const vpc = new ec2.Vpc(this, 'Vpc', {
      vpcName: 'sandbox-quicksuite-embedded-vpc',
      maxAzs: 3,
      natGateways: 0,
      subnetConfiguration: [
        {
          name: 'sandbox-quicksuite-embedded-public-subnet',
          subnetType: ec2.SubnetType.PUBLIC,
          cidrMask: 24
        }
      ]
    });

    const redshiftSg = new ec2.SecurityGroup(this, 'RedshiftSg', {
      vpc,
      securityGroupName: 'sandbox-quicksuite-embedded-redshift-sg',
      description: 'Permite a QuickSight (us-east-1) conectar a Redshift Serverless en el puerto 5439',
      allowAllOutbound: true
    });
    redshiftSg.addIngressRule(
      ec2.Peer.ipv4(QUICKSIGHT_US_EAST_1_CIDR),
      ec2.Port.tcp(5439),
      'QuickSight us-east-1 a Redshift Serverless'
    );

    // -----------------------------------------------------------------
    // Secrets Manager — credenciales admin de Redshift.
    // -----------------------------------------------------------------
    const adminSecret = new secretsmanager.Secret(this, 'RedshiftAdminSecret', {
      secretName: 'sandbox-quicksuite-embedded-redshift-admin',
      description: 'Credenciales admin del namespace Redshift Serverless de Sandbox QuickSuite Embedded',
      generateSecretString: {
        secretStringTemplate: JSON.stringify({ username: 'quicksuite_admin' }),
        generateStringKey: 'password',
        excludePunctuation: true,
        passwordLength: 24
      }
    });

    // Rol Redshift Serverless.
    const redshiftRole = new iam.Role(this, 'RedshiftRole', {
      roleName: 'sandbox-quicksuite-embedded-redshift-role',
      assumedBy: new iam.ServicePrincipal('redshift.amazonaws.com'),
      description: 'Rol del namespace Redshift Serverless de Sandbox QuickSuite Embedded',
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('AmazonS3ReadOnlyAccess')
      ]
    });

    // -----------------------------------------------------------------
    // Redshift Serverless: namespace + workgroup.
    // -----------------------------------------------------------------
    const namespace = new redshiftserverless.CfnNamespace(this, 'Namespace', {
      namespaceName: 'sandbox-quicksuite-embedded-namespace',
      adminUsername: 'quicksuite_admin',
      adminUserPassword: adminSecret.secretValueFromJson('password').unsafeUnwrap(),
      dbName: 'quicksuite',
      defaultIamRoleArn: redshiftRole.roleArn,
      iamRoles: [redshiftRole.roleArn]
    });

    const workgroup = new redshiftserverless.CfnWorkgroup(this, 'Workgroup', {
      workgroupName: 'sandbox-quicksuite-embedded-workgroup',
      namespaceName: 'sandbox-quicksuite-embedded-namespace',
      baseCapacity: 8,
      publiclyAccessible: true,
      subnetIds: vpc.publicSubnets.map((s) => s.subnetId),
      securityGroupIds: [redshiftSg.securityGroupId]
    });
    workgroup.addDependency(namespace);

    // -----------------------------------------------------------------
    // IAM role para la Lambda de embedding (QuickSight GenerateEmbedUrl).
    // -----------------------------------------------------------------
    const embedLambdaRole = new iam.Role(this, 'EmbedLambdaRole', {
      roleName: 'sandbox-quicksuite-embedded-embed-lambda-role',
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      description: 'Rol de ejecucion de la Lambda que genera URLs de embedding de QuickSight',
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole')
      ]
    });

    embedLambdaRole.addToPolicy(new iam.PolicyStatement({
      sid: 'AllowQuickSightEmbedUrl',
      actions: [
        'quicksight:GenerateEmbedUrlForRegisteredUser',
        'quicksight:DescribeDashboard'
      ],
      resources: ['*']
    }));

    // -----------------------------------------------------------------
    // Lambda — genera la URL de embedding de QuickSight.
    // Codigo subido a S3 por el script de deploy (sin bootstrap CDK).
    // -----------------------------------------------------------------
    const embedLambda = new lambda.Function(this, 'EmbedUrlLambda', {
      functionName: 'sandbox-quicksuite-embedded-embed-url-lambda',
      description: 'Genera la URL de embedding de QuickSight para el dashboard de Sandbox QuickSuite (registered user)',
      runtime: lambda.Runtime.NODEJS_20_X,
      handler: 'handler.handler',
      code: lambda.Code.fromBucket(
        require('aws-cdk-lib/aws-s3').Bucket.fromBucketName(
          this,
          'LambdaAssetBucket',
          `sandbox-quicksuite-embedded-lambda-assets-${ACCOUNT_ID}`
        ),
        'embed-url-lambda.zip'
      ),
      role: embedLambdaRole,
      timeout: Duration.seconds(30),
      memorySize: 256,
      environment: {
        QS_ACCOUNT_ID:      ACCOUNT_ID,
        QS_REGION:          REGION,
        QS_DASHBOARD_ID:    'sandbox-quicksuite-sales-dashboard',
        QS_USER_ARN:        `arn:aws:quicksight:${REGION}:${ACCOUNT_ID}:user/default/SoporteItera/juan.castillo@iteraprocess.com`,
        // QS_ALLOWED_DOMAINS se actualiza post-deploy con el dominio de Amplify.
        QS_ALLOWED_DOMAINS: 'https://main.AMPLIFY_DOMAIN_PLACEHOLDER.amplifyapp.com'
      }
    });

    // -----------------------------------------------------------------
    // API Gateway HTTP API — expone /embed-url con CORS abierto
    // (se restringe al dominio de Amplify una vez conocido).
    // -----------------------------------------------------------------
    const httpApi = new apigw.HttpApi(this, 'EmbedUrlApi', {
      apiName: 'sandbox-quicksuite-embedded-embed-url-api',
      description: 'API HTTP que expone el endpoint de generacion de embed URL de QuickSight para Sandbox QuickSuite',
      corsPreflight: {
        allowOrigins: ['*'],
        allowMethods: [apigw.CorsHttpMethod.GET, apigw.CorsHttpMethod.OPTIONS],
        allowHeaders: ['Content-Type', 'Authorization']
      }
    });

    httpApi.addRoutes({
      path: '/embed-url',
      methods: [apigw.HttpMethod.GET],
      integration: new apigwIntegrations.HttpLambdaIntegration(
        'sandbox-quicksuite-embedded-embed-url-integration',
        embedLambda
      )
    });

    // -----------------------------------------------------------------
    // Amplify app — sirve el front estatico (src/front/public/).
    // -----------------------------------------------------------------
    const amplifyApp = new amplify.CfnApp(this, 'AmplifyApp', {
      name: 'sandbox-quicksuite-embedded-webapp',
      description: 'Frontend estatico de Sandbox QuickSuite Embedded for Web Applications',
      environmentVariables: [
        { name: 'API_BASE_URL', value: httpApi.apiEndpoint }
      ]
    });

    const amplifyBranch = new amplify.CfnBranch(this, 'AmplifyMainBranch', {
      appId: amplifyApp.attrAppId,
      branchName: 'main',
      stage: 'PRODUCTION',
      enableAutoBuild: false,
      environmentVariables: [
        { name: 'API_BASE_URL', value: httpApi.apiEndpoint }
      ]
    });
    amplifyBranch.addDependency(amplifyApp);

    // -----------------------------------------------------------------
    // Outputs.
    // -----------------------------------------------------------------
    new CfnOutput(this, 'VpcId',             { value: vpc.vpcId });
    new CfnOutput(this, 'WorkgroupName',     { value: workgroup.workgroupName });
    new CfnOutput(this, 'NamespaceName',     { value: namespace.namespaceName });
    new CfnOutput(this, 'DatabaseName',      { value: 'quicksuite' });
    new CfnOutput(this, 'AdminSecretArn',    { value: adminSecret.secretArn });
    new CfnOutput(this, 'RedshiftRoleArn',   { value: redshiftRole.roleArn });
    new CfnOutput(this, 'SecurityGroupId',   { value: redshiftSg.securityGroupId });
    new CfnOutput(this, 'EmbedLambdaName',   { value: embedLambda.functionName });
    new CfnOutput(this, 'EmbedLambdaArn',    { value: embedLambda.functionArn });
    new CfnOutput(this, 'ApiEndpoint',       { value: httpApi.apiEndpoint });
    new CfnOutput(this, 'EmbedUrlEndpoint',  { value: `${httpApi.apiEndpoint}/embed-url` });
    new CfnOutput(this, 'AmplifyAppId',      { value: amplifyApp.attrAppId });
    new CfnOutput(this, 'AmplifyDomain',     { value: amplifyApp.attrDefaultDomain });
  }
}

module.exports = { RedshiftStack };
