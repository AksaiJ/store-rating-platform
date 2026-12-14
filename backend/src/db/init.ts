import bcrypt from 'bcryptjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { env } from '../config/env';

/**
 * Initializes the database schema and seeds demo records idempotently.
 */
export async function initializeDatabase(): Promise<void> {
  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true,
  });

  try {
    const schemaPath = path.resolve(__dirname, '../../database/schema.sql');
    let schemaSql = await fs.readFile(schemaPath, 'utf8');
    // Respect configured DB_NAME if different from default
    const dbName = env.db.database.replace(/[^a-zA-Z0-9_]/g, '');
    schemaSql = schemaSql.replace(/`store_rating_db`/g, `\`${dbName}\``);

    await connection.query(schemaSql);
    await seedDemoData(connection, dbName);
  } finally {
    await connection.end();
  }
}

async function seedDemoData(connection: mysql.Connection, dbName: string): Promise<void> {
  await connection.query(`USE \`${dbName}\``);

  const [existingUsers] = await connection.query<mysql.RowDataPacket[]>(
    'SELECT COUNT(*) AS count FROM users'
  );
  if (Number(existingUsers[0]?.count ?? 0) > 0) {
    return;
  }

  const adminHash = await bcrypt.hash('Admin@123', 10);
  const ownerHash = await bcrypt.hash('Owner@123', 10);
  const userHash = await bcrypt.hash('User@1234', 10);

  const [adminRes] = await connection.query<mysql.ResultSetHeader>(
    `INSERT INTO users (name, email, password_hash, address, role) VALUES (?, ?, ?, ?, 'SYSTEM_ADMIN')`,
    [
      'System Administrator Account',
      'admin@roxiler.com',
      adminHash,
      '100 Platform Control Tower, Suite 400, San Francisco, CA 94105',
    ]
  );
  void adminRes;

  const [owner1Res] = await connection.query<mysql.ResultSetHeader>(
    `INSERT INTO users (name, email, password_hash, address, role) VALUES (?, ?, ?, ?, 'STORE_OWNER')`,
    [
      'Alexander Hamilton Store Owner',
      'owner1@roxiler.com',
      ownerHash,
      '245 Market Street, Downtown District, Seattle, WA 98101',
    ]
  );

  const [owner2Res] = await connection.query<mysql.ResultSetHeader>(
    `INSERT INTO users (name, email, password_hash, address, role) VALUES (?, ?, ?, ?, 'STORE_OWNER')`,
    [
      'Catherine Brooks Store Owner',
      'owner2@roxiler.com',
      ownerHash,
      '780 Congress Avenue, Austin, TX 78701',
    ]
  );

  const [user1Res] = await connection.query<mysql.ResultSetHeader>(
    `INSERT INTO users (name, email, password_hash, address, role) VALUES (?, ?, ?, ?, 'NORMAL_USER')`,
    [
      'Benjamin Franklin Customer',
      'user1@roxiler.com',
      userHash,
      '42 Oakwood Terrace, Apartment 3B, Portland, OR 97204',
    ]
  );

  const [user2Res] = await connection.query<mysql.ResultSetHeader>(
    `INSERT INTO users (name, email, password_hash, address, role) VALUES (?, ?, ?, ?, 'NORMAL_USER')`,
    [
      'Eleanor Vance Shopper Account',
      'user2@roxiler.com',
      userHash,
      '915 Maple Boulevard, Denver, CO 80202',
    ]
  );

  const owner1Id = owner1Res.insertId;
  const owner2Id = owner2Res.insertId;
  const user1Id = user1Res.insertId;
  const user2Id = user2Res.insertId;

  const [store1Res] = await connection.query<mysql.ResultSetHeader>(
    `INSERT INTO stores (name, email, address, owner_id) VALUES (?, ?, ?, ?)`,
    [
      'Greenfield Organic Grocers Ltd',
      'contact@greenfieldgrocers.com',
      '245 Market Street, Ground Floor, Seattle, WA 98101',
      owner1Id,
    ]
  );

  const [store2Res] = await connection.query<mysql.ResultSetHeader>(
    `INSERT INTO stores (name, email, address, owner_id) VALUES (?, ?, ?, ?)`,
    [
      'Metro Electronics & Appliances',
      'support@metroelectronics.com',
      '780 Congress Avenue, Tech Plaza, Austin, TX 78701',
      owner2Id,
    ]
  );

  const [store3Res] = await connection.query<mysql.ResultSetHeader>(
    `INSERT INTO stores (name, email, address, owner_id) VALUES (?, ?, ?, ?)`,
    [
      'Summit Specialty Coffee Roasters',
      'hello@summitcoffee.com',
      '118 Pike Place Way, Seattle, WA 98101',
      owner1Id,
    ]
  );

  const [store4Res] = await connection.query<mysql.ResultSetHeader>(
    `INSERT INTO stores (name, email, address, owner_id) VALUES (?, ?, ?, ?)`,
    [
      'Harborview Books & Stationery',
      'info@harborviewbooks.com',
      '550 Embarcadero Center, San Francisco, CA 94111',
      null,
    ]
  );

  const store1Id = store1Res.insertId;
  const store2Id = store2Res.insertId;
  const store3Id = store3Res.insertId;
  void store4Res;

  await connection.query(
    `INSERT INTO ratings (user_id, store_id, rating) VALUES
      (?, ?, 5),
      (?, ?, 4),
      (?, ?, 4),
      (?, ?, 3),
      (?, ?, 5)`,
    [
      user1Id, store1Id,
      user2Id, store1Id,
      user1Id, store2Id,
      user2Id, store2Id,
      user1Id, store3Id,
    ]
  );
}

if (require.main === module) {
  initializeDatabase()
    .then(() => {
      console.log('Database initialized and seeded successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Database initialization failed:', err);
      process.exit(1);
    });
}
