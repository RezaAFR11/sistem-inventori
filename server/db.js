import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.join(__dirname, "data");
const dbPath = path.join(dataDir, "inventory.sqlite");

fs.mkdirSync(dataDir, { recursive: true });

const database = new Database(dbPath);
database.pragma("journal_mode = WAL");

export function run(sql, params = []) {
  const result = database.prepare(sql).run(...params);

  return {
    id: Number(result.lastInsertRowid || 0),
    changes: result.changes
  };
}

export function get(sql, params = []) {
  return database.prepare(sql).get(...params);
}

export function all(sql, params = []) {
  return database.prepare(sql).all(...params);
}

export async function initDatabase() {
  await run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      display_name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS inventories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 0,
      incoming_quantity INTEGER NOT NULL DEFAULT 0,
      unit_price INTEGER NOT NULL DEFAULT 0,
      unit TEXT NOT NULL DEFAULT 'pcs',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const inventoryColumns = await all("PRAGMA table_info(inventories)");
  const hasUnitPrice = inventoryColumns.some((column) => column.name === "unit_price");

  if (!hasUnitPrice) {
    await run("ALTER TABLE inventories ADD COLUMN unit_price INTEGER NOT NULL DEFAULT 0");
  }

  const user = await get("SELECT id FROM users WHERE username = ?", ["admin"]);
  if (!user) {
    await run(
      "INSERT INTO users (username, password, display_name) VALUES (?, ?, ?)",
      ["admin", "admin123", "Administrator"]
    );
  }
}

export async function findUser(username, password) {
  return get(
    "SELECT id, username, display_name AS displayName FROM users WHERE username = ? AND password = ?",
    [username, password]
  );
}

export async function listInventories() {
  return all(
    `SELECT
      id,
      name,
      category,
      quantity,
      incoming_quantity AS incomingQuantity,
      unit_price AS unitPrice,
      quantity * unit_price AS totalPrice,
      unit,
      created_at AS createdAt,
      updated_at AS updatedAt
    FROM inventories
    ORDER BY updated_at DESC, id DESC`
  );
}

export async function getInventoryById(id) {
  return get("SELECT id FROM inventories WHERE id = ?", [id]);
}

export async function createInventory(item) {
  const result = await run(
    `INSERT INTO inventories
      (name, category, quantity, incoming_quantity, unit_price, unit, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
    [
      item.name,
      item.category,
      item.quantity,
      item.incomingQuantity,
      item.unitPrice,
      item.unit
    ]
  );

  return getInventoryDetail(result.id);
}

export async function updateInventory(id, item) {
  await run(
    `UPDATE inventories
    SET name = ?,
      category = ?,
      quantity = ?,
      incoming_quantity = ?,
      unit_price = ?,
      unit = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?`,
    [
      item.name,
      item.category,
      item.quantity,
      item.incomingQuantity,
      item.unitPrice,
      item.unit,
      id
    ]
  );

  return getInventoryDetail(id);
}

export async function deleteInventory(id) {
  return run("DELETE FROM inventories WHERE id = ?", [id]);
}

export async function getInventoryDetail(id) {
  return get(
    `SELECT
      id,
      name,
      category,
      quantity,
      incoming_quantity AS incomingQuantity,
      unit_price AS unitPrice,
      quantity * unit_price AS totalPrice,
      unit,
      created_at AS createdAt,
      updated_at AS updatedAt
    FROM inventories
    WHERE id = ?`,
    [id]
  );
}

export async function getStats() {
  const stats = await get(`
    SELECT
      COUNT(*) AS itemTypes,
      COALESCE(SUM(quantity), 0) AS totalItems,
      COALESCE(SUM(quantity * unit_price), 0) AS totalInventoryValue
    FROM inventories
  `);

  return stats;
}
