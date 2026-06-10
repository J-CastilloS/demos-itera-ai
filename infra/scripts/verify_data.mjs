import {
  RedshiftDataClient,
  ExecuteStatementCommand,
  DescribeStatementCommand,
  GetStatementResultCommand
} from '@aws-sdk/client-redshift-data';

const client = new RedshiftDataClient({ region: 'us-east-1' });
const WORKGROUP = 'sandbox-quicksuite-embedded-workgroup';
const DATABASE = 'quicksuite';
const SECRET_ARN = 'arn:aws:secretsmanager:us-east-1:963753594188:secret:sandbox-quicksuite-embedded-redshift-admin-UOu2xF';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function query(sql) {
  const { Id } = await client.send(new ExecuteStatementCommand({
    WorkgroupName: WORKGROUP, Database: DATABASE, SecretArn: SECRET_ARN, Sql: sql
  }));
  for (;;) {
    await sleep(1000);
    const d = await client.send(new DescribeStatementCommand({ Id }));
    if (d.Status === 'FINISHED') break;
    if (d.Status === 'FAILED' || d.Status === 'ABORTED') throw new Error(d.Error);
  }
  const r = await client.send(new GetStatementResultCommand({ Id }));
  return r.Records.map((row) => row.map((c) => Object.values(c)[0]));
}

console.log('Total filas:', (await query('SELECT COUNT(*) FROM sandbox_sales;'))[0][0]);
console.log('\nVentas por region:');
for (const r of await query(
  'SELECT region, COUNT(*) AS pedidos, ROUND(SUM(sales_amount),0) AS ventas FROM sandbox_sales GROUP BY region ORDER BY ventas DESC;'
)) console.log('  ', r.join(' | '));
console.log('\nVentas por categoria:');
for (const r of await query(
  'SELECT category, ROUND(SUM(sales_amount),0) AS ventas, ROUND(SUM(profit),0) AS profit FROM sandbox_sales GROUP BY category ORDER BY ventas DESC;'
)) console.log('  ', r.join(' | '));
console.log('\nMuestra (5 filas):');
for (const r of await query(
  'SELECT order_date, region, category, product, quantity, unit_price, discount, sales_amount, profit FROM sandbox_sales ORDER BY order_id LIMIT 5;'
)) console.log('  ', r.join(' | '));
