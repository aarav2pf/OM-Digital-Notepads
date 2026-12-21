import { useState } from 'react';
import { X } from 'lucide-react';
import { createFestEdition, updateFestEdition } from '../../api';

export default function CreateEditionModal({ fest, edition, onClose, onCreated }) {
  const isEditing = Boolean(edition);
  const [name, setName] = useState(edition?.name || '');
  const [year, setYear] = useState(edition?.year || new Date().getFullYear());
  const [coverImage, setCoverImage] = useState(edition?.cover_image || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();

    if (!name.trim() || !year) {
      setError('Please enter an edition name and year.');
      return;
    }

    try {
      setSaving(true);
      setError('');

      const values = {
        name: name.trim(),
        year: Number(year),
        cover_image: coverImage.trim() || null,
      };

      if (isEditing) {
        await updateFestEdition(edition.id, values);
      } else {
        await createFestEdition(fest.slug, values);
      }

      await onCreated();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop">
      <div className="edition-modal">
        <div className="modal-top">
          <div>
            <div className="recent-label">
              {isEditing ? 'EDIT EDITION' : 'NEW EDITION'}
            </div>
            <h2>{isEditing ? `Edit ${edition.name}` : `Create ${fest.name} Edition`}</h2>
          </div>

          <button
            className="close-btn"
            onClick={onClose}
            aria-label="Close"
          >
            <X />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <label className="field">
            <span>Edition Name *</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. TechTatva 2027"
              required
            />
          </label>

          <label className="field">
            <span>Year *</span>
            <input
              type="number"
              min="2000"
              max="2100"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              required
            />
          </label>

          <label className="field">
            <span>Cover Image URL</span>
            <input
              type="url"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              placeholder="https://example.com/image.jpg"
            />
          </label>

          {coverImage.trim() && (
            <div className="edition-image-preview">
              <img
                src={coverImage}
                alt="Edition cover preview"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
                onLoad={(e) => {
                  e.currentTarget.style.display = 'block';
                }}
              />
            </div>
          )}

          {error && (
            <div className="validation-banner" role="alert">
              {error}
            </div>
          )}

          <div className="confirm-actions">
            <button type="button" onClick={onClose}>
              Cancel
            </button>

            <button
              className="primary-action"
              type="submit"
              disabled={saving}
            >
              {saving
                ? isEditing ? 'Saving...' : 'Creating...'
                : isEditing ? 'Save Changes' : 'Create Edition'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
