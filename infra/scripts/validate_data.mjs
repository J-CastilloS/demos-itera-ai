import {
  RedshiftDataClient,
  ExecuteStatementCommand,
  DescribeStatementCommand,
  GetStatementResultCommand
} from '@aws-sdk/client-redshift-data';

const client = new RedshiftDataClient({ region: 'us-east-1' });
const OPTS = {
  WorkgroupName: 'sandbox-quicksuite-embedded-workgroup',
  Database: 'quicksuite',
  SecretArn: 'arn:aws:secretsmanager:us-east-1:963753594188:secret:sandbox-quicksuite-embedded-redshift-admin-UOu2xF'
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function query(label, sql) {
  const { Id } = await client.send(new ExecuteStatementCommand({ ...OPTS, Sql: sql }));
  for (;;) {
    await sleep(1000);
    const d = await client.send(new DescribeStatementCommand({ Id }));
    if (d.Status === 'FINISHED') break;
    if (d.Status === 'FAILED' || d.Status === 'ABORTED') throw new Error(d.Error);
  }
  const r = await client.send(new GetStatementResultCommand({ Id }));
  const cols = r.ColumnMetadata.map((c) => c.name);
  const rows = r.Records.map((row) => row.map((c) => Object.values(c)[0]));
  console.log(`\n--- ${label} ---`);
  console.log(cols.join(' | '));
  rows.forEach((row) => console.log(row.join(' | ')));
}

await query('Conteo total y rango de fechas',
  `SELECT COUNT(*) AS total_rows,
          MIN(order_date) AS min_date,
          MAX(order_date) AS max_date,
          COUNT(DISTINCT region) AS regions,
          COUNT(DISTINCT category) AS categories,
          COUNT(DISTINCT segment) AS segments,
          COUNT(DISTINCT product) AS products
   FROM sandbox_sales;`);

await query('Ventas y profit por mes (serie temporal)',
  `SELECT order_year, order_month, month_name,
          COUNT(*) AS orders,
          ROUND(SUM(sales_amount),0) AS total_sales,
          ROUND(SUM(profit),0) AS total_profit,
          ROUND(AVG(sales_amount),0) AS avg_sale
   FROM sandbox_sales
   GROUP BY order_year, order_month, month_name
   ORDER BY order_year, order_month;`);

await query('Ventas por region (grafico de barras / pie)',
  `SELECT region,
          COUNT(*) AS orders,
          ROUND(SUM(sales_amount),0) AS total_sales,
          ROUND(SUM(profit),0) AS total_profit,
          ROUND(100.0 * SUM(profit) / NULLIF(SUM(sales_amount),0), 1) AS margin_pct
   FROM sandbox_sales
   GROUP BY region ORDER BY total_sales DESC;`);

await query('Ventas por categoria y segmento (heat map / stacked bar)',
  `SELECT category, segment,
          COUNT(*) AS orders,
          ROUND(SUM(sales_amount),0) AS total_sales,
          ROUND(SUM(profit),0) AS total_profit
   FROM sandbox_sales
   GROUP BY category, segment
   ORDER BY category, segment;`);

await query('Top 10 productos por ventas (grafico horizontal)',
  `SELECT product,
          COUNT(*) AS orders,
          ROUND(SUM(sales_amount),0) AS total_sales,
          ROUND(SUM(profit),0) AS total_profit
   FROM sandbox_sales
   GROUP BY product ORDER BY total_sales DESC LIMIT 10;`);

await query('Integridad: sales_amount = quantity * unit_price * (1 - discount)',
  `SELECT COUNT(*) AS total,
          SUM(CASE WHEN ABS(sales_amount - ROUND(quantity * unit_price * (1 - discount), 2)) > 0.05
                   THEN 1 ELSE 0 END) AS inconsistent_rows
   FROM sandbox_sales;`);

await query('Nulos en columnas clave',
  `SELECT
     SUM(CASE WHEN order_date IS NULL THEN 1 ELSE 0 END) AS null_dates,
     SUM(CASE WHEN region IS NULL THEN 1 ELSE 0 END) AS null_regions,
     SUM(CASE WHEN sales_amount IS NULL THEN 1 ELSE 0 END) AS null_sales,
     SUM(CASE WHEN profit IS NULL THEN 1 ELSE 0 END) AS null_profits
   FROM sandbox_sales;`);
