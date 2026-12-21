
import { Pencil, Trash2 } from 'lucide-react';

export default function EditionCard({
  edition,
  onClick,
  canDelete = false,
  onDelete,
  onEdit,
}) {
  return (
    <div className="edition-card-wrapper">
      <button
        className="edition-card"
        onClick={onClick}
      >
        <div className="edition-card-image">
          {edition.cover_image ? (
            <img
              src={edition.cover_image}
              alt={edition.name}
            />
          ) : (
            <div className="edition-placeholder">
              {edition.year}
            </div>
          )}
        </div>

        <div className="edition-card-info">
          <h2>{edition.name}</h2>
          <p>{edition.total_notepads} notepads</p>
        </div>
      </button>

      {canDelete && (
        <div className="edition-card-actions">
          <button
            type="button"
            className="edition-edit-btn"
            title={`Edit ${edition.name}`}
            onClick={(event) => {
              event.stopPropagation();
              onEdit(edition);
            }}
          >
            <Pencil size={15} />
            Edit
          </button>
          <button
            type="button"
            className="edition-delete-btn"
            title={`Delete ${edition.name}`}
            onClick={(event) => {
              event.stopPropagation();
              onDelete(edition);
            }}
          >
            <Trash2 size={16} />
            Delete
          </button>
        </div>
      )}
    </div>
  );
}
