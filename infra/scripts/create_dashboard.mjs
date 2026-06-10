/**
 * Crea en QuickSight:
 *   1. Data source  → Redshift Serverless (endpoint publico)
 *   2. Dataset      → tabla sandbox_sales con campos calculados
 *   3. Dashboard    → 6 visualizaciones atractivas sobre ventas
 */
import {
  QuickSightClient,
  CreateDataSourceCommand,
  DescribeDataSourceCommand,
  CreateDataSetCommand,
  CreateAnalysisCommand,
  CreateDashboardCommand,
  DescribeDashboardCommand,
  DeleteDataSourceCommand,
  DeleteDataSetCommand,
  DeleteAnalysisCommand,
  DeleteDashboardCommand
} from '@aws-sdk/client-quicksight';

const ACCOUNT = '963753594188';
const REGION  = 'us-east-1';
const USER_ARN = `arn:aws:quicksight:${REGION}:${ACCOUNT}:user/default/SoporteItera/juan.castillo@iteraprocess.com`;

const DS_ID       = 'sandbox-quicksuite-redshift-source';
const DATASET_ID  = 'sandbox-quicksuite-sales-dataset';
const ANALYSIS_ID = 'sandbox-quicksuite-sales-analysis';
const DASH_ID     = 'sandbox-quicksuite-sales-dashboard';

const RS_HOST = 'sandbox-quicksuite-embedded-workgroup.963753594188.us-east-1.redshift-serverless.amazonaws.com';
const RS_PORT = 5439;
const RS_DB   = 'quicksuite';
const RS_USER = 'quicksuite_admin';
const RS_PASS = process.env.RS_PASS; // pasar via env: RS_PASS=xxx node ...

const client = new QuickSightClient({ region: REGION });
const sleep  = (ms) => new Promise((r) => setTimeout(r, ms));

const perms = [{
  Principal: USER_ARN,
  Actions: [
    'quicksight:DescribeDataSource', 'quicksight:DescribeDataSourcePermissions',
    'quicksight:PassDataSource', 'quicksight:UpdateDataSource',
    'quicksight:DeleteDataSource', 'quicksight:UpdateDataSourcePermissions',
    'quicksight:DescribeDataSet', 'quicksight:DescribeDataSetPermissions',
    'quicksight:PassDataSet', 'quicksight:DescribeIngestion',
    'quicksight:ListIngestions', 'quicksight:UpdateDataSet',
    'quicksight:DeleteDataSet', 'quicksight:CreateIngestion',
    'quicksight:CancelIngestion', 'quicksight:UpdateDataSetPermissions',
    'quicksight:DescribeAnalysis', 'quicksight:DescribeAnalysisPermissions',
    'quicksight:UpdateAnalysis', 'quicksight:DeleteAnalysis',
    'quicksight:UpdateAnalysisPermissions', 'quicksight:RestoreAnalysis',
    'quicksight:DescribeDashboard', 'quicksight:DescribeDashboardPermissions',
    'quicksight:UpdateDashboard', 'quicksight:DeleteDashboard',
    'quicksight:QueryDashboard', 'quicksight:UpdateDashboardPermissions',
    'quicksight:UpdateDashboardPublishedVersion'
  ]
}];

// -----------------------------------------------------------------
// 1. DATA SOURCE
// -----------------------------------------------------------------
async function createDataSource() {
  console.log('Creando data source...');
  try {
    await client.send(new CreateDataSourceCommand({
      AwsAccountId: ACCOUNT,
      DataSourceId: DS_ID,
      Name: 'Sandbox QuickSuite - Redshift Serverless Source',
      Type: 'REDSHIFT',
      DataSourceParameters: {
        RedshiftParameters: {
          Host: RS_HOST,
          Port: RS_PORT,
          Database: RS_DB
        }
      },
      Credentials: {
        CredentialPair: { Username: RS_USER, Password: RS_PASS }
      },
      Permissions: perms.slice(0, 1).map(p => ({
        Principal: p.Principal,
        Actions: p.Actions.filter(a => a.includes('DataSource'))
      })),
      Tags: [
        { Key: 'created_by', Value: 'JuanMa' },
        { Key: 'project', Value: 'Sandbox QuickSuite Embedded for Web Applications' }
      ]
    }));
  } catch (e) {
    if (!e.message?.includes('already exists')) throw e;
    console.log('  (ya existe, continuando)');
  }
  // Esperar CREATION_SUCCESSFUL
  for (;;) {
    await sleep(2000);
    const d = await client.send(new DescribeDataSourceCommand({ AwsAccountId: ACCOUNT, DataSourceId: DS_ID }));
    const s = d.DataSource?.Status;
    console.log('  status:', s);
    if (s === 'CREATION_SUCCESSFUL') { console.log('  Data source listo.'); return; }
    if (s?.includes('FAILED')) throw new Error(`Data source failed: ${s}`);
  }
}

// -----------------------------------------------------------------
// 2. DATASET
// -----------------------------------------------------------------
async function createDataset() {
  console.log('Creando dataset...');
  const dsArn = `arn:aws:quicksight:${REGION}:${ACCOUNT}:datasource/${DS_ID}`;
  try {
    await client.send(new CreateDataSetCommand({
      AwsAccountId: ACCOUNT,
      DataSetId: DATASET_ID,
      Name: 'Sandbox QuickSuite - Sales Dataset',
      ImportMode: 'DIRECT_QUERY',
      PhysicalTableMap: {
        SalesTable: {
          RelationalTable: {
            DataSourceArn: dsArn,
            Schema: 'public',
            Name: 'sandbox_sales',
            InputColumns: [
              { Name: 'order_id',     Type: 'INTEGER' },
              { Name: 'order_date',   Type: 'DATETIME' },
              { Name: 'order_year',   Type: 'INTEGER' },
              { Name: 'order_month',  Type: 'INTEGER' },
              { Name: 'month_name',   Type: 'STRING' },
              { Name: 'region',       Type: 'STRING' },
              { Name: 'category',     Type: 'STRING' },
              { Name: 'product',      Type: 'STRING' },
              { Name: 'segment',      Type: 'STRING' },
              { Name: 'quantity',     Type: 'INTEGER' },
              { Name: 'unit_price',   Type: 'DECIMAL' },
              { Name: 'discount',     Type: 'DECIMAL' },
              { Name: 'sales_amount', Type: 'DECIMAL' },
              { Name: 'profit',       Type: 'DECIMAL' }
            ]
          }
        }
      },
      LogicalTableMap: {
        SalesLogical: {
          Alias: 'Sales',
          Source: { PhysicalTableId: 'SalesTable' },
          DataTransforms: [
            { CastColumnTypeOperation: { ColumnName: 'order_date', NewColumnType: 'DATETIME' } }
          ]
        }
      },
      Permissions: perms.slice(0,1).map(p => ({
        Principal: p.Principal,
        Actions: p.Actions.filter(a => a.includes('DataSet') || a.includes('Ingestion'))
      })),
      Tags: [
        { Key: 'created_by', Value: 'JuanMa' },
        { Key: 'project', Value: 'Sandbox QuickSuite Embedded for Web Applications' }
      ]
    }));
    console.log('  Dataset creado.');
  } catch (e) {
    if (!e.message?.includes('already exists')) throw e;
    console.log('  (ya existe, continuando)');
  }
}

// -----------------------------------------------------------------
// 3. ANALYSIS (sirve de base para el dashboard)
// -----------------------------------------------------------------
async function createAnalysis() {
  console.log('Creando analysis...');
  const dsArn = `arn:aws:quicksight:${REGION}:${ACCOUNT}:dataset/${DATASET_ID}`;

  const fields = (names) => names.map(n => ({ FieldId: n, Column: { DataSetIdentifier: 'Sales', ColumnName: n } }));
  const aggField = (id, col, agg) => ({
    NumericalMeasureField: { FieldId: id, Column: { DataSetIdentifier: 'Sales', ColumnName: col }, AggregationFunction: { SimpleNumericalAggregation: agg } }
  });
  const dimField = (id, col) => ({
    CategoricalDimensionField: { FieldId: id, Column: { DataSetIdentifier: 'Sales', ColumnName: col } }
  });
  const dateDimField = (id, col, gran) => ({
    DateDimensionField: { FieldId: id, Column: { DataSetIdentifier: 'Sales', ColumnName: col }, DateGranularity: gran }
  });

  // Colores de tema moderno oscuro/azul
  const BLUE   = '#2563EB';
  const TEAL   = '#0D9488';
  const PURPLE = '#7C3AED';
  const AMBER  = '#D97706';
  const GREEN  = '#16A34A';
  const palette = [BLUE, TEAL, PURPLE, AMBER, GREEN, '#DC2626'];

  const visuals = [
    // 1. KPI - Total Sales
    {
      KPIVisual: {
        VisualId: 'kpi-total-sales',
        Title: { Visibility: 'VISIBLE', FormatText: { PlainText: 'Total Sales' } },
        ChartConfiguration: {
          FieldWells: {
            Values: [aggField('kpi-sales-val', 'sales_amount', 'SUM')],
            TargetValues: [],
            TrendGroups: [dateDimField('kpi-sales-trend', 'order_date', 'MONTH')]
          },
          KPIOptions: {
            PrimaryValueDisplayType: 'ACTUAL',
            Comparison: { ComparisonMethod: 'DIFFERENCE' },
            PrimaryValueFontConfiguration: { FontSize: { Relative: 'EXTRA_LARGE' } }
          }
        }
      }
    },
    // 2. KPI - Total Profit
    {
      KPIVisual: {
        VisualId: 'kpi-total-profit',
        Title: { Visibility: 'VISIBLE', FormatText: { PlainText: 'Total Profit' } },
        ChartConfiguration: {
          FieldWells: {
            Values: [aggField('kpi-profit-val', 'profit', 'SUM')],
            TargetValues: [],
            TrendGroups: [dateDimField('kpi-profit-trend', 'order_date', 'MONTH')]
          },
          KPIOptions: {
            PrimaryValueDisplayType: 'ACTUAL',
            Comparison: { ComparisonMethod: 'DIFFERENCE' }
          }
        }
      }
    },
    // 3. Line chart - Ventas mensuales
    {
      LineChartVisual: {
        VisualId: 'line-monthly-sales',
        Title: { Visibility: 'VISIBLE', FormatText: { PlainText: 'Monthly Sales & Profit' } },
        ChartConfiguration: {
          FieldWells: {
            LineChartAggregatedFieldWells: {
              Category: [dateDimField('line-date', 'order_date', 'MONTH')],
              Values: [
                aggField('line-sales', 'sales_amount', 'SUM'),
                aggField('line-profit', 'profit', 'SUM')
              ],
              SmallMultiples: []
            }
          },
          Type: 'LINE',
          DataLabels: { Visibility: 'HIDDEN' },
          Legend: { Visibility: 'VISIBLE', Position: 'BOTTOM' },
          XAxisDisplayOptions: { AxisLineVisibility: 'VISIBLE', GridLineVisibility: 'HIDDEN' },
          PrimaryYAxisDisplayOptions: { AxisOptions: { GridLineVisibility: 'VISIBLE' } }
        }
      }
    },
    // 4. Bar chart - Ventas por region
    {
      BarChartVisual: {
        VisualId: 'bar-region-sales',
        Title: { Visibility: 'VISIBLE', FormatText: { PlainText: 'Sales by Region' } },
        ChartConfiguration: {
          FieldWells: {
            BarChartAggregatedFieldWells: {
              Category: [dimField('bar-region', 'region')],
              Values: [aggField('bar-sales-val', 'sales_amount', 'SUM')],
              Colors: [],
              SmallMultiples: []
            }
          },
          Orientation: 'HORIZONTAL',
          BarsArrangement: 'CLUSTERED',
          DataLabels: { Visibility: 'VISIBLE', Position: 'OUTSIDE_END' },
          Legend: { Visibility: 'HIDDEN' },
          CategoryLabelOptions: { Visibility: 'VISIBLE' },
          ValueLabelOptions: { Visibility: 'HIDDEN' }
        }
      }
    },
    // 5. Pie chart - Ventas por categoria
    {
      PieChartVisual: {
        VisualId: 'pie-category',
        Title: { Visibility: 'VISIBLE', FormatText: { PlainText: 'Sales by Category' } },
        ChartConfiguration: {
          FieldWells: {
            PieChartAggregatedFieldWells: {
              Category: [dimField('pie-cat', 'category')],
              Values: [aggField('pie-sales', 'sales_amount', 'SUM')]
            }
          },
          DonutOptions: { ArcOptions: { ArcThickness: 'MEDIUM' } },
          DataLabels: { Visibility: 'VISIBLE', CategoryLabelVisibility: 'VISIBLE', MeasureLabelVisibility: 'VISIBLE' },
          Legend: { Visibility: 'VISIBLE', Position: 'RIGHT' }
        }
      }
    },
    // 6. Stacked bar - Ventas por segmento y categoria
    {
      BarChartVisual: {
        VisualId: 'bar-segment-category',
        Title: { Visibility: 'VISIBLE', FormatText: { PlainText: 'Sales by Segment & Category' } },
        ChartConfiguration: {
          FieldWells: {
            BarChartAggregatedFieldWells: {
              Category: [dimField('bar2-segment', 'segment')],
              Values: [aggField('bar2-sales', 'sales_amount', 'SUM')],
              Colors: [dimField('bar2-cat', 'category')],
              SmallMultiples: []
            }
          },
          Orientation: 'VERTICAL',
          BarsArrangement: 'STACKED',
          DataLabels: { Visibility: 'HIDDEN' },
          Legend: { Visibility: 'VISIBLE', Position: 'BOTTOM' }
        }
      }
    }
  ];

  // Layout: KPIs arriba, graficos abajo
  const layout = {
    Configuration: {
      GridLayout: {
        Elements: [
          { ElementId: 'kpi-total-sales',     ElementType: 'VISUAL', ColumnIndex: 0, ColumnSpan: 18, RowIndex: 0, RowSpan: 6 },
          { ElementId: 'kpi-total-profit',    ElementType: 'VISUAL', ColumnIndex: 18, ColumnSpan: 18, RowIndex: 0, RowSpan: 6 },
          { ElementId: 'line-monthly-sales',  ElementType: 'VISUAL', ColumnIndex: 0, ColumnSpan: 36, RowIndex: 6, RowSpan: 12 },
          { ElementId: 'bar-region-sales',    ElementType: 'VISUAL', ColumnIndex: 0, ColumnSpan: 18, RowIndex: 18, RowSpan: 12 },
          { ElementId: 'pie-category',        ElementType: 'VISUAL', ColumnIndex: 18, ColumnSpan: 18, RowIndex: 18, RowSpan: 12 },
          { ElementId: 'bar-segment-category',ElementType: 'VISUAL', ColumnIndex: 0, ColumnSpan: 36, RowIndex: 30, RowSpan: 12 }
        ],
        CanvasSizeOptions: { ScreenCanvasSizeOptions: { ResizeOption: 'RESPONSIVE' } }
      }
    }
  };

  try {
    await client.send(new CreateAnalysisCommand({
      AwsAccountId: ACCOUNT,
      AnalysisId: ANALYSIS_ID,
      Name: 'Sandbox QuickSuite - Sales Analysis',
      Definition: {
        DataSetIdentifierDeclarations: [{ Identifier: 'Sales', DataSetArn: dsArn }],
        Sheets: [{
          SheetId: 'main-sheet',
          Name: 'Sales Overview',
          Visuals: visuals,
          Layouts: [layout]
        }],
        CalculatedFields: [],
        ParameterDeclarations: [],
        FilterGroups: []
      },
      Permissions: perms.slice(0,1).map(p => ({
        Principal: p.Principal,
        Actions: p.Actions.filter(a => a.includes('Analysis'))
      })),
      Tags: [
        { Key: 'created_by', Value: 'JuanMa' },
        { Key: 'project', Value: 'Sandbox QuickSuite Embedded for Web Applications' }
      ]
    }));
    console.log('  Analysis creado.');
  } catch (e) {
    if (!e.message?.includes('already exists')) throw e;
    console.log('  (ya existe, continuando)');
  }
}

// -----------------------------------------------------------------
// 4. DASHBOARD
// -----------------------------------------------------------------
async function createDashboard() {
  console.log('Creando dashboard...');
  const dsArn = `arn:aws:quicksight:${REGION}:${ACCOUNT}:dataset/${DATASET_ID}`;
  const sourceArn = `arn:aws:quicksight:${REGION}:${ACCOUNT}:analysis/${ANALYSIS_ID}`;

  try {
    await client.send(new CreateDashboardCommand({
      AwsAccountId: ACCOUNT,
      DashboardId: DASH_ID,
      Name: 'Sandbox QuickSuite - Sales Dashboard',
      SourceEntity: {
        SourceTemplate: undefined
      },
      Definition: {
        DataSetIdentifierDeclarations: [{ Identifier: 'Sales', DataSetArn: dsArn }],
        Sheets: (await buildSheetDef()),
        CalculatedFields: [],
        ParameterDeclarations: [],
        FilterGroups: []
      },
      DashboardPublishOptions: {
        AdHocFilteringOption: { AvailabilityStatus: 'ENABLED' },
        ExportToCSVOption: { AvailabilityStatus: 'ENABLED' },
        SheetControlsOption: { VisibilityState: 'EXPANDED' }
      },
      Permissions: [{
        Principal: USER_ARN,
        Actions: [
          'quicksight:DescribeDashboard',
          'quicksight:ListDashboardVersions',
          'quicksight:UpdateDashboardPermissions',
          'quicksight:QueryDashboard',
          'quicksight:UpdateDashboard',
          'quicksight:DeleteDashboard',
          'quicksight:UpdateDashboardPublishedVersion',
          'quicksight:DescribeDashboardPermissions'
        ]
      }],
      Tags: [
        { Key: 'created_by', Value: 'JuanMa' },
        { Key: 'project', Value: 'Sandbox QuickSuite Embedded for Web Applications' }
      ]
    }));
  } catch (e) {
    if (!e.message?.includes('already exists')) throw e;
    console.log('  (ya existe, continuando)');
  }

  for (;;) {
    await sleep(3000);
    const d = await client.send(new DescribeDashboardCommand({ AwsAccountId: ACCOUNT, DashboardId: DASH_ID, VersionNumber: 1 }));
    const s = d.Dashboard?.Version?.Status;
    console.log('  status:', s, d.Dashboard?.Version?.Errors?.map(e => e.Message).join('; ') || '');
    if (s === 'CREATION_SUCCESSFUL') { console.log('  Dashboard listo.'); return; }
    if (s?.includes('FAILED')) throw new Error(`Dashboard failed: ${JSON.stringify(d.Dashboard?.Version?.Errors)}`);
  }
}

// Reutilizamos la misma definicion de sheets del analysis
async function buildSheetDef() {
  const aggField = (id, col, agg) => ({
    NumericalMeasureField: { FieldId: id, Column: { DataSetIdentifier: 'Sales', ColumnName: col }, AggregationFunction: { SimpleNumericalAggregation: agg } }
  });
  const dimField = (id, col) => ({
    CategoricalDimensionField: { FieldId: id, Column: { DataSetIdentifier: 'Sales', ColumnName: col } }
  });
  const dateDimField = (id, col, gran) => ({
    DateDimensionField: { FieldId: id, Column: { DataSetIdentifier: 'Sales', ColumnName: col }, DateGranularity: gran }
  });

  const visuals = [
    {
      KPIVisual: {
        VisualId: 'kpi-total-sales',
        Title: { Visibility: 'VISIBLE', FormatText: { PlainText: 'Total Sales' } },
        ChartConfiguration: {
          FieldWells: { Values: [aggField('kpi-sales-val', 'sales_amount', 'SUM')], TargetValues: [], TrendGroups: [dateDimField('kpi-sales-trend', 'order_date', 'MONTH')] },
          KPIOptions: { PrimaryValueDisplayType: 'ACTUAL', Comparison: { ComparisonMethod: 'DIFFERENCE' } }
        }
      }
    },
    {
      KPIVisual: {
        VisualId: 'kpi-total-profit',
        Title: { Visibility: 'VISIBLE', FormatText: { PlainText: 'Total Profit' } },
        ChartConfiguration: {
          FieldWells: { Values: [aggField('kpi-profit-val', 'profit', 'SUM')], TargetValues: [], TrendGroups: [dateDimField('kpi-profit-trend', 'order_date', 'MONTH')] },
          KPIOptions: { PrimaryValueDisplayType: 'ACTUAL', Comparison: { ComparisonMethod: 'DIFFERENCE' } }
        }
      }
    },
    {
      LineChartVisual: {
        VisualId: 'line-monthly-sales',
        Title: { Visibility: 'VISIBLE', FormatText: { PlainText: 'Monthly Sales & Profit' } },
        ChartConfiguration: {
          FieldWells: { LineChartAggregatedFieldWells: { Category: [dateDimField('line-date', 'order_date', 'MONTH')], Values: [aggField('line-sales', 'sales_amount', 'SUM'), aggField('line-profit', 'profit', 'SUM')], SmallMultiples: [] } },
          Type: 'LINE', DataLabels: { Visibility: 'HIDDEN' }, Legend: { Visibility: 'VISIBLE', Position: 'BOTTOM' }
        }
      }
    },
    {
      BarChartVisual: {
        VisualId: 'bar-region-sales',
        Title: { Visibility: 'VISIBLE', FormatText: { PlainText: 'Sales by Region' } },
        ChartConfiguration: {
          FieldWells: { BarChartAggregatedFieldWells: { Category: [dimField('bar-region', 'region')], Values: [aggField('bar-sales-val', 'sales_amount', 'SUM')], Colors: [], SmallMultiples: [] } },
          Orientation: 'HORIZONTAL', BarsArrangement: 'CLUSTERED', DataLabels: { Visibility: 'VISIBLE', Position: 'OUTSIDE' }, Legend: { Visibility: 'HIDDEN' }
        }
      }
    },
    {
      PieChartVisual: {
        VisualId: 'pie-category',
        Title: { Visibility: 'VISIBLE', FormatText: { PlainText: 'Sales by Category' } },
        ChartConfiguration: {
          FieldWells: { PieChartAggregatedFieldWells: { Category: [dimField('pie-cat', 'category')], Values: [aggField('pie-sales', 'sales_amount', 'SUM')] } },
          DonutOptions: { ArcOptions: { ArcThickness: 'MEDIUM' } }, DataLabels: { Visibility: 'VISIBLE', CategoryLabelVisibility: 'VISIBLE', MeasureLabelVisibility: 'VISIBLE' }, Legend: { Visibility: 'VISIBLE', Position: 'RIGHT' }
        }
      }
    },
    {
      BarChartVisual: {
        VisualId: 'bar-segment-category',
        Title: { Visibility: 'VISIBLE', FormatText: { PlainText: 'Sales by Segment & Category' } },
        ChartConfiguration: {
          FieldWells: { BarChartAggregatedFieldWells: { Category: [dimField('bar2-segment', 'segment')], Values: [aggField('bar2-sales', 'sales_amount', 'SUM')], Colors: [dimField('bar2-cat', 'category')], SmallMultiples: [] } },
          Orientation: 'VERTICAL', BarsArrangement: 'STACKED', DataLabels: { Visibility: 'HIDDEN' }, Legend: { Visibility: 'VISIBLE', Position: 'BOTTOM' }
        }
      }
    }
  ];

  return [{
    SheetId: 'main-sheet',
    Name: 'Sales Overview',
    Visuals: visuals,
    Layouts: [{
      Configuration: {
        GridLayout: {
          Elements: [
            { ElementId: 'kpi-total-sales',      ElementType: 'VISUAL', ColumnIndex: 0,  ColumnSpan: 18, RowIndex: 0,  RowSpan: 6 },
            { ElementId: 'kpi-total-profit',     ElementType: 'VISUAL', ColumnIndex: 18, ColumnSpan: 18, RowIndex: 0,  RowSpan: 6 },
            { ElementId: 'line-monthly-sales',   ElementType: 'VISUAL', ColumnIndex: 0,  ColumnSpan: 36, RowIndex: 6,  RowSpan: 12 },
            { ElementId: 'bar-region-sales',     ElementType: 'VISUAL', ColumnIndex: 0,  ColumnSpan: 18, RowIndex: 18, RowSpan: 12 },
            { ElementId: 'pie-category',         ElementType: 'VISUAL', ColumnIndex: 18, ColumnSpan: 18, RowIndex: 18, RowSpan: 12 },
            { ElementId: 'bar-segment-category', ElementType: 'VISUAL', ColumnIndex: 0,  ColumnSpan: 36, RowIndex: 30, RowSpan: 12 }
          ],
          CanvasSizeOptions: { ScreenCanvasSizeOptions: { ResizeOption: 'RESPONSIVE' } }
        }
      }
    }]
  }];
}

// -----------------------------------------------------------------
// MAIN
// -----------------------------------------------------------------
if (!RS_PASS) {
  console.error('Falta RS_PASS. Usa: RS_PASS=<password> node scripts/create_dashboard.mjs');
  process.exit(1);
}

await createDataSource();
await createDataset();
await createDashboard();

console.log(`\nDashboard ID: ${DASH_ID}`);
console.log(`URL consola: https://${REGION}.quicksight.aws.amazon.com/sn/dashboards/${DASH_ID}`);
console.log(`\nActualiza QS_DASHBOARD_ID en src/front/.env o server.js con: ${DASH_ID}`);
