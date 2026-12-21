import { ArrowRight, CalendarDays } from 'lucide-react';

export default function DateCard({ item, onClick }) {
  const dateValue = String(item.date).slice(0, 10);

  const formattedDate = new Date(
    `${dateValue}T00:00:00`
  ).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <button
      className="date-card"
      onClick={() => onClick(dateValue)}
    >
      <CalendarDays size={23} />

      <div>
        <h3>{formattedDate}</h3>
        <p>{item.notepad_count} notepads</p>
      </div>

      <ArrowRight size={17} />
    </button>
  );
}