
import { useEffect, useState } from 'react';
import { ArrowLeft, X } from 'lucide-react';

import {
  addSuperadmin,
  getSuperadmins,
  removeSuperadmin,
} from '../../api';

export default function SuperadminModal({
  currentUser,
  isSuperSuperAdmin,
  onClose,
}) {
  const [admins, setAdmins] = useState([]);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    getSuperadmins()
      .then(setAdmins)
      .catch((e) => setMessage(e.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleAdd(e) {
    e.preventDefault();

    if (!isSuperSuperAdmin || !email.trim()) {
      return;
    }

    try {
      const admin = await addSuperadmin(email.trim());

      setAdmins((current) => [
        admin,
        ...current.filter((item) => item.id !== admin.id),
      ]);

      setEmail('');
      setMessage('Superadmin added.');
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function handleRemove(id) {
    if (!isSuperSuperAdmin) {
      return;
    }

    try {
      const admin = await removeSuperadmin(id);

      setAdmins((current) =>
        current.map((item) => item.id === admin.id ? admin : item)
      );

      setMessage('Superadmin deactivated.');
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <div className="modal-backdrop solid-modal-backdrop">
      <div className="admin-modal">
        <div className="modal-top">
          <button className="back-btn" onClick={onClose}>
            <ArrowLeft size={18} /> Back
          </button>

          <span className="save-state">Superadmin management</span>

          <button className="close-btn" onClick={onClose}>
            <X />
          </button>
        </div>

        <div className="admin-content">
          <div className="recent-label">SUPERADMINS</div>

          {isSuperSuperAdmin && (
            <form className="admin-form" onSubmit={handleAdd}>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter Gmail address"
                autoComplete="off"
                required
              />
              <button className="primary-action" type="submit">
                Add
              </button>
            </form>
          )}

          {message && <div className="admin-message">{message}</div>}

          {loading ? (
            <div className="state">Loading...</div>
          ) : (
            <div className="admin-list">
              {admins.map((admin) => (
                <div className="admin-item" key={admin.id}>
                  <span>{admin.email}</span>
                  <span className="admin-status">
                    {admin.is_active ? 'Active' : 'Inactive'}
                  </span>

                  {isSuperSuperAdmin &&
                    admin.is_active &&
                    admin.email?.toLowerCase() !==
                      currentUser?.email?.toLowerCase() && (
                      <button
                        className="admin-remove"
                        onClick={() => handleRemove(admin.id)}
                      >
                        Remove
                      </button>
                    )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
