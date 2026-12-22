
import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Edit3,
  Trash2,
  X,
} from 'lucide-react';

import { discardEmptyNotepad, updateNotepad } from '../../api';
import {
  REQUIRED_NOTEPAD_FIELDS,
  getMissingNotepadFields,
} from '../../shared/notepadValidation.mjs';

const emptyForm = {
  college_name: '',
  event_name: '',
  team_name: '',
  team_leader_name: '',
  team_leader_contact: '',
  boys: 0,
  girls: 0,
  total_members: 0,
  mentor_name: '',
  mentor_contact: '',
  mentor_room: '',
  accommodation: '',
  transaction_id: '',
  amount_paid: '',
  oc_poc: '',
  oc_poc_contact: '',
  notepad_filled_by: '',
  duration: '',
  arrival_date: '',
  expected_departure_date: '',
  additional_remarks: '',
};

function toForm(data = {}) {
  return {
    ...emptyForm,
    college_name: data.college_name ?? '',
    event_name: data.event_name ?? '',
    team_name: data.team_name ?? '',
    team_leader_name: data.team_leader_name ?? '',
    team_leader_contact: data.team_leader_contact ?? '',
    boys: data.boys ?? 0,
    girls: data.girls ?? 0,
    total_members: data.total_members ?? 0,
    mentor_name: data.mentor_name ?? '',
    mentor_contact: data.mentor_contact ?? '',
    mentor_room: data.mentor_room ?? '',
    accommodation: data.accommodation ?? '',
    transaction_id: data.transaction_id ?? '',
    amount_paid: data.amount_paid ?? '',
    oc_poc: data.oc_poc ?? '',
    oc_poc_contact: data.oc_poc_contact ?? '',
    notepad_filled_by: data.notepad_filled_by ?? '',
    duration: data.duration ?? '',
    arrival_date: data.arrival_date
      ? String(data.arrival_date).slice(0, 10)
      : '',
    expected_departure_date: data.expected_departure_date
      ? String(data.expected_departure_date).slice(0, 10)
      : '',
    additional_remarks: data.additional_remarks ?? '',
  };
}

export default function NotepadModal({
  note,
  mode,
  onClose,
  onSaved,
  onDiscard,
  onEdit,
  onDelete,
  ocNames = [],
}) {
  const isCreate = mode === 'create';
  const editable = isCreate || mode === 'edit';

  const [form, setForm] = useState(() => toForm(note));
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(note.updated_at || note.created_at);
  const [validationMessage, setValidationMessage] = useState('');
  const [validationPosition, setValidationPosition] = useState('bottom');

  const saveTimer = useRef(null);
  const formRef = useRef(form);
  const savedFormRef = useRef(toForm(note));
  const closeRef = useRef(null);
  const latestSaveRef = useRef(Promise.resolve());
  const discardingRef = useRef(false);

  function formsAreEqual(first, second) {
    const a = toForm(first);
    const b = toForm(second);

    return Object.keys(emptyForm).every(
      (field) => String(a[field] ?? '') === String(b[field] ?? '')
    );
  }

  useEffect(() => {
    return () => clearTimeout(saveTimer.current);
  }, []);

  function missingRequiredFields(nextForm) {
    return getMissingNotepadFields(nextForm, ocNames);
  }

  function showValidation(message, position) {
    setValidationPosition(position);
    setValidationMessage(message);
  }

  function hasEnteredValue(nextForm) {
    return Object.keys(emptyForm).some((field) => {
      const value = nextForm[field];
      const emptyValue = emptyForm[field];
      if (typeof emptyValue === 'number') {
        return Number(value || 0) !== emptyValue;
      }
      return String(value ?? '').trim() !== '';
    });
  }

  async function discardEmptyDraft(position) {
    if (discardingRef.current) return;
    discardingRef.current = true;
    clearTimeout(saveTimer.current);
    setSaving(true);
    try {
      await latestSaveRef.current.catch(() => {});
      await discardEmptyNotepad(note.id);
      onDiscard?.(note.id);
      onClose();
    } catch (error) {
      showValidation(
        `Could not discard the empty notepad. ${error.message || ''}`,
        position
      );
    } finally {
      discardingRef.current = false;
      setSaving(false);
    }
  }

  async function autosave(nextForm) {
    const savePromise = latestSaveRef.current
      .catch(() => {})
      .then(async () => {
        // Don't update the server if nothing has changed.
        if (formsAreEqual(nextForm, savedFormRef.current)) {
          return null;
        }

        return updateNotepad(note.id, nextForm);
      });

    latestSaveRef.current = savePromise;
    setSaving(true);

    try {
      const updated = await savePromise;

      if (updated) {
        savedFormRef.current = toForm(updated);
        setSavedAt(updated.updated_at);
        onSaved(updated);
      }

      return updated;
    } catch (error) {
      console.error('Autosave failed:', error);
      throw error;
    } finally {
      setSaving(false);
    }
  }

  function scheduleAutosave(nextForm) {
    clearTimeout(saveTimer.current);

    saveTimer.current = setTimeout(() => {
      autosave(nextForm).catch(() => {});
    }, 1200);
  }

  function change(field, value) {
    const next = { ...formRef.current, [field]: value };

    formRef.current = next;
    setForm(next);
    setValidationMessage('');

    if (editable) {
      scheduleAutosave(next);
    }
  }

  async function closeNotepad() {
    if (isCreate && !hasEnteredValue(formRef.current)) {
      await discardEmptyDraft('top');
      return;
    }

    if (editable) {
      const missing = missingRequiredFields(formRef.current);

      if (missing.length) {
        showValidation(
          `Complete these required fields before closing: ${missing.join(', ')}.`,
          'top'
        );
        return;
      }

      clearTimeout(saveTimer.current);
      setSaving(true);

      try {
        // Wait for any autosave already in progress.
        await latestSaveRef.current.catch(() => {});

        // Save only if the current form differs from the last saved version.
        if (!formsAreEqual(formRef.current, savedFormRef.current)) {
          const updated = await updateNotepad(note.id, formRef.current);

          savedFormRef.current = toForm(updated);
          setSavedAt(updated.updated_at);
          onSaved(updated);
        }
      } catch (error) {
        showValidation(
          `Could not save the notepad. It has not been closed. ${error.message || ''}`,
          'top'
        );
        return;
      } finally {
        setSaving(false);
      }
    }

    onClose();
  }

  closeRef.current = closeNotepad;

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current?.();
      }
    }

    window.addEventListener('keydown', handleKeyDown);

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  async function manualSave() {
    if (isCreate && !hasEnteredValue(formRef.current)) {
      await discardEmptyDraft('bottom');
      return;
    }

    const missing = missingRequiredFields(formRef.current);

    if (missing.length) {
      showValidation(
        `Complete these required fields before closing: ${missing.join(', ')}.`,
        'bottom'
      );
      return;
    }

    clearTimeout(saveTimer.current);
    setSaving(true);

    try {
      // Wait for any autosave already in progress.
      await latestSaveRef.current.catch(() => {});

      // Skip the update request if nothing has changed.
      if (!formsAreEqual(formRef.current, savedFormRef.current)) {
        const updated = await updateNotepad(note.id, formRef.current);

        savedFormRef.current = toForm(updated);
        setSavedAt(updated.updated_at);
        onSaved(updated);
      }

      onClose();
    } catch (error) {
      showValidation(
        `Could not save the notepad. ${error.message || ''}`,
        'bottom'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteClick() {
    if (isCreate && !hasEnteredValue(formRef.current)) {
      await discardEmptyDraft('bottom');
      return;
    }
    setValidationPosition('bottom');
    clearTimeout(saveTimer.current);
    await latestSaveRef.current.catch(() => {});
    onDelete();
  }

  const input = (label, field, type = 'text', extra = {}) => (
    <label
      className={`field ${
        REQUIRED_NOTEPAD_FIELDS.some(([required]) => required === field)
          ? 'required-field'
          : ''
      }`}
    >
      <span>
        {label}
        {REQUIRED_NOTEPAD_FIELDS.some(([required]) => required === field) ? ' *' : ''}
      </span>

      <input
        type={type}
        value={form[field] ?? ''}
        onChange={(event) =>
          change(
            field,
            type === 'number'
              ? event.target.value === ''
                ? ''
                : Number(event.target.value)
              : event.target.value
          )
        }
        {...extra}
        placeholder={editable ? extra.placeholder : undefined}
      />
    </label>
  );

  return (
    <div className="modal-backdrop">
      <div className="notepad-modal">
        <div className="modal-top">
          <button className="back-btn" onClick={closeNotepad}>
            <ArrowLeft size={18} /> Back
          </button>

          <div className="save-state">
            {editable
              ? saving
                ? 'Saving...'
                : '✓ Autosave enabled'
              : 'View only'}
          </div>

          <button
            className="close-btn"
            onClick={closeNotepad}
            aria-label="Close notepad"
          >
            <X />
          </button>
        </div>

        {validationMessage && validationPosition === 'top' && (
          <div className="validation-banner validation-banner-top" role="alert">
            {validationMessage}
          </div>
        )}

        <div className="paper">
          <div className="paper-rings">
            {Array.from({ length: 13 }, (_, i) => (
              <span key={i}>○</span>
            ))}
          </div>

          <div className="paper-inner">
            <h1>DIGITAL NOTEPAD</h1>

            <div className="paper-grid">
              {input('College Name', 'college_name', 'text', { disabled: !editable })}
              {input('Event', 'event_name', 'text', { disabled: !editable })}
              {input('Team Name', 'team_name', 'text', { disabled: !editable })}
              {input('Team Leader Name', 'team_leader_name', 'text', { disabled: !editable })}
              {input('Team Leader Contact', 'team_leader_contact', 'tel', { disabled: !editable })}

              <div className="two-col">
                {input('Number of Boys', 'boys', 'number', { min: 0, disabled: !editable })}
                {input('Number of Girls', 'girls', 'number', { min: 0, disabled: !editable })}
              </div>

              {input('Total Members', 'total_members', 'number', { min: 0, disabled: !editable })}

              <div className="section-divider">MENTOR</div>

              {input('Mentor Name (if any)', 'mentor_name', 'text', { disabled: !editable })}
              {input('Mentor Contact', 'mentor_contact', 'tel', { disabled: !editable })}
              {input('Mentor Room', 'mentor_room', 'text', { disabled: !editable })}

              <div className="section-divider">ACCOMMODATION</div>

              <label className="field textarea-field">
                <span>Accommodation</span>
                <textarea
                  value={form.accommodation}
                  onChange={(e) => change('accommodation', e.target.value)}
                  disabled={!editable}
                  placeholder={
                    editable
                      ? 'e.g. Block 13: 103, 204\nBlock 15: 204, 304'
                      : undefined
                  }
                />
              </label>

              <div className="section-divider">PAYMENT</div>

              {input('Transaction ID', 'transaction_id', 'text', { disabled: !editable })}
              {input('Amount Paid', 'amount_paid', 'number', { min: 0, step: '0.01', disabled: !editable })}

              <div className="section-divider">OM POC</div>

              {input('OC POC', 'oc_poc', 'text', { disabled: !editable })}
              {input('OC POC Contact', 'oc_poc_contact', 'tel', { disabled: !editable })}

              <label className="field filled-by-field required-field">
                <span>Notepad Filled By *</span>

                <select
                  value={form.notepad_filled_by}
                  onChange={(e) => change('notepad_filled_by', e.target.value)}
                  disabled={!editable}
                  required
                  aria-label="Notepad Filled By"
                >
                  <option value="">Select a name</option>

                  {ocNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="section-divider">STAY</div>

              {input('Duration', 'duration', 'text', {
                disabled: !editable,
                placeholder: 'e.g. 2 nights',
              })}

              <div className="two-col">
                {input('Date of Arrival', 'arrival_date', 'date', { disabled: !editable })}
                {input('Expected Departure', 'expected_departure_date', 'date', { disabled: !editable })}
              </div>

              <div className="section-divider">ADDITIONAL REMARKS</div>

              <label className="field textarea-field">
                <span>Remarks</span>

                <textarea
                  value={form.additional_remarks}
                  onChange={(e) => change('additional_remarks', e.target.value)}
                  disabled={!editable}
                  placeholder={editable ? 'Any additional information...' : undefined}
                />
              </label>

              <div className="system-info">
                <span>
                  Created:{' '}
                  {note.created_at
                    ? new Date(note.created_at).toLocaleString('en-IN')
                    : '—'}
                </span>

                <span>
                  Last updated:{' '}
                  {savedAt
                    ? new Date(savedAt).toLocaleString('en-IN')
                    : '—'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer-stack">
          {validationMessage && validationPosition === 'bottom' && (
            <div className="validation-banner" role="alert">
              {validationMessage}
            </div>
          )}
          <div className="modal-footer modal-footer-actions">
            {editable && (
              <button
                className="primary-action"
                onClick={manualSave}
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save & Close'}
              </button>
            )}

            {!editable && (
              <button className="primary-action" onClick={onEdit}>
                <Edit3 size={15} /> Edit
              </button>
            )}

            <button className="danger-action" onClick={handleDeleteClick}>
              <Trash2 size={15} /> Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
