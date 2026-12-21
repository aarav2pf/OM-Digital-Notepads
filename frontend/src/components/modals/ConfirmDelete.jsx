
export default function ConfirmDelete({ note, onCancel, onConfirm }) {
  return (
    <div className="light-confirm-backdrop">
      <div className="confirm-box">
        <h2>Move to Trash?</h2>
        <p>
          {note.team_name || 'This notepad'} will be moved to Trash.
          It will not be permanently deleted.
        </p>
        <div className="confirm-actions">
          <button onClick={onCancel}>Cancel</button>
          <button className="danger-action" onClick={onConfirm}>
            Move to Trash
          </button>
        </div>
      </div>
    </div>
  );
}
