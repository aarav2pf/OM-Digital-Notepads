import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Search, Trash2, X } from 'lucide-react';
import DateCard from '../components/fests/DateCard';
import { searchEditionNotepads } from '../api';

export default function DatesPage({
  fest,
  edition,
  dates,
  onBack,
  onOpenDate,
  onOpenNotepad,
  trashCount,
  onOpenTrash,
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  useEffect(() => {
    const cleanQuery = query.trim();

    if (!cleanQuery) {
      setResults([]);
      setSearching(false);
      setSearchError('');
      return undefined;
    }

    let cancelled = false;
    setResults([]);
    setSearching(true);
    setSearchError('');
    const timer = setTimeout(async () => {
      try {
        const matches = await searchEditionNotepads(edition.id, cleanQuery);
        if (!cancelled) setResults(matches);
      } catch (error) {
        if (!cancelled) setSearchError(error.message);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [edition.id, query]);

  const formattedSearchDate = (value) =>
    new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

  return (
    <section className="content">
      <div className="edition-page-header">
        <button className="back-btn" onClick={onBack}>
          <ArrowLeft size={17} /> {fest.name} Editions
        </button>

        <div className="page-heading edition-page-heading">
          <div className="recent-label">{fest.name}</div>
          <h1>{edition.name}</h1>
          <p>Select a date to view the notepads created on that day.</p>
        </div>
      </div>

      <div className="edition-search-controls">
        <div className="edition-search-wrap">
          <Search size={19} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={`Search all ${edition.name} notepads by college, event, or team...`}
            aria-label="Search notepads across this edition"
          />
          {query && (
            <button className="icon-btn" onClick={() => setQuery('')} aria-label="Clear search">
              <X size={16} />
            </button>
          )}
        </div>
        <button className="trash-link edition-trash-link" onClick={onOpenTrash}>
          <Trash2 size={16} />
          Trash {trashCount > 0 && `(${trashCount})`}
        </button>
      </div>

      {query.trim() ? (
        <div className="edition-search-results">
          {searchError ? (
            <div className="error-banner">{searchError}</div>
          ) : searching ? (
            <div className="state">Searching this edition...</div>
          ) : results.length === 0 ? (
            <div className="state">No matching notepads found in this edition.</div>
          ) : (
            results.map((note) => (
              <button
                key={note.id}
                className="edition-search-result"
                onClick={() => onOpenNotepad(note.created_date, note.id)}
              >
                <span className="edition-search-result-copy">
                  <strong>
                    {[note.college_name, note.event_name, note.team_name]
                      .filter(Boolean)
                      .join(' - ') || 'Untitled notepad'}
                  </strong>
                  <small>Created {formattedSearchDate(note.created_date)}</small>
                </span>
                <ArrowRight size={18} />
              </button>
            ))
          )}
        </div>
      ) : (
        <div className="date-grid">
          {dates.length === 0 ? (
            <div className="state">
              No notepads have been created in this edition yet.
            </div>
          ) : (
            dates.map((item) => (
              <DateCard
                key={String(item.date).slice(0, 10)}
                item={item}
                onClick={onOpenDate}
              />
            ))
          )}
        </div>
      )}
    </section>
  );
}
