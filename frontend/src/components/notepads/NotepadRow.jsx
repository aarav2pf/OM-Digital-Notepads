
import { useRef } from 'react';
import NotepadCard from './NotepadCard';

export default function NotepadRow({
  date,
  notes,
  onOpen,
  onDelete,
}) {
  const scroller = useRef(null);

  return (
    <section className="date-section">
      <div className="date-heading">{date}</div>

      <div className="row-shell">
        <div className="notepad-row" ref={scroller}>
          {notes.map((note) => (
            <NotepadCard
              key={note.id}
              note={note}
              onOpen={onOpen}
              onDelete={onDelete}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
