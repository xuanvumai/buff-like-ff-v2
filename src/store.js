import fs from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const { Pool } = pg;
const DATA_FILE = process.env.DATA_FILE || path.resolve("data.json");
let pool = null;
let memory = { requests: [], users: {} };

export async function initStore() {
  if (process.env.DATABASE_URL) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_SSL === "false" ? false : { rejectUnauthorized: false }
    });
    await pool.query(`
      CREATE TABLE IF NOT EXISTS like_requests (
        id BIGSERIAL PRIMARY KEY,
        user_id TEXT NOT NULL,
        username TEXT,
        uid TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        result TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS bot_users (
        user_id TEXT PRIMARY KEY,
        username TEXT,
        first_name TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    console.log("Storage: PostgreSQL");
  } else {
    try {
      memory = JSON.parse(await fs.readFile(DATA_FILE, "utf8"));
    } catch {
      await saveFile();
    }
    console.log("Storage: local JSON (data may be lost on ephemeral hosting)");
  }
}

async function saveFile() {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(memory, null, 2));
}

export async function registerUser(from) {
  if (!from) return;
  if (pool) {
    await pool.query(
      `INSERT INTO bot_users(user_id, username, first_name)
       VALUES($1,$2,$3)
       ON CONFLICT(user_id) DO UPDATE SET username=EXCLUDED.username, first_name=EXCLUDED.first_name`,
      [String(from.id), from.username || null, from.first_name || null]
    );
  } else {
    memory.users[String(from.id)] = {
      username: from.username || null,
      first_name: from.first_name || null
    };
    await saveFile();
  }
}

export async function createRequest({ userId, username, uid }) {
  if (pool) {
    const { rows } = await pool.query(
      `INSERT INTO like_requests(user_id, username, uid)
       VALUES($1,$2,$3) RETURNING id, status, created_at`,
      [String(userId), username || null, uid]
    );
    return rows[0];
  }
  const item = {
    id: Date.now(),
    user_id: String(userId),
    username: username || null,
    uid,
    status: "pending",
    result: "Chưa kết nối API like được cấp phép.",
    created_at: new Date().toISOString()
  };
  memory.requests.unshift(item);
  await saveFile();
  return item;
}

export async function getUserHistory(userId, limit = 10) {
  if (pool) {
    const { rows } = await pool.query(
      `SELECT id, uid, status, result, created_at FROM like_requests
       WHERE user_id=$1 ORDER BY created_at DESC LIMIT $2`,
      [String(userId), limit]
    );
    return rows;
  }
  return memory.requests.filter(x => x.user_id === String(userId)).slice(0, limit);
}

export async function getStats() {
  if (pool) {
    const { rows } = await pool.query(`
      SELECT COUNT(*)::int AS requests,
             COUNT(*) FILTER (WHERE status='pending')::int AS pending,
             COUNT(DISTINCT user_id)::int AS users
      FROM like_requests
    `);
    return rows[0];
  }
  return {
    requests: memory.requests.length,
    pending: memory.requests.filter(x => x.status === "pending").length,
    users: Object.keys(memory.users).length
  };
}

export async function getTopUsers(limit = 10) {
  if (pool) {
    const { rows } = await pool.query(`
      SELECT user_id, COUNT(*)::int AS total
      FROM like_requests GROUP BY user_id ORDER BY total DESC LIMIT $1
    `, [limit]);
    return rows;
  }
  const counts = {};
  for (const r of memory.requests) counts[r.user_id] = (counts[r.user_id] || 0) + 1;
  return Object.entries(counts).sort((a,b) => b[1]-a[1]).slice(0, limit)
    .map(([user_id, total]) => ({ user_id, total }));
}
