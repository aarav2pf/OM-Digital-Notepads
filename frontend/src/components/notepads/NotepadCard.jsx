
import { Edit3, Trash2 } from 'lucide-react';
import notepadThumbnail from '../../assets/notepad-thumbnail.png';

function displayTime(value) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleTimeString('en-IN', {
        hour: 'numeric',
        minute: '2-digit',
      });
}

export default function NotepadCard({ note, onOpen, onDelete }) {
  const title = [
    note.college_name || 'College',
    note.event_name || 'Event',
    note.team_name || 'Team',
  ].join(' - ');

  return (
    <article
      className="card"
      onDoubleClick={(event) => {
        if (event.target.closest('button')) return;
        onOpen(note, 'view');
      }}
      title="Double-click to view"
    >
      <div className="thumbnail-wrap">
        <img src={notepadThumbnail} alt="Notepad" />

        <div className="hover-actions">
          <button onClick={() => onOpen(note, 'view')}>View</button>

          <button onClick={() => onOpen(note, 'edit')}>
            <Edit3 size={14} /> Edit
          </button>

          <button
            className="delete-hover"
            onClick={() => onDelete(note)}
          >
            <Trash2 size={14} /> Delete
          </button>
        </div>
      </div>

      <div className="card-title" title={title}>
        {title}
      </div>

      {note.created_at && (
        <div className="card-time">
          {displayTime(note.created_at)}
        </div>
      )}

      <div className="card-bottom-actions">
        <button onClick={() => onOpen(note, 'edit')}>
          <Edit3 size={13} /> Edit
        </button>

        <button
          className="card-delete-action"
          onClick={() => onDelete(note)}
        >
          <Trash2 size={13} /> Delete
        </button>
      </div>
    </article>
  );
}
