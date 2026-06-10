/**
 * Carga una unica tabla desnormalizada (sandbox_sales) en Redshift Serverless
 * usando la Redshift Data API. Pensada para graficar directo en QuickSight.
 * Datos consistentes: sales_amount = quantity * unit_price * (1 - discount) y
 * profit = sales_amount * margen.
 */
import {
  RedshiftDataClient,
  ExecuteStatementCommand,
  DescribeStatementCommand
} from '@aws-sdk/client-redshift-data';

const REGION = process.env.QS_REGION || 'us-east-1';
const WORKGROUP = process.env.RS_WORKGROUP || 'sandbox-quicksuite-embedded-workgroup';
const DATABASE = process.env.RS_DATABASE || 'quicksuite';
const SECRET_ARN =
  process.env.RS_SECRET_ARN ||
  'arn:aws:secretsmanager:us-east-1:963753594188:secret:sandbox-quicksuite-embedded-redshift-admin-UOu2xF';
const ROWS = Number(process.env.RS_ROWS || 10000);

const client = new RedshiftDataClient({ region: REGION });

const statements = [
  ['drop sandbox_sales', 'DROP TABLE IF EXISTS sandbox_sales;'],
  ['drop seq_numbers', 'DROP TABLE IF EXISTS seq_numbers;'],
  ['drop digits', 'DROP TABLE IF EXISTS digits;'],

  // Generador de filas usando solo tablas reales (soportado en nodos de computo).
  ['create digits', 'CREATE TABLE digits (d INTEGER NOT NULL);'],
  ['load digits', 'INSERT INTO digits VALUES (0),(1),(2),(3),(4),(5),(6),(7),(8),(9);'],
  ['create seq_numbers (100,000)',
    `CREATE TABLE seq_numbers AS
     SELECT ROW_NUMBER() OVER (ORDER BY t1.d,t2.d,t3.d,t4.d,t5.d) AS n
     FROM digits t1, digits t2, digits t3, digits t4, digits t5;`],

  // Tabla unica lista para QuickSight.
  ['create sandbox_sales',
    `CREATE TABLE sandbox_sales (
       order_id     INTEGER       NOT NULL,
       order_date   DATE          NOT NULL,
       order_year   INTEGER       NOT NULL,
       order_month  INTEGER       NOT NULL,
       month_name   VARCHAR(12)   NOT NULL,
       region       VARCHAR(20)   NOT NULL,
       category     VARCHAR(20)   NOT NULL,
       product      VARCHAR(40)   NOT NULL,
       segment      VARCHAR(20)   NOT NULL,
       quantity     INTEGER       NOT NULL,
       unit_price   DECIMAL(10,2) NOT NULL,
       discount     DECIMAL(4,2)  NOT NULL,
       sales_amount DECIMAL(12,2) NOT NULL,
       profit       DECIMAL(12,2) NOT NULL
     );`],
  [`load sandbox_sales (${ROWS})`,
    `INSERT INTO sandbox_sales
     SELECT
       n AS order_id,
       order_date,
       EXTRACT(year FROM order_date)::int AS order_year,
       EXTRACT(month FROM order_date)::int AS order_month,
       TRIM(TO_CHAR(order_date, 'Month')) AS month_name,
       region,
       category,
       category || ' Item ' || product_n::varchar AS product,
       segment,
       quantity,
       unit_price,
       discount,
       ROUND(quantity * unit_price * (1 - discount), 2) AS sales_amount,
       ROUND(quantity * unit_price * (1 - discount) * margin, 2) AS profit
     FROM (
       SELECT
         n,
         DATE '2024-01-01' + ((RANDOM() * 730)::int) AS order_date,
         (CASE (RANDOM() * 4)::int
            WHEN 0 THEN 'North' WHEN 1 THEN 'South' WHEN 2 THEN 'East'
            WHEN 3 THEN 'West' ELSE 'Central' END) AS region,
         (CASE (RANDOM() * 2)::int
            WHEN 0 THEN 'Technology' WHEN 1 THEN 'Furniture'
            ELSE 'Office Supplies' END) AS category,
         ((RANDOM() * 9)::int + 1) AS product_n,
         (CASE (RANDOM() * 2)::int
            WHEN 0 THEN 'Consumer' WHEN 1 THEN 'Corporate'
            ELSE 'Home Office' END) AS segment,
         ((RANDOM() * 19)::int + 1) AS quantity,
         ROUND((25 + RANDOM() * 1475)::numeric, 2) AS unit_price,
         ROUND((RANDOM() * 0.3)::numeric, 2) AS discount,
         (0.08 + RANDOM() * 0.27) AS margin
       FROM seq_numbers
       WHERE n <= ${ROWS}
     ) s;`],

  // Limpieza de auxiliares.
  ['drop seq_numbers (cleanup)', 'DROP TABLE IF EXISTS seq_numbers;'],
  ['drop digits (cleanup)', 'DROP TABLE IF EXISTS digits;']
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runStatement(label, sql) {
  const { Id } = await client.send(new ExecuteStatementCommand({
    WorkgroupName: WORKGROUP,
    Database: DATABASE,
    SecretArn: SECRET_ARN,
    Sql: sql
  }));

  for (;;) {
    await sleep(1500);
    const desc = await client.send(new DescribeStatementCommand({ Id }));
    if (desc.Status === 'FINISHED') {
      console.log(`  OK   ${label}`);
      return;
    }
    if (desc.Status === 'FAILED' || desc.Status === 'ABORTED') {
      console.error(`  FAIL ${label}: ${desc.Error}`);
      throw new Error(`Statement failed: ${label}`);
    }
  }
}

(async () => {
  console.log(`Cargando ${ROWS} filas en ${WORKGROUP}/${DATABASE} (tabla sandbox_sales)`);
  for (const [label, sql] of statements) {
    await runStatement(label, sql);
  }
  console.log('Carga completada.');
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
