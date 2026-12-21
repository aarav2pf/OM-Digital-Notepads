import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';

export default function EditionOcsModal({
  edition,
  ocs,
  onAdd,
  onRemove,
  onClose,
}) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleAdd(event) {
    event.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;

    try {
      setBusy(true);
      setError('');
      await onAdd(cleanName);
      setName('');
    } catch (addError) {
      setError(addError.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove(oc) {
    if (!window.confirm(`Remove ${oc.name} from ${edition.name}'s dropdown?`)) {
      return;
    }

    try {
      setBusy(true);
      setError('');
      await onRemove(oc);
    } catch (removeError) {
      setError(removeError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop">
      <section className="oc-modal" role="dialog" aria-modal="true" aria-labelledby="oc-modal-title">
        <div className="modal-top">
          <div>
            <div className="recent-label">EDITION OC LIST</div>
            <h2 id="oc-modal-title">Add OC · {edition.name}</h2>
          </div>
          <button className="close-btn" onClick={onClose} aria-label="Close Add OC">
            <X />
          </button>
        </div>

        <p className="oc-modal-description">
          Names in this list appear in the Notepad Filled By dropdown for this edition.
        </p>

        <form className="oc-add-form" onSubmit={handleAdd}>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Enter an OC name"
            aria-label="OC name"
            maxLength={100}
          />
          <button className="primary-action" type="submit" disabled={busy || !name.trim()}>
            <Plus size={17} /> Add Name
          </button>
        </form>

        {error && <div className="validation-banner" role="alert">{error}</div>}

        <div className="oc-list-heading">CURRENT NAMES <span>{ocs.length}</span></div>
        {ocs.length === 0 ? (
          <div className="oc-list-empty">No names have been added for this edition.</div>
        ) : (
          <ul className="oc-list">
            {ocs.map((oc) => (
              <li key={oc.id}>
                <span>{oc.name}</span>
                <button
                  type="button"
                  className="oc-remove-btn"
                  onClick={() => handleRemove(oc)}
                  disabled={busy}
                  aria-label={`Remove ${oc.name}`}
                  title={`Remove ${oc.name}`}
                >
                  <Trash2 size={16} /> Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
