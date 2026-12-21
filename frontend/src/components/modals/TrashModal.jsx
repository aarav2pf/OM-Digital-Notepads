
import { ArrowLeft, Trash2, X } from 'lucide-react';

export default function TrashModal({
  trash,
  error,
  isSuperSuperAdmin,
  onClose,
  onRestore,
  onPermanentDelete,
}) {
  function confirmPermanentDelete(note) {
    const title = [note.college_name, note.event_name, note.team_name]
      .filter(Boolean)
      .join(' - ') || 'this notepad';

    if (window.confirm(`Permanently delete "${title}"? This cannot be undone.`)) {
      onPermanentDelete(note.id);
    }
  }

  return (
    <div className="modal-backdrop solid-modal-backdrop">
      <div className="trash-modal">
        <div className="trash-modal-top">
          <button className="back-btn" onClick={onClose}>
            <ArrowLeft size={18} /> Back
          </button>
          <button className="close-btn" onClick={onClose}>
            <X />
          </button>
        </div>

        <div className="trash-title">
          <div className="recent-label">TRASH</div>
          <h2>Deleted Notepads</h2>
          <p>Trash items are permanently removed after 7 days.</p>
        </div>

        {error && (
          <div className="validation-banner trash-error" role="alert">
            {error}
          </div>
        )}

        {trash.length === 0 ? (
          <div className="trash-empty">Trash is empty.</div>
        ) : (
          <div className="trash-list">
            {trash.map((note) => (
              <div className="trash-item" key={note.id}>
                <div>
                  <div className="trash-item-title">
                    {note.college_name || 'College'} -{' '}
                    {note.event_name || 'Event'} -{' '}
                    {note.team_name || 'Team'}
                  </div>
                  <div className="trash-item-time">
                    Deleted{' '}
                    {note.deleted_at
                      ? new Date(note.deleted_at).toLocaleString('en-IN')
                      : ''}
                  </div>
                </div>
                <div className="trash-item-actions">
                  <button
                    className="restore-btn"
                    onClick={() => onRestore(note.id)}
                  >
                    Restore
                  </button>
                  {isSuperSuperAdmin && (
                    <button
                      className="permanent-delete-btn"
                      onClick={() => confirmPermanentDelete(note)}
                    >
                      <Trash2 size={15} /> Permanently Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
