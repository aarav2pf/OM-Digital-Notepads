
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Plus,
  Search,
  Trash2,
  UsersRound,
  X,
} from 'lucide-react';

import NotepadRow from '../components/notepads/NotepadRow';
import NotepadModal from '../components/notepads/NotepadModal';
import ConfirmDelete from '../components/modals/ConfirmDelete';
import TrashModal from '../components/modals/TrashModal';

import {
  createNotepad,
  deleteNotepad,
  getEditionNotepads,
  getEditionTrash,
  permanentlyDeleteNotepad,
  restoreNotepad,
} from '../api';

import { useAuth } from '../auth/AuthProvider';

const sortLabels = {
  created: 'Recently added',
  arrival: 'Date of arrival',
  departure: 'Expected departure',
  college: 'College name',
  event: 'Event name',
  team: 'Team name',
};

function displayDate(value) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? 'Unknown date'
    : date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      });
}

function groupByCreatedDate(notepads) {
  const groups = new Map();

  for (const note of notepads) {
    const key = displayDate(note.created_at);

    if (!groups.has(key)) {
      groups.set(key, []);
    }

    groups.get(key).push(note);
  }

  return [...groups.entries()];
}

function sortNotepads(items, sort) {
  return [...items].sort((a, b) => {
    if (sort === 'college') {
      return (
        (a.college_name || '').localeCompare(b.college_name || '') ||
        new Date(b.created_at) - new Date(a.created_at)
      );
    }

    if (sort === 'event') {
      return (
        (a.event_name || '').localeCompare(b.event_name || '') ||
        new Date(b.created_at) - new Date(a.created_at)
      );
    }

    if (sort === 'team') {
      return (
        (a.team_name || '').localeCompare(b.team_name || '') ||
        new Date(b.created_at) - new Date(a.created_at)
      );
    }

    if (sort === 'arrival') {
      const aDate = a.arrival_date
        ? new Date(a.arrival_date).getTime()
        : Infinity;

      const bDate = b.arrival_date
        ? new Date(b.arrival_date).getTime()
        : Infinity;

      return (
        aDate - bDate ||
        new Date(b.created_at) - new Date(a.created_at)
      );
    }

    if (sort === 'departure') {
      const aDate = a.expected_departure_date
        ? new Date(a.expected_departure_date).getTime()
        : Infinity;

      const bDate = b.expected_departure_date
        ? new Date(b.expected_departure_date).getTime()
        : Infinity;

      return (
        aDate - bDate ||
        new Date(b.created_at) - new Date(a.created_at)
      );
    }

    return new Date(b.created_at) - new Date(a.created_at);
  });
}

function matchesSearch(note, query) {
  const q = query.trim().toLowerCase();

  if (!q) {
    return true;
  }

  const college = (note.college_name || '').toLowerCase();
  const event = (note.event_name || '').toLowerCase();
  const team = (note.team_name || '').toLowerCase();

  const combined = `${college} ${event} ${team}`;
  const combinedDashed = `${college} - ${event} - ${team}`;

  if (
    college.includes(q) ||
    event.includes(q) ||
    team.includes(q)
  ) {
    return true;
  }

  if (
    combined.includes(q) ||
    combinedDashed.includes(q)
  ) {
    return true;
  }

  return q
    .split(/\s+/)
    .every((part) => combined.includes(part));
}

export default function NotepadsPage({
  edition,
  date,
  festName,
  onBack,
  onOpenSuperadmins,
  onOpenOCs,
  onOpenTeam,
  autoCreateOnMount = false,
  onAutoCreateStarted,
  initialNotepadId,
  ocNames,
}) {
  const { logout, isSuperSuperAdmin } = useAuth();

  const [notepads, setNotepads] = useState([]);
  const [trash, setTrash] = useState([]);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('created');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [active, setActive] = useState(null);
  const [mode, setMode] = useState(null);
  const [showSort, setShowSort] = useState(false);
  const [showTrash, setShowTrash] = useState(false);
  const [trashError, setTrashError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const [notes, deleted] = await Promise.all([
        getEditionNotepads(edition.id, date),
        getEditionTrash(edition.id),
      ]);

      setNotepads(notes);
      setTrash(deleted);
      setError('');

      if (initialNotepadId) {
        const requestedNote = notes.find(
          (note) => String(note.id) === String(initialNotepadId)
        );

        if (requestedNote) {
          setActive(requestedNote);
          setMode('view');
        }
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [edition.id, date, initialNotepadId]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () =>
      sortNotepads(
        notepads.filter((note) => matchesSearch(note, query)),
        sort
      ),
    [notepads, query, sort]
  );

  const grouped = useMemo(
    () =>
      sort === 'created'
        ? groupByCreatedDate(filtered)
        : null,
    [filtered, sort]
  );

  const handleCreate = useCallback(async () => {
    try {
      const note = await createNotepad(edition.id);

      setNotepads((current) => [
        note,
        ...current.filter((item) => item.id !== note.id),
      ]);

      setActive(note);
      setMode('create');
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, [edition.id]);

  const autoCreateStarted = useRef(false);

  useEffect(() => {
    if (!autoCreateOnMount || loading || autoCreateStarted.current) return;
    autoCreateStarted.current = true;
    onAutoCreateStarted?.();
    void handleCreate();
  }, [autoCreateOnMount, handleCreate, loading, onAutoCreateStarted]);

  function openNote(note, nextMode) {
    setActive(note);
    setMode(nextMode);
  }

  function handleNoteSaved(updated) {
    setNotepads((current) =>
      current.map((item) =>
        item.id === updated.id
          ? updated
          : item
      )
    );
  }

  async function confirmDelete() {
    if (!deleteTarget) {
      return;
    }

    try {
      const deleted = await deleteNotepad(deleteTarget.id);

      setNotepads((current) =>
        current.filter((item) => item.id !== deleteTarget.id)
      );
      setTrash((current) => [deleted, ...current]);

      setDeleteTarget(null);

      if (active?.id === deleted.id) {
        setActive(null);
        setMode(null);
      }

      setError('');
    } catch (e) {
      setError(e.message);
    }
  }

  async function handleRestore(id) {
    try {
      const restored = await restoreNotepad(id);

      setTrash((current) => current.filter((item) => item.id !== id));
      setTrashError('');
      setShowTrash(false);

      if (displayDate(restored.created_at) === displayDate(`${date}T00:00:00`)) {
        setNotepads((current) => [restored, ...current]);
      }
    } catch (e) {
      setTrashError(e.message);
    }
  }

  async function handlePermanentDelete(id) {
    try {
      await permanentlyDeleteNotepad(id);
      setTrash((current) => current.filter((item) => item.id !== id));
      setTrashError('');
    } catch (e) {
      setTrashError(e.message);
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          DIGITAL NOTEPAD
          <span className="edition-breadcrumb">
            {festName} / {edition.name}
          </span>
        </div>

        <div className="topbar-actions">
          <button className="create-btn" onClick={handleCreate}>
            <Plus size={18} />
            Create New Notepad
          </button>

          {isSuperSuperAdmin && (
            <button className="extra-btn" onClick={onOpenOCs}>
              Add OC
            </button>
          )}

          <button className="extra-btn team-navbar-btn" onClick={onOpenTeam}>
            <UsersRound size={16} /> The Team
          </button>

          {isSuperSuperAdmin && (
            <button className="extra-btn" onClick={onOpenSuperadmins}>
              Superadmins
            </button>
          )}

          <button className="extra-btn" onClick={logout}>
            Sign Out
          </button>
        </div>
      </header>

      <section className="toolbar">
        <div className="search-wrap">
          <Search size={19} />

          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search college, event or team name..."
          />

          {query && (
            <button className="icon-btn" onClick={() => setQuery('')}>
              <X size={16} />
            </button>
          )}
        </div>

        <div className="sort-wrap">
          <button
            className="sort-btn"
            onClick={() => setShowSort((v) => !v)}
          >
            Sort: {sortLabels[sort]}
            <ChevronDown size={17} />
          </button>

          {showSort && (
            <div className="sort-menu">
              {Object.entries(sortLabels).map(([value, label]) => (
                <button
                  key={value}
                  className={sort === value ? 'selected' : ''}
                  onClick={() => {
                    setSort(value);
                    setShowSort(false);
                  }}
                >
                  {label}
                  {sort === value && <Check size={15} />}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          className="trash-link toolbar-trash-link"
          onClick={() => {
            setTrashError('');
            setShowTrash(true);
          }}
        >
          <Trash2 size={15} />
          Trash {trash.length > 0 && `(${trash.length})`}
        </button>
      </section>

      <section className="content">
        {error && <div className="error-banner">{error}</div>}

        <div className="date-folder-header">
          <button className="back-btn" onClick={onBack}>
            <ArrowLeft size={17} /> Back to Dates
          </button>
          <div className="date-folder-heading">
            <div className="recent-label">{displayDate(`${date}T00:00:00`)}</div>
            <p>Notepads created on this date in {edition.name}.</p>
          </div>
        </div>

        {loading ? (
          <div className="state">Loading notepads...</div>
        ) : filtered.length === 0 ? (
          <div className="state">No notepads found.</div>
        ) : sort === 'created' ? (
          grouped.map(([groupDate, notes]) => (
            <NotepadRow
              key={groupDate}
              date={groupDate}
              notes={notes}
              onOpen={openNote}
              onDelete={setDeleteTarget}
            />
          ))
        ) : (
          <NotepadRow
            date={`Sorted by ${sortLabels[sort]}`}
            notes={filtered}
            onOpen={openNote}
            onDelete={setDeleteTarget}
          />
        )}

      </section>

      {active && mode && (
        <NotepadModal
          note={active}
          mode={mode}
          onClose={() => {
            setActive(null);
            setMode(null);
          }}
          onSaved={handleNoteSaved}
          onDiscard={(id) => setNotepads((current) => current.filter((item) => item.id !== id))}
          onEdit={() => setMode('edit')}
          onDelete={() => setDeleteTarget(active)}
          ocNames={ocNames}
        />
      )}

      {deleteTarget && (
        <ConfirmDelete
          note={deleteTarget}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
        />
      )}

      {showTrash && (
        <TrashModal
          trash={trash}
          error={trashError}
          isSuperSuperAdmin={isSuperSuperAdmin}
          onClose={() => {
            setShowTrash(false);
            setTrashError('');
          }}
          onRestore={handleRestore}
          onPermanentDelete={handlePermanentDelete}
        />
      )}

    </main>
  );
}
