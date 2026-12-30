import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import DeleteConfirmModal, { TrashIcon } from "../../components/DeleteConfirmModal";
import "./ActivityLogs.css";

function ActivityLogs() {
  const navigate = useNavigate();

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [toast, setToast] = useState({ message: "", type: "success" });

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: "", type: "success" }), 3500);
  };

  const confirmDeleteLog = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Your admin session has expired. Please login again.");

      const res = await fetch(`/api/admin/activity-logs/${deleteTarget.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.message || json.error || "Failed to delete activity log.");
      }

      setLogs((prev) => prev.filter((l) => l.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast("Record deleted successfully.");
    } catch (error) {
      console.error("Delete activity log error:", error);
      setDeleteError(error.message || "Failed to delete activity log.");
    } finally {
      setDeleting(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async () => {
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from("activity_logs")
        .select(`
          id,
          action,
          description,
          created_at,
          profiles:user_id (
            name,
            email,
            role
          )
        `)
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      setLogs(data || []);
    } catch (error) {
      console.error("Activity logs error:", error);
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => {
    if (!date) {
      return "Unknown";
    }

    return new Date(date).toLocaleString();
  };

  const getActionLabel = (action) => {
    if (!action) {
      return "Activity";
    }

    return action
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) =>
        letter.toUpperCase()
      );
  };

  return (
    <div className="activity-page">
      <header className="activity-header">
        <div>
          <span>PHOENIX ADMIN</span>

          <h1>Activity Logs</h1>

          <p>
            Monitor important actions performed in PHOENIX.
          </p>
        </div>

        <button
          className="activity-back-button"
          onClick={() => navigate("/admin")}
        >
          ← Dashboard
        </button>
      </header>

      <section className="activity-card">
        <div className="activity-card-header">
          <div>
            <h2>Recent Activity</h2>

            <p>
              {logs.length} activity
              {logs.length !== 1 ? "ies" : "y"} recorded
            </p>
          </div>

          <button
            className="refresh-activity-button"
            onClick={loadLogs}
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="activity-empty">
            Loading activity logs...
          </div>
        ) : logs.length === 0 ? (
          <div className="activity-empty">
            <div className="activity-icon">
              📋
            </div>

            <h3>No Activity Yet</h3>

            <p>
              System activities will appear here.
            </p>
          </div>
        ) : (
          <div className="activity-table-wrapper">
            <table className="activity-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Action</th>
                  <th>Description</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <div className="activity-user">
                        <div className="activity-avatar">
                          {log.profiles?.name
                            ?.charAt(0)
                            ?.toUpperCase() || "?"}
                        </div>

                        <div>
                          <strong>
                            {log.profiles?.name ||
                              "Unknown User"}
                          </strong>

                          <small>
                            {log.profiles?.email ||
                              "No email"}
                          </small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="role-badge">
                        {log.profiles?.role ||
                          "unknown"}
                      </span>
                    </td>

                    <td>
                      <span className="action-badge">
                        {getActionLabel(log.action)}
                      </span>
                    </td>

                    <td>
                      {log.description ||
                        "No description"}
                    </td>

                    <td>
                      {formatDate(log.created_at)}
                    </td>

                    <td>
                      <button
                        type="button"
                        className="px-btn-delete-inline"
                        onClick={() => {
                          setDeleteError("");
                          setDeleteTarget(log);
                        }}
                        title="Delete log entry"
                      >
                        <TrashIcon size={14} /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Confirmation"
        itemName={deleteTarget ? getActionLabel(deleteTarget.action) : ""}
        itemMeta={deleteTarget?.description}
        message="Are you sure you want to delete this record? This action cannot be undone."
        error={deleteError}
        loading={deleting}
        confirmLabel="Delete"
        onCancel={() => !deleting && setDeleteTarget(null)}
        onConfirm={confirmDeleteLog}
      />

      {toast.message && (
        <div className={`px-admin-toast ${toast.type === "error" ? "error" : ""}`}>
          {toast.type === "error" ? "⚠" : "✓"} {toast.message}
        </div>
      )}
    </div>
  );
}

export default ActivityLogs;