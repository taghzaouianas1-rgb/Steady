import mysql from 'mysql2/promise';

export const dbConfig = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  timezone: 'Z',        // DATETIME values are UTC
  dateStrings: ['DATE'], // keep local dates as 'YYYY-MM-DD' strings
  decimalNumbers: true,
  // MySQL 8 login without TLS: acceptable only for a database on this computer.
  allowPublicKeyRetrieval: ['127.0.0.1', 'localhost'].includes(process.env.DB_HOST),
};

export const pool = mysql.createPool({ ...dbConfig, connectionLimit: 10 });

// Always use ? placeholders: values are never concatenated into SQL.
export async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

export async function transaction(work) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const run = async (sql, params = []) => (await conn.execute(sql, params))[0];
    const result = await work(run);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}
