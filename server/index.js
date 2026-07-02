import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createInventory,
  deleteInventory,
  findUser,
  getInventoryById,
  getStats,
  initDatabase,
  listInventories,
  updateInventory
} from "./db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const isProduction =
  process.env.NODE_ENV === "production" || process.argv.includes("--production");
const port = Number(process.env.PORT || 3000);

const app = express();
app.use(express.json());

function normalizeItem(input) {
  const name = String(input.name || "").trim();
  const category = String(input.category || "").trim();
  const unit = String(input.unit || "pcs").trim() || "pcs";
  const quantity = Number.parseInt(input.quantity, 10);
  const unitPrice = Number.parseInt(input.unitPrice, 10);
  const rawIncoming =
    input.incomingQuantity === undefined || input.incomingQuantity === ""
      ? quantity
      : Number.parseInt(input.incomingQuantity, 10);

  return {
    name,
    category,
    unit,
    quantity: Number.isFinite(quantity) ? quantity : Number.NaN,
    unitPrice: Number.isFinite(unitPrice) ? unitPrice : Number.NaN,
    incomingQuantity: Number.isFinite(rawIncoming) ? rawIncoming : Number.NaN
  };
}

function validateItem(item) {
  if (!item.name) {
    return "Nama barang wajib diisi.";
  }

  if (!item.category) {
    return "Jenis barang wajib diisi.";
  }

  if (!Number.isInteger(item.quantity) || item.quantity < 0) {
    return "Jumlah barang harus berupa angka 0 atau lebih.";
  }

  if (!Number.isInteger(item.unitPrice) || item.unitPrice < 0) {
    return "Harga satuan harus berupa angka 0 atau lebih.";
  }

  if (!Number.isInteger(item.incomingQuantity) || item.incomingQuantity < 0) {
    return "Barang masuk harus berupa angka 0 atau lebih.";
  }

  return null;
}

app.post("/api/login", async (req, res, next) => {
  try {
    const username = String(req.body.username || "").trim();
    const password = String(req.body.password || "");

    if (!username || !password) {
      res.status(400).json({ message: "Username dan password wajib diisi." });
      return;
    }

    const user = await findUser(username, password);
    if (!user) {
      res.status(401).json({ message: "Username atau password salah." });
      return;
    }

    res.json({ user });
  } catch (error) {
    next(error);
  }
});

app.get("/api/stats", async (_req, res, next) => {
  try {
    res.json(await getStats());
  } catch (error) {
    next(error);
  }
});

app.get("/api/inventories", async (_req, res, next) => {
  try {
    res.json(await listInventories());
  } catch (error) {
    next(error);
  }
});

app.post("/api/inventories", async (req, res, next) => {
  try {
    const item = normalizeItem(req.body);
    const error = validateItem(item);

    if (error) {
      res.status(400).json({ message: error });
      return;
    }

    const inventory = await createInventory(item);
    res.status(201).json(inventory);
  } catch (error) {
    next(error);
  }
});

app.put("/api/inventories/:id", async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const existing = Number.isInteger(id) ? await getInventoryById(id) : null;

    if (!existing) {
      res.status(404).json({ message: "Barang tidak ditemukan." });
      return;
    }

    const item = normalizeItem(req.body);
    const error = validateItem(item);

    if (error) {
      res.status(400).json({ message: error });
      return;
    }

    res.json(await updateInventory(id, item));
  } catch (error) {
    next(error);
  }
});

app.delete("/api/inventories/:id", async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const existing = Number.isInteger(id) ? await getInventoryById(id) : null;

    if (!existing) {
      res.status(404).json({ message: "Barang tidak ditemukan." });
      return;
    }

    await deleteInventory(id);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ message: "Terjadi kesalahan pada server." });
});

async function attachFrontend() {
  if (isProduction) {
    const distDir = path.join(rootDir, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
    return;
  }

  const { createServer } = await import("vite");
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: "spa",
    root: rootDir
  });

  app.use(vite.middlewares);
}

await initDatabase();
await attachFrontend();

app.listen(port, () => {
  console.log(`Sistem inventoris berjalan di http://localhost:${port}`);
});
