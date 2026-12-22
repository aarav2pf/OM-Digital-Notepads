
import { supabase } from './lib/supabase';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

async function request(path, options = {}) {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    throw new Error('Authentication required.');
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }

  return data;
}

export async function requestAuthorization(accessToken) {
  const response = await fetch(`${API_URL}/api/auth/me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || 'Access denied.');
  }

  return data;
}

// Existing notepad APIs

export async function getNotepads() {
  const data = await request('/api/notepads');
  return data.notepads || [];
}

export async function getTrash() {
  const data = await request('/api/notepads/trash');
  return data.notepads || [];
}

export async function createNotepad(festEditionId) {
  const data = await request('/api/notepads', {
    method: 'POST',
    body: JSON.stringify({
      fest_edition_id: festEditionId,
    }),
  });

  return data.notepad;
}

export async function updateNotepad(id, patch) {
  const data = await request(`/api/notepads/${id}`, {
    method: 'PUT',
    body: JSON.stringify(patch),
  });

  return data.notepad;
}

export async function deleteNotepad(id) {
  const data = await request(`/api/notepads/${id}`, {
    method: 'DELETE',
  });

  return data.notepad;
}

export async function discardEmptyNotepad(id) {
  return request(`/api/notepads/${id}/empty`, { method: 'DELETE' });
}

export async function restoreNotepad(id) {
  const data = await request(`/api/notepads/${id}/restore`, {
    method: 'PATCH',
  });

  return data.notepad;
}

export async function permanentlyDeleteNotepad(id) {
  const data = await request(`/api/notepads/${id}/permanent`, {
    method: 'DELETE',
  });

  return data;
}

// Superadmin APIs

export async function getSuperadmins() {
  const data = await request('/api/superadmins');
  return data.superadmins || [];
}

export async function addSuperadmin(email) {
  const data = await request('/api/superadmins', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });

  return data.superadmin;
}

export async function removeSuperadmin(id) {
  const data = await request(`/api/superadmins/${id}`, {
    method: 'DELETE',
  });

  return data.superadmin;
}

// Fest APIs

export async function getFests() {
  const data = await request('/api/fests');
  return data.fests || [];
}

export async function getFestEditions(slug) {
  const data = await request(
    `/api/fests/${encodeURIComponent(slug)}/editions`
  );

  return data.editions || [];
}

export async function createFestEdition(slug, edition) {
  const data = await request(
    `/api/fests/${encodeURIComponent(slug)}/editions`,
    {
      method: 'POST',
      body: JSON.stringify(edition),
    }
  );

  return data.edition;
}

export async function updateFestEdition(id, edition) {
  const data = await request(`/api/fests/editions/${id}`, {
    method: 'PUT',
    body: JSON.stringify(edition),
  });

  return data.edition;
}

export async function deleteFestEdition(id) {
  const data = await request(`/api/fests/editions/${id}`, {
    method: 'DELETE',
  });

  return data;
}

export async function getEditionDetails(id) {
  const data = await request(`/api/fests/editions/${id}`);
  return data.edition;
}

export async function getEditionDates(id) {
  const data = await request(`/api/fests/editions/${id}/dates`);
  return data.dates || [];
}

export async function getEditionNotepads(id, date) {
  const params = new URLSearchParams({ date });

  const data = await request(
    `/api/fests/editions/${id}/notepads?${params.toString()}`
  );

  return data.notepads || [];
}

export async function searchEditionNotepads(id, query) {
  const params = new URLSearchParams({ query });
  const data = await request(
    `/api/fests/editions/${id}/search?${params.toString()}`
  );

  return data.notepads || [];
}



export async function getEditionTrash(id) {
  const data = await request(`/api/fests/editions/${id}/trash`);
  return data.trash || [];
}

export async function getEditionOCs(id) {
  const data = await request(`/api/fests/editions/${id}/ocs`);
  return data.ocs || [];
}

export async function addEditionOC(id, name) {
  const data = await request(`/api/fests/editions/${id}/ocs`, {
    method: 'POST',
    body: JSON.stringify({ name }),
  });

  return data.oc;
}

export async function removeEditionOC(id, ocId) {
  return request(`/api/fests/editions/${id}/ocs/${ocId}`, {
    method: 'DELETE',
  });
}

export async function getEditionTeam(id) {
  const data = await request(`/api/fests/editions/${id}/team`);
  return data.team;
}

export async function saveEditionTeam(id, team) {
  const data = await request(`/api/fests/editions/${id}/team`, {
    method: 'PUT',
    body: JSON.stringify(team),
  });
  return data.team;
}

export async function uploadEditionTeamPhoto(editionId, file) {
  const allowedTypes = new Set([
    'image/avif',
    'image/gif',
    'image/jpeg',
    'image/png',
    'image/webp',
  ]);
  if (!allowedTypes.has(file?.type)) {
    throw new Error('Choose a JPG, PNG, WebP, GIF, or AVIF image.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Choose an image smaller than 15 MB.');
  }

  const extensionByType = {
    'image/avif': 'avif',
    'image/gif': 'gif',
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  };
  const fileId = globalThis.crypto?.randomUUID?.()
    || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const path = `editions/${editionId}/${fileId}.${extensionByType[file.type]}`;
  const { error } = await supabase.storage
    .from('team-photos')
    .upload(path, file, {
      cacheControl: '3600',
      contentType: file.type,
      upsert: false,
    });

  if (error) {
    throw new Error(error.message || 'Could not upload the image.');
  }

  return supabase.storage.from('team-photos').getPublicUrl(path).data.publicUrl;
}
