// Runs every .sql file in /migrations once, in name order.
import { readdir, readFile } from 'node:fs/promises';
import mysql from 'mysql2/promise';
import { dbConfig } from '../src/lib/db.js';

export async function migrate() {
  const db = await mysql.createConnection({ ...dbConfig, multipleStatements: true });
  await db.query('CREATE TABLE IF NOT EXISTS schema_migrations (name VARCHAR(100) PRIMARY KEY)');
  const [rows] = await db.query('SELECT name FROM schema_migrations');
  const done = new Set(rows.map((r) => r.name));
  const dir = new URL('../migrations/', import.meta.url);
  for (const file of (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort()) {
    if (done.has(file)) continue;
    await db.query(await readFile(new URL(file, dir), 'utf8'));
    await db.execute('INSERT INTO schema_migrations (name) VALUES (?)', [file]);
    console.log('applied', file);
  }
  await db.end();
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('migrate.js')) await migrate();
