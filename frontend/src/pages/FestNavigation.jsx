
import { useEffect, useState } from 'react';
import { Plus, UsersRound } from 'lucide-react';

import CreateEditionModal from '../components/fests/CreateEditionModal';
import HomePage from './HomePage';
import EditionsPage from './EditionsPage';
import DatesPage from './DatesPage';
import NotepadsPage from './NotepadsPage';
import SuperadminModal from '../components/modals/SuperadminModal';
import TrashModal from '../components/modals/TrashModal';
import EditionOcsModal from '../components/modals/EditionOcsModal';
import EditionTeamPage from './EditionTeamPage';

import {
  getFests,
  getFestEditions,
  getEditionDates,
  getEditionTrash,
  getEditionOCs,
  addEditionOC,
  removeEditionOC,
  deleteFestEdition,
  permanentlyDeleteNotepad,
  restoreNotepad,
} from '../api';

import { useAuth } from '../auth/AuthProvider';

const NAVIGATION_STORAGE_KEY = 'om-digital-notepad-navigation';

function readSavedNavigation() {
  try {
    const saved = JSON.parse(
      sessionStorage.getItem(NAVIGATION_STORAGE_KEY) || 'null'
    );
    return saved && typeof saved === 'object' ? saved : null;
  } catch {
    return null;
  }
}

export default function FestNavigation() {
  const [fests, setFests] = useState([]);
  const [editions, setEditions] = useState([]);
  const [selectedFest, setSelectedFest] = useState(null);
  const [selectedEdition, setSelectedEdition] = useState(null);
  const [selectedTeamEdition, setSelectedTeamEdition] = useState(null);
  const [dates, setDates] = useState([]);
  const [editionTrash, setEditionTrash] = useState([]);
  const [editionOcs, setEditionOcs] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedNotepadId, setSelectedNotepadId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateEdition, setShowCreateEdition] = useState(false);
  const [editingEdition, setEditingEdition] = useState(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showTrash, setShowTrash] = useState(false);
  const [showOcManager, setShowOcManager] = useState(false);
  const [createNotepadOnDateOpen, setCreateNotepadOnDateOpen] = useState(false);
  const [trashError, setTrashError] = useState('');
  const [navigationReady, setNavigationReady] = useState(false);

  const { user, logout, isSuperSuperAdmin } = useAuth();

  useEffect(() => {
    let cancelled = false;

    async function loadFests() {
      try {
        setLoading(true);
        const result = await getFests();
        if (cancelled) return;

        setFests(result);

        const saved = readSavedNavigation();
        const fest = result.find((item) => item.slug === saved?.festSlug);

        if (fest) {
          setSelectedFest(fest);
          const festEditions = await getFestEditions(fest.slug);
          if (cancelled) return;
          setEditions(festEditions);

          const edition = festEditions.find(
            (item) => String(item.id) === String(saved?.editionId)
          );
          const teamEdition = festEditions.find(
            (item) => String(item.id) === String(saved?.teamEditionId)
          );

          if (teamEdition && saved?.view === 'team') {
            setSelectedTeamEdition(teamEdition);
            if (edition) setSelectedEdition(edition);
            if (/^\d{4}-\d{2}-\d{2}$/.test(saved?.date || '')) {
              setSelectedDate(saved.date);
            }
            try {
              const editionId = edition?.id || teamEdition.id;
              const [ocs, editionDates, trash] = await Promise.all([
                getEditionOCs(teamEdition.id),
                getEditionDates(editionId),
                getEditionTrash(editionId),
              ]);
              if (cancelled) return;
              setEditionOcs(ocs);
              setDates(editionDates);
              setEditionTrash(trash);
            } catch (editionLoadError) {
              if (!cancelled) setError(editionLoadError.message);
            }
          } else if (edition) {
            setSelectedEdition(edition);

            if (/^\d{4}-\d{2}-\d{2}$/.test(saved?.date || '')) {
              setSelectedDate(saved.date);
            }

            try {
              const [editionDates, trash, ocs] = await Promise.all([
                getEditionDates(edition.id),
                getEditionTrash(edition.id),
                getEditionOCs(edition.id),
              ]);
              if (cancelled) return;
              setDates(editionDates);
              setEditionTrash(trash);
              setEditionOcs(ocs);
              setTrashError('');
            } catch (editionLoadError) {
              if (!cancelled) setError(editionLoadError.message);
            }
          }
        }

      } catch (e) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) {
          setLoading(false);
          setNavigationReady(true);
        }
      }
    }

    loadFests();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!navigationReady) return;

    if (!selectedFest) {
      try {
        sessionStorage.removeItem(NAVIGATION_STORAGE_KEY);
      } catch {
        // Navigation still works when browser storage is unavailable.
      }
      return;
    }

    try {
      sessionStorage.setItem(
        NAVIGATION_STORAGE_KEY,
        JSON.stringify({
          festSlug: selectedFest.slug,
          editionId: selectedEdition?.id ?? null,
          teamEditionId: selectedTeamEdition?.id ?? null,
          view: selectedTeamEdition ? 'team' : null,
          date: selectedDate,
        })
      );
    } catch {
      // Navigation still works when browser storage is unavailable.
    }
  }, [navigationReady, selectedFest, selectedEdition, selectedTeamEdition, selectedDate, selectedNotepadId]);

  async function openFest(fest) {
    try {
      setLoading(true);
      setSelectedFest(fest);
      setSelectedEdition(null);
      setSelectedTeamEdition(null);
      setSelectedDate(null);
      setCreateNotepadOnDateOpen(false);
      setSelectedNotepadId(null);
      setEditionOcs([]);

      const result = await getFestEditions(fest.slug);
      setEditions(result);
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function openEdition(edition) {
    try {
      setLoading(true);
      const result = await getEditionDates(edition.id);
      setDates(result);
      setSelectedEdition(edition);
      setSelectedTeamEdition(null);
      setSelectedDate(null);
      setCreateNotepadOnDateOpen(false);
      setSelectedNotepadId(null);
      setError('');

      try {
        setEditionTrash(await getEditionTrash(edition.id));
        setEditionOcs(await getEditionOCs(edition.id));
        setTrashError('');
      } catch (trashLoadError) {
        setEditionTrash([]);
        setEditionOcs([]);
        setTrashError(trashLoadError.message);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  function goHome() {
    setSelectedFest(null);
    setSelectedEdition(null);
    setSelectedTeamEdition(null);
    setSelectedDate(null);
    setCreateNotepadOnDateOpen(false);
    setSelectedNotepadId(null);
    setEditions([]);
    setDates([]);
    setEditionTrash([]);
    setEditionOcs([]);
  }

  function goToEditions() {
    setSelectedEdition(null);
    setSelectedTeamEdition(null);
    setSelectedDate(null);
    setCreateNotepadOnDateOpen(false);
    setSelectedNotepadId(null);
    setEditionOcs([]);
  }

  async function openTeam(edition) {
    setSelectedTeamEdition(edition);
    setError('');
    try {
      setEditionOcs(await getEditionOCs(edition.id));
    } catch (e) {
      setEditionOcs([]);
      setError(e.message);
    }
  }

  function backFromTeam() {
    setSelectedTeamEdition(null);
  }

  async function goToDates() {
    if (selectedEdition) {
      try {
        const [nextDates, nextTrash] = await Promise.all([
          getEditionDates(selectedEdition.id),
          getEditionTrash(selectedEdition.id),
        ]);
        setDates(nextDates);
        setEditionTrash(nextTrash);
      } catch (e) {
        setError(e.message);
      }
    }
    setSelectedDate(null);
    setCreateNotepadOnDateOpen(false);
    setSelectedNotepadId(null);
  }

  function openTodayNotepads() {
    const now = new Date();
    const today = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-');

    setSelectedNotepadId(null);
    setCreateNotepadOnDateOpen(true);
    setSelectedDate(today);
  }

  function openEditionSearchResult(createdDate, notepadId) {
    setCreateNotepadOnDateOpen(false);
    setSelectedNotepadId(notepadId);
    setSelectedDate(createdDate);
  }

  async function handleEditionCreated() {
    setShowCreateEdition(false);
    setEditingEdition(null);

    if (!selectedFest) return;

    try {
      setLoading(true);
      const result = await getFestEditions(selectedFest.slug);
      setEditions(result);
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  function openEditionEditor(edition) {
    setEditingEdition(edition);
    setShowCreateEdition(true);
  }

  async function handleEditionDelete(edition) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${edition.name}"?\n\nOnly empty editions can be deleted. This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setLoading(true);
      setError('');

      await deleteFestEdition(edition.id);

      const result = await getFestEditions(selectedFest.slug);
      setEditions(result);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRestoreFromTrash(id) {
    try {
      await restoreNotepad(id);
      setEditionTrash((current) => current.filter((item) => item.id !== id));
      setTrashError('');

      if (selectedEdition) {
        try {
          setDates(await getEditionDates(selectedEdition.id));
        } catch (error) {
          setError(`Notepad restored, but dates could not refresh: ${error.message}`);
        }
      }
      setShowTrash(false);
    } catch (e) {
      setTrashError(e.message);
    }
  }

  async function handlePermanentDeleteFromTrash(id) {
    try {
      await permanentlyDeleteNotepad(id);
      setEditionTrash((current) => current.filter((item) => item.id !== id));
      setTrashError('');
    } catch (e) {
      setTrashError(e.message);
    }
  }

  async function handleAddEditionOC(name) {
    const edition = selectedEdition || selectedTeamEdition;
    if (!edition) return;
    const oc = await addEditionOC(edition.id, name);
    setEditionOcs((current) => [...current, oc]);
  }

  async function handleRemoveEditionOC(oc) {
    const edition = selectedEdition || selectedTeamEdition;
    if (!edition) return;
    await removeEditionOC(edition.id, oc.id);
    setEditionOcs((current) => current.filter((item) => item.id !== oc.id));
  }

  return (
    <main className="app-shell">
      {(!selectedDate || selectedTeamEdition) && (
        <header className="topbar">
          <div
            className="brand"
            onClick={goHome}
            style={{ cursor: 'pointer' }}
          >
            DIGITAL NOTEPAD
          </div>

          <div className="topbar-actions">
            {selectedEdition && !selectedDate && (
              <button className="create-btn" onClick={openTodayNotepads}>
                <Plus size={17} /> Create New Notepad
              </button>
            )}
            {(selectedEdition || selectedTeamEdition) && (
              <button
                className="extra-btn team-navbar-btn"
                onClick={() => openTeam(selectedTeamEdition || selectedEdition)}
              >
                <UsersRound size={16} /> The Team
              </button>
            )}
            {(selectedEdition || selectedTeamEdition) && isSuperSuperAdmin && (
              <button className="extra-btn" onClick={() => setShowOcManager(true)}>
                Add OC
              </button>
            )}
            {isSuperSuperAdmin && (
              <button className="extra-btn" onClick={() => setShowAdmin(true)}>
                Superadmins
              </button>
            )}
            <button className="extra-btn" onClick={logout}>
              Sign Out
            </button>
          </div>
        </header>
      )}

      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <div className="state">Loading...</div>
      ) : !selectedFest ? (
        <HomePage
          fests={fests}
          onOpenFest={openFest}
        />
      ) : selectedTeamEdition ? (
        <EditionTeamPage
          edition={selectedTeamEdition}
          festName={selectedFest.name}
          onBack={backFromTeam}
          canEdit={isSuperSuperAdmin}
          ocNames={editionOcs.map((oc) => oc.name)}
        />
      ) : !selectedEdition ? (
        <EditionsPage
            fest={selectedFest}
            editions={editions}
            onBack={goHome}
            onOpenEdition={openEdition}
            onCreateEdition={() => {
              setEditingEdition(null);
              setShowCreateEdition(true);
            }}
            canManageEditions={isSuperSuperAdmin}
            onDeleteEdition={handleEditionDelete}
            onEditEdition={openEditionEditor}
            />
      ) : !selectedDate ? (
        <DatesPage
          fest={selectedFest}
          edition={selectedEdition}
          dates={dates}
          onBack={goToEditions}
          onOpenDate={(date) => {
            setSelectedNotepadId(null);
            setCreateNotepadOnDateOpen(false);
            setSelectedDate(date);
          }}
          onOpenNotepad={openEditionSearchResult}
          trashCount={editionTrash.length}
          onOpenTrash={() => {
            setTrashError('');
            setShowTrash(true);
          }}
        />
      ) : (
        <NotepadsPage
          edition={selectedEdition}
          date={selectedDate}
          festName={selectedFest.name}
          onBack={goToDates}
          initialNotepadId={selectedNotepadId}
          onOpenSuperadmins={() => setShowAdmin(true)}
          onOpenOCs={() => setShowOcManager(true)}
          onOpenTeam={() => openTeam(selectedEdition)}
          ocNames={editionOcs.map((oc) => oc.name)}
          autoCreateOnMount={createNotepadOnDateOpen}
          onAutoCreateStarted={() => setCreateNotepadOnDateOpen(false)}
        />
      )}

      {showCreateEdition && isSuperSuperAdmin && (
        <CreateEditionModal
            fest={selectedFest}
            edition={editingEdition}
            onClose={() => {
              setShowCreateEdition(false);
              setEditingEdition(null);
            }}
            onCreated={handleEditionCreated}
        />
        )}

      {showAdmin && (
        <SuperadminModal
          currentUser={user}
          isSuperSuperAdmin={isSuperSuperAdmin}
          onClose={() => setShowAdmin(false)}
        />
      )}

      {showTrash && selectedEdition && !selectedDate && (
        <TrashModal
          trash={editionTrash}
          error={trashError}
          isSuperSuperAdmin={isSuperSuperAdmin}
          onClose={() => {
            setShowTrash(false);
            setTrashError('');
          }}
          onRestore={handleRestoreFromTrash}
          onPermanentDelete={handlePermanentDeleteFromTrash}
        />
      )}

      {showOcManager && (selectedEdition || selectedTeamEdition) && isSuperSuperAdmin && (
        <EditionOcsModal
          edition={selectedEdition || selectedTeamEdition}
          ocs={editionOcs}
          onAdd={handleAddEditionOC}
          onRemove={handleRemoveEditionOC}
          onClose={() => setShowOcManager(false)}
        />
      )}
    </main>
  );
}
