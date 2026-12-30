import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import DeleteConfirmModal, { TrashIcon } from "../../components/DeleteConfirmModal";
import "./Users.css";

function Users() {
  const [users, setUsers] = useState([]);
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [creating, setCreating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [toast, setToast] = useState({ message: "", type: "success" });

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    managerId: "",
  });

  // Backend URL (falls back to Vite proxy /api when empty)
  const API_URL = import.meta.env.VITE_API_URL || "";

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: "", type: "success" }), 3500);
  };

  useEffect(() => {
    loadUsers();
    loadManagers();
  }, []);

  // =========================
  // LOAD USERS
  // =========================

  const loadUsers = async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from("profiles")
      .select(
        "id, name, email, phone, role, status, created_at"
      )
      .eq("role", "user")
      .order("created_at", {
        ascending: false,
      });

    if (error) {
      console.error(error);
      alert(error.message);
    } else {
      setUsers(data || []);
    }

    setLoading(false);
  };

  // =========================
  // LOAD ACTIVE MANAGERS
  // =========================

  const loadManagers = async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, name, email")
      .eq("role", "manager")
      .eq("status", "active")
      .order("name");

    if (error) {
      console.error(error);
      alert(error.message);
      return;
    }

    setManagers(data || []);
  };

  // =========================
  // HANDLE INPUT
  // =========================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // =========================
  // CREATE USER
  // =========================

  const handleCreateUser = async (e) => {
    e.preventDefault();

    if (!form.name || !form.email || !form.password) {
      alert("Name, email and password are required.");
      return;
    }

    if (form.password.length < 6) {
      alert("Password must be at least 6 characters.");
      return;
    }

    setCreating(true);

    try {
      // Get current admin session
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        throw new Error(
          "Your admin session has expired. Please login again."
        );
      }

      // Send request to Render backend
      const response = await fetch(
        `${API_URL}/api/admin/users`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },

          body: JSON.stringify({
            name: form.name,
            email: form.email,
            phone: form.phone,
            password: form.password,
            managerId: form.managerId || null,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to create user."
        );
      }

      alert("User created successfully.");

      // Reset form
      setForm({
        name: "",
        email: "",
        phone: "",
        password: "",
        managerId: "",
      });

      // Close form
      setShowForm(false);

      // Refresh users
      await loadUsers();
    } catch (error) {
      console.error(
        "Create user error:",
        error
      );

      alert(
        error.message ||
          "Unable to connect to the backend."
      );
    } finally {
      setCreating(false);
    }
  };

  // =========================
  // TOGGLE USER STATUS
  // =========================

  const handleToggleStatus = async (user) => {
    const newStatus =
      user.status === "active"
        ? "inactive"
        : "active";

    const { error } = await supabase
      .from("profiles")
      .update({
        status: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    if (error) {
      alert(error.message);
      return;
    }

    await loadUsers();
  };

  // =========================
  // DELETE USER
  // =========================

  const confirmDeleteUser = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteError("");

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error("Your admin session has expired. Please login again.");
      }

      const response = await fetch(`/api/admin/users/${deleteTarget.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.success) {
        throw new Error(result.message || result.error || "Failed to delete user.");
      }

      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast("Record deleted successfully.");
    } catch (error) {
      console.error("Delete user error:", error);
      setDeleteError(error.message || "Failed to delete user.");
    } finally {
      setDeleting(false);
    }
  };

  // =========================
  // CLOSE FORM
  // =========================

  const handleCloseForm = () => {
    if (creating) {
      return;
    }

    setShowForm(false);

    setForm({
      name: "",
      email: "",
      phone: "",
      password: "",
      managerId: "",
    });
  };

  // =========================
  // UI
  // =========================

  return (
    <div className="users-page">

      {/* =========================
          HEADER
      ========================= */}

      <div className="users-header">

        <div>
          <h1>Users</h1>

          <p>
            Manage PHOENIX users and their
            manager assignments.
          </p>
        </div>

        <button
          className="add-user-btn"
          onClick={() => setShowForm(true)}
        >
          + Add User
        </button>

      </div>

      {/* =========================
          CREATE USER FORM
      ========================= */}

      {showForm && (
        <div className="user-form-card">

          <div className="user-form-header">

            <div>
              <h2>Create User</h2>

              <p>
                Create a new PHOENIX user account.
              </p>
            </div>

            <button
              type="button"
              className="close-user-btn"
              onClick={handleCloseForm}
              disabled={creating}
            >
              ×
            </button>

          </div>

          <form
            className="user-form"
            onSubmit={handleCreateUser}
          >

            {/* NAME + EMAIL */}

            <div className="form-row">

              <div className="form-group">

                <label>
                  Full Name
                </label>

                <input
                  type="text"
                  name="name"
                  placeholder="Enter user name"
                  value={form.name}
                  onChange={handleChange}
                  required
                />

              </div>

              <div className="form-group">

                <label>
                  Email
                </label>

                <input
                  type="email"
                  name="email"
                  placeholder="user@example.com"
                  value={form.email}
                  onChange={handleChange}
                  required
                />

              </div>

            </div>

            {/* PHONE + PASSWORD */}

            <div className="form-row">

              <div className="form-group">

                <label>
                  Phone
                </label>

                <input
                  type="tel"
                  name="phone"
                  placeholder="Enter phone number"
                  value={form.phone}
                  onChange={handleChange}
                />

              </div>

              <div className="form-group">

                <label>
                  Password
                </label>

                <input
                  type="password"
                  name="password"
                  placeholder="Minimum 6 characters"
                  value={form.password}
                  onChange={handleChange}
                  minLength={6}
                  required
                />

              </div>

            </div>

            {/* MANAGER */}

            <div className="form-group">

              <label>
                Assign Manager
              </label>

              <select
                name="managerId"
                value={form.managerId}
                onChange={handleChange}
              >

                <option value="">
                  No manager assigned
                </option>

                {managers.map((manager) => (

                  <option
                    key={manager.id}
                    value={manager.id}
                  >
                    {manager.name} — {manager.email}
                  </option>

                ))}

              </select>

            </div>

            {/* FORM ACTIONS */}

            <div className="user-form-actions">

              <button
                type="button"
                className="cancel-user-btn"
                onClick={handleCloseForm}
                disabled={creating}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="save-user-btn"
                disabled={creating}
              >
                {creating
                  ? "Creating..."
                  : "Create User"}
              </button>

            </div>

          </form>

        </div>
      )}

      {/* =========================
          USERS LIST
      ========================= */}

      <div className="users-card">

        <div className="users-card-header">

          <div>

            <h2>
              All Users
            </h2>

            <p>
              {users.length} user
              {users.length !== 1 ? "s" : ""}
            </p>

          </div>

        </div>

        {/* LOADING */}

        {loading ? (

          <div className="users-empty">
            Loading users...
          </div>

        ) : users.length === 0 ? (

          /* EMPTY STATE */

          <div className="users-empty">

            <div className="users-empty-icon">
              👤
            </div>

            <h3>
              No users yet
            </h3>

            <p>
              Create your first PHOENIX user.
            </p>

          </div>

        ) : (

          /* USERS TABLE */

          <div className="users-table-wrapper">

            <table className="users-table">

              <thead>

                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>

              </thead>

              <tbody>

                {users.map((user) => (

                  <tr key={user.id}>

                    {/* NAME */}

                    <td>
                      <strong>
                        {user.name}
                      </strong>
                    </td>

                    {/* EMAIL */}

                    <td>
                      {user.email}
                    </td>

                    {/* PHONE */}

                    <td>
                      {user.phone || "—"}
                    </td>

                    {/* STATUS */}

                    <td>

                      <span
                        className={
                          user.status === "active"
                            ? "user-status active"
                            : "user-status inactive"
                        }
                      >
                        {user.status}
                      </span>

                    </td>

                    {/* CREATED */}

                    <td>

                      {new Date(
                        user.created_at
                      ).toLocaleDateString()}

                    </td>

                    {/* ACTION */}

                    <td>
                      <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                        <button
                          className="user-status-btn"
                          onClick={() =>
                            handleToggleStatus(user)
                          }
                        >
                          {user.status === "active"
                            ? "Deactivate"
                            : "Activate"}
                        </button>

                        <button
                          type="button"
                          className="px-btn-delete-inline"
                          onClick={() => {
                            setDeleteError("");
                            setDeleteTarget(user);
                          }}
                          title={`Delete ${user.name}`}
                        >
                          <TrashIcon size={14} /> Delete
                        </button>
                      </div>
                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        )}

      </div>

      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Confirmation"
        itemName={deleteTarget?.name}
        itemMeta={deleteTarget ? `${deleteTarget.email} · User profile and login access will be removed` : ""}
        message="Are you sure you want to delete this record? This action cannot be undone."
        error={deleteError}
        loading={deleting}
        confirmLabel="Delete"
        onCancel={() => !deleting && setDeleteTarget(null)}
        onConfirm={confirmDeleteUser}
      />

      {toast.message && (
        <div className={`px-admin-toast ${toast.type === "error" ? "error" : ""}`}>
          {toast.type === "error" ? "⚠" : "✓"} {toast.message}
        </div>
      )}

    </div>
  );
}

export default Users;