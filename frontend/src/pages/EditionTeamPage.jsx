import { useEffect, useState } from 'react';
import { ArrowLeft, Plus, Save, Trash2, X } from 'lucide-react';

import {
  getEditionTeam,
  saveEditionTeam,
  uploadEditionTeamPhoto,
} from '../api';

const emptyTeam = () => ({
  main_photo_url: '',
  ccs: [],
  oc_names: [],
  oc_group_photos: ['', '', ''],
});

function Photo({ src, alt, className = '', placeholderText = alt }) {
  if (src) {
    return (
      <img
        className={className}
        src={src}
        alt={alt}
        loading="lazy"
      />
    );
  }

  return (
    <div className={`${className} team-photo-placeholder`}>
      {placeholderText}
    </div>
  );
}

export default function EditionTeamPage({
  edition,
  festName,
  onBack,
  canEdit,
  ocNames = [],
}) {
  const [team, setTeam] = useState(emptyTeam);
  const [draft, setDraft] = useState(emptyTeam);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState('');

  useEffect(() => {
    let active = true;

    getEditionTeam(edition.id)
      .then((value) => {
        if (!active) return;

        const normalized = {
          ...emptyTeam(),
          ...value,
          oc_group_photos: [
            ...(value.oc_group_photos || []),
            '',
            '',
          ].slice(0, 3),
        };

        setTeam(normalized);
        setDraft(normalized);
      })
      .catch((fetchError) => {
        if (active) setError(fetchError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [edition.id]);

  useEffect(() => {
    setTeam((current) => ({ ...current, oc_names: ocNames }));
  }, [ocNames]);

  function beginEditing() {
    setDraft({
      ...team,
      ccs: team.ccs.map((cc) => ({ ...cc })),
      oc_group_photos: [...team.oc_group_photos],
    });
    setEditing(true);
    setError('');
  }

  async function save() {
    setSaving(true);
    setError('');

    try {
      const saved = await saveEditionTeam(edition.id, draft);
      setTeam(saved);
      setDraft(saved);
      setEditing(false);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  function updateCc(index, key, value) {
    setDraft((current) => ({
      ...current,
      ccs: current.ccs.map((cc, ccIndex) =>
        ccIndex === index ? { ...cc, [key]: value } : cc
      ),
    }));
  }

  async function handleImageUpload(event, key, onUploaded) {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) return;

    setUploading(key);
    setError('');

    try {
      const photoUrl = await uploadEditionTeamPhoto(edition.id, file);
      onUploaded(photoUrl);
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setUploading('');
    }
  }

  function updateOcPhoto(index, value) {
    setDraft((current) => ({
      ...current,
      oc_group_photos: current.oc_group_photos.map((photo, photoIndex) =>
        photoIndex === index ? value : photo
      ),
    }));
  }

  function removeCc(index) {
    setDraft((current) => ({
      ...current,
      ccs: current.ccs.filter((_, ccIndex) => ccIndex !== index),
    }));
  }

  function addCc() {
    setDraft((current) => ({
      ...current,
      ccs: [...current.ccs, { name: '', photo_url: '' }],
    }));
  }

  return (
    <section className="content team-page">
      <div className="team-page-toolbar">
        <button className="back-btn" onClick={onBack}>
          <ArrowLeft size={17} />
          {festName} Editions
        </button>

        {canEdit && !editing && (
          <button className="team-edit-action" onClick={beginEditing}>
            Edit Team
          </button>
        )}

        {canEdit && editing && (
          <div className="team-edit-actions">
            <button
              className="team-cancel-action"
              onClick={() => {
                setEditing(false);
                setError('');
              }}
            >
              <X size={16} />
              Cancel
            </button>
            <button
              className="team-save-action"
              disabled={saving || Boolean(uploading)}
              onClick={save}
            >
              <Save size={16} />
              {saving ? 'Saving...' : 'Save Team'}
            </button>
          </div>
        )}
      </div>

      <div className="team-title-row">
        <span className="recent-label">{edition.name}</span>
        <h1>The Team</h1>
        <p>Meet the people behind {edition.name}.</p>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <div className="state">Loading team...</div>
      ) : editing ? (
        <section className="team-editor panel">
          <h2>OM {edition.name}</h2>
          <label>
            Photo URL
            <input
              value={draft.main_photo_url}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  main_photo_url: event.target.value,
                })
              }
              placeholder="Paste a URL or choose a local image"
            />
          </label>
          <label className="team-upload-control">
            {uploading === 'main'
              ? 'Uploading image...'
              : 'Choose image from device'}
            <input
              type="file"
              accept="image/avif,image/gif,image/jpeg,image/png,image/webp"
              disabled={Boolean(uploading)}
              onChange={(event) =>
                handleImageUpload(event, 'main', (photoUrl) =>
                  setDraft((current) => ({
                    ...current,
                    main_photo_url: photoUrl,
                  }))
                )
              }
            />
          </label>

          <h2>CCs</h2>
          <div className="team-editor-ccs">
            {draft.ccs.map((cc, index) => (
              <div className="team-editor-cc" key={cc.id || `new-${index}`}>
                <label>
                  Name
                  <input
                    value={cc.name || ''}
                    onChange={(event) =>
                      updateCc(index, 'name', event.target.value)
                    }
                    placeholder="CC name"
                  />
                </label>

                <label>
                  Photo URL
                  <input
                    value={cc.photo_url || ''}
                    onChange={(event) =>
                      updateCc(index, 'photo_url', event.target.value)
                    }
                    placeholder="Paste a URL or choose a local image"
                  />
                  <span className="team-upload-control">
                    {uploading === `cc-${index}`
                      ? 'Uploading image...'
                      : 'Choose image from device'}
                    <input
                      type="file"
                      accept="image/avif,image/gif,image/jpeg,image/png,image/webp"
                      disabled={Boolean(uploading)}
                      onChange={(event) =>
                        handleImageUpload(event, `cc-${index}`, (photoUrl) =>
                          updateCc(index, 'photo_url', photoUrl)
                        )
                      }
                    />
                  </span>
                </label>

                <button
                  className="team-remove-action"
                  onClick={() => removeCc(index)}
                >
                  <Trash2 size={16} />
                  Remove
                </button>
              </div>
            ))}
          </div>

          <button className="team-add-action" onClick={addCc}>
            <Plus size={16} />
            Add CC
          </button>

          <div className="team-editor-photos">
            {draft.oc_group_photos.map((url, index) => (
              <label key={index}>
                Group photo {index + 1}
                <input
                  value={url || ''}
                  onChange={(event) =>
                    updateOcPhoto(index, event.target.value)
                  }
                  placeholder="Paste a URL or choose a local image"
                />
                <span className="team-upload-control">
                  {uploading === `oc-${index}`
                    ? 'Uploading image...'
                    : 'Choose image from device'}
                  <input
                    type="file"
                    accept="image/avif,image/gif,image/jpeg,image/png,image/webp"
                    disabled={Boolean(uploading)}
                    onChange={(event) =>
                      handleImageUpload(event, `oc-${index}`, (photoUrl) =>
                        updateOcPhoto(index, photoUrl)
                      )
                    }
                  />
                </span>
              </label>
            ))}
          </div>

          <p className="team-editor-note">
            OC names come from this edition&apos;s Add OC list.
          </p>
        </section>
      ) : (
        <>
          <section className="team-main-photo-block">
            <div className="team-section-heading">
              <h2>OM {edition.name}</h2>
            </div>
            <Photo
              src={team.main_photo_url}
              alt={`OM ${edition.name}`}
              className="team-main-photo"
            />
          </section>

          <section className="team-section">
            <div className="team-section-heading">
              <h2>CCs</h2>
              <span>{team.ccs.length} members</span>
            </div>

            {team.ccs.length ? (
              <div className="team-cc-grid">
                {team.ccs.map((cc) => (
                  <article className="team-cc-card" key={cc.id}>
                    <Photo
                      src={cc.photo_url}
                      alt={cc.name || 'CC'}
                      className="team-cc-photo"
                    />
                    {cc.name && <h3>{cc.name}</h3>}
                  </article>
                ))}
              </div>
            ) : (
              <p className="team-empty">CC profiles will appear here.</p>
            )}
          </section>

          <section className="team-section">
            <div className="team-section-heading">
              <h2>OCs</h2>
              <span>{team.oc_names.length} members</span>
            </div>

            {team.oc_names.length ? (
              <div className="team-oc-names">
                {team.oc_names.map((name, index) => (
                  <span key={`${name}-${index}`}>{name}</span>
                ))}
              </div>
            ) : (
              <p className="team-empty">
                OC names have not been added to this edition yet.
              </p>
            )}

            <div className="team-oc-photo-grid">
              {team.oc_group_photos.map((url, index) => (
                <Photo
                  key={index}
                  src={url}
                  alt={`OC Group Photo ${index + 1}`}
                  placeholderText=""
                  className="team-oc-photo"
                />
              ))}
            </div>
          </section>
        </>
      )}
    </section>
  );
}
