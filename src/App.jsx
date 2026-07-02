import { useEffect, useMemo, useState } from "react";

const emptyForm = {
  name: "",
  category: "",
  quantity: "",
  unitPrice: ""
};

const initialStats = {
  itemTypes: 0,
  totalItems: 0,
  totalInventoryValue: 0
};

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers
    },
    ...options
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || "Permintaan gagal diproses.");
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

function formatCurrency(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(Number(value || 0));
}

function LoginPage({ onLogin }) {
  const [credentials, setCredentials] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await apiRequest("/api/login", {
        method: "POST",
        body: JSON.stringify(credentials)
      });
      onLogin(data.user);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-panel" aria-labelledby="login-title">
        <div>
          <p className="eyebrow">Sistem Inventoris Barang</p>
          <h1 id="login-title">Masuk ke dashboard</h1>
          <p className="muted">Gunakan akun demo: admin / admin123</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <label>
            Username
            <input
              value={credentials.username}
              onChange={(event) =>
                setCredentials((current) => ({
                  ...current,
                  username: event.target.value
                }))
              }
              placeholder="admin"
              autoComplete="username"
            />
          </label>

          <label>
            Password
            <input
              value={credentials.password}
              onChange={(event) =>
                setCredentials((current) => ({
                  ...current,
                  password: event.target.value
                }))
              }
              placeholder="admin123"
              type="password"
              autoComplete="current-password"
            />
          </label>

          {error && <p className="error-text">{error}</p>}

          <button className="primary-button" type="submit" disabled={loading}>
            {loading ? "Memproses..." : "Login"}
          </button>
        </form>
      </section>
    </main>
  );
}

function StatCard({ label, value, tone }) {
  return (
    <article className={`stat-card ${tone}`}>
      <div className="stat-card-body">
        <div>
          <span>{label}</span>
          <strong>{value}</strong>
        </div>
        <div className="stat-icon" aria-hidden="true" />
      </div>
    </article>
  );
}

function InventoryForm({ form, editingId, onChange, onSubmit, onCancel, saving }) {
  return (
    <section className="form-popout" aria-labelledby="form-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Tambah Barang</p>
          <h2 id="form-title">{editingId ? "Edit barang" : "Tambah barang baru"}</h2>
        </div>
        <button className="ghost-button" type="button" onClick={onCancel}>
          {editingId ? "Batal edit" : "Tutup"}
        </button>
      </div>

      <form className="inventory-form" onSubmit={onSubmit}>
        <label>
          Nama Barang
          <input
            value={form.name}
            onChange={(event) => onChange("name", event.target.value)}
            placeholder="Contoh: Keyboard"
          />
        </label>

        <label>
          Jenis Barang
          <input
            value={form.category}
            onChange={(event) => onChange("category", event.target.value)}
            placeholder="Contoh: Elektronik"
          />
        </label>

        <label>
          Jumlah
          <input
            value={form.quantity}
            min="0"
            onChange={(event) => onChange("quantity", event.target.value)}
            placeholder="0"
            type="number"
          />
        </label>

        <label>
          Harga Satuan
          <input
            value={form.unitPrice}
            min="0"
            onChange={(event) => onChange("unitPrice", event.target.value)}
            placeholder="Contoh: 250000"
            type="number"
          />
        </label>

        <button className="primary-button form-submit" type="submit" disabled={saving}>
          {saving ? "Menyimpan..." : editingId ? "Simpan perubahan" : "Tambah barang"}
        </button>
      </form>
    </section>
  );
}

function InventoryTable({ inventories, onEdit, onDelete, deletingId }) {
  return (
    <section className="section-block" aria-labelledby="list-title">
      <div className="section-heading">
        <div>
          <h2 id="list-title">Daftar barang</h2>
        </div>
        <span className="pill">{inventories.length} data</span>
      </div>

      {inventories.length === 0 ? (
        <div className="empty-state">
          Belum ada barang. Klik Home / Dashboard untuk menambahkan barang.
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nama</th>
                <th>Jenis Barang</th>
                <th>Jumlah</th>
                <th>Harga Satuan</th>
                <th>Total Harga</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {inventories.map((item) => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td>{item.category}</td>
                  <td>{item.quantity}</td>
                  <td>{formatCurrency(item.unitPrice)}</td>
                  <td>{formatCurrency(item.totalPrice)}</td>
                  <td>
                    <div className="row-actions">
                      <button type="button" onClick={() => onEdit(item)}>
                        Edit
                      </button>
                      <button
                        className="danger-button"
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => onDelete(item.id)}
                      >
                        {deletingId === item.id ? "Hapus..." : "Hapus"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function DashboardSummary({ cards }) {
  return (
    <section className="dashboard-panel" aria-labelledby="dashboard-title">
      <div className="section-heading">
        <div>
          <h2 id="dashboard-title">Ringkasan inventori</h2>
        </div>
      </div>

      <div className="stats-list" aria-label="Ringkasan inventori">
        {cards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </div>
    </section>
  );
}

function DeleteConfirmPopup({ itemName, deleting, onCancel, onConfirm }) {
  return (
    <div className="popup-overlay" role="dialog" aria-modal="true">
      <div className="confirm-card">
        <p className="eyebrow">Konfirmasi</p>
        <h2>Hapus barang ini?</h2>
        <p className="confirm-message">
          {itemName
            ? `Barang "${itemName}" akan dihapus dari daftar inventori.`
            : "Barang ini akan dihapus dari daftar inventori."}
        </p>
        <div className="confirm-actions">
          <button className="ghost-button" type="button" onClick={onCancel}>
            Batal
          </button>
          <button
            className="confirm-delete-button"
            type="button"
            disabled={deleting}
            onClick={onConfirm}
          >
            {deleting ? "Menghapus..." : "Hapus"}
          </button>
        </div>
      </div>
    </div>
  );
}

function VerticalMenu({ onLogout, user }) {
  return (
    <aside className="vertical-menu" aria-label="Menu utama">
      <div className="brand-block">
        <div>
          <strong>Inventaris</strong>
          <small>App</small>
        </div>
      </div>

      <div className="sidebar-user">
        <div className="avatar" aria-hidden="true">
          {String(user.displayName || user.username).slice(0, 1).toUpperCase()}
        </div>
        <div>
          <strong>{user.displayName || user.username}</strong>
          <span>Online</span>
        </div>
      </div>

      <p className="menu-title">Main Navigation</p>

      <nav className="menu-list">
        <button className="active" type="button">
          Dashboard
        </button>
      </nav>

      <div className="menu-account">
        <button className="menu-logout" type="button" onClick={onLogout}>
          Log out
        </button>
      </div>
    </aside>
  );
}

function DashboardPage({ user, onLogout }) {
  const [inventories, setInventories] = useState([]);
  const [stats, setStats] = useState(initialStats);
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);
  const [error, setError] = useState("");

  const dashboardCards = useMemo(
    () => [
      {
        label: "Banyak Jenis Barang",
        value: stats.itemTypes,
        tone: "blue"
      },
      {
        label: "Total Barang",
        value: stats.totalItems,
        tone: "green"
      },
      {
        label: "Total Harga Barang",
        value: formatCurrency(stats.totalInventoryValue),
        tone: "orange"
      }
    ],
    [stats]
  );

  async function refreshData() {
    const [inventoryData, statsData] = await Promise.all([
      apiRequest("/api/inventories"),
      apiRequest("/api/stats")
    ]);
    setInventories(inventoryData);
    setStats(statsData);
  }

  useEffect(() => {
    refreshData()
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function openCreateForm() {
    resetForm();
    setShowForm(true);
  }

  function closeForm() {
    resetForm();
    setShowForm(false);
  }

  function handleEdit(item) {
    setEditingId(item.id);
    setForm({
      name: item.name,
      category: item.category,
      quantity: String(item.quantity),
      unitPrice: String(item.unitPrice || 0)
    });
    setShowForm(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);

    const payload = { ...form };

    try {
      if (editingId) {
        await apiRequest(`/api/inventories/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
      } else {
        await apiRequest("/api/inventories", {
          method: "POST",
          body: JSON.stringify(payload)
        });
      }

      resetForm();
      await refreshData();
      setShowForm(false);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  function handleDelete(id) {
    setPendingDeleteId(id);
  }

  function closeDeletePopup() {
    setPendingDeleteId(null);
  }

  async function confirmDelete() {
    if (!pendingDeleteId) {
      return;
    }

    setError("");
    setDeletingId(pendingDeleteId);

    try {
      await apiRequest(`/api/inventories/${pendingDeleteId}`, { method: "DELETE" });
      if (editingId === pendingDeleteId) {
        resetForm();
      }
      await refreshData();
      closeDeletePopup();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="app-layout">
      <VerticalMenu
        onLogout={onLogout}
        user={user}
      />

      <section className="main-content">
        <header className="top-strip">
          <button className="menu-toggle" type="button" aria-label="Menu">
            <span />
            <span />
            <span />
          </button>
        </header>

        <div className="content-header">
          <div>
            <h1>Dashboard</h1>
            <p className="muted">Control panel</p>
          </div>
          <button
            className="breadcrumb-button"
            type="button"
            onClick={openCreateForm}
            title="Tambah barang"
          >
            <span className="add-item-text"> + Tambah Barang</span>
          </button>
        </div>

        {error && <div className="alert">{error}</div>}

        {loading ? (
          <div className="content-panel loading-block">Memuat data inventori...</div>
        ) : (
          <>
            <DashboardSummary cards={dashboardCards} />

            <InventoryTable
              inventories={inventories}
              onEdit={handleEdit}
              onDelete={handleDelete}
              deletingId={deletingId}
            />

            {showForm && (
              <div className="popup-overlay" role="dialog" aria-modal="true">
                <div className="popup-card">
                  <InventoryForm
                    form={form}
                    editingId={editingId}
                    onChange={updateForm}
                    onSubmit={handleSubmit}
                    onCancel={closeForm}
                    saving={saving}
                  />
                </div>
              </div>
            )}

            {pendingDeleteId && (
              <DeleteConfirmPopup
                itemName={
                  inventories.find((item) => item.id === pendingDeleteId)?.name
                }
                deleting={deletingId === pendingDeleteId}
                onCancel={closeDeletePopup}
                onConfirm={confirmDelete}
              />
            )}
          </>
        )}
      </section>
    </main>
  );
}

export default function App() {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("inventoryUser");
    return stored ? JSON.parse(stored) : null;
  });

  function handleLogin(nextUser) {
    localStorage.setItem("inventoryUser", JSON.stringify(nextUser));
    setUser(nextUser);
  }

  function handleLogout() {
    localStorage.removeItem("inventoryUser");
    setUser(null);
  }

  if (!user) {
    return <LoginPage onLogin={handleLogin} />;
  }

  return <DashboardPage user={user} onLogout={handleLogout} />;
}
