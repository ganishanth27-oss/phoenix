import "./DeleteConfirmModal.css";

export function TrashIcon({ size = 15 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  );
}

function DeleteConfirmModal({
  isOpen,
  title = "Delete Confirmation",
  itemName,
  itemMeta,
  message = "Are you sure you want to delete this record? This action cannot be undone.",
  error = "",
  loading = false,
  confirmLabel = "Delete",
  onCancel,
  onConfirm,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="px-del-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="px-del-title"
      onClick={() => !loading && onCancel?.()}
    >
      <div
        className="px-del-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-del-icon-wrap" aria-hidden="true">
          <TrashIcon size={24} />
        </div>

        <h3 id="px-del-title" className="px-del-title">
          {title}
        </h3>

        <p className="px-del-message">{message}</p>

        {(itemName || itemMeta) && (
          <div className="px-del-target">
            {itemName && <strong className="px-del-target-name">{itemName}</strong>}
            {itemMeta && <span className="px-del-target-meta">{itemMeta}</span>}
          </div>
        )}

        {error && (
          <div className="px-del-error" role="alert">
            <strong>Unable to delete:</strong> {error}
          </div>
        )}

        <div className="px-del-actions">
          <button
            type="button"
            className="px-del-btn-cancel"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="px-del-btn-confirm"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Deleting..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DeleteConfirmModal;
