import pool from '../config/database.js';

function validId(value) {
  return /^\d+$/.test(String(value || ''));
}

async function readTeam(db, id) {
  const [profileResult, ccsResult, namesResult, photosResult] = await Promise.all([
    db.query(
      'SELECT main_photo_url FROM edition_team_profiles WHERE fest_edition_id = $1',
      [id]
    ),
    db.query(
      `SELECT id, name, photo_url, sort_order FROM edition_team_ccs
       WHERE fest_edition_id = $1 ORDER BY sort_order, id`,
      [id]
    ),
    db.query(
      'SELECT name FROM edition_ocs WHERE fest_edition_id = $1 ORDER BY created_at, id',
      [id]
    ),
    db.query(
      'SELECT slot, photo_url FROM edition_team_oc_photos WHERE fest_edition_id = $1 ORDER BY slot',
      [id]
    ),
  ]);
  const photos = [null, null, null];
  for (const row of photosResult.rows) photos[row.slot - 1] = row.photo_url;
  return {
    main_photo_url: profileResult.rows[0]?.main_photo_url || '',
    ccs: ccsResult.rows,
    oc_names: namesResult.rows.map((row) => row.name),
    oc_group_photos: photos,
  };
}

export async function getEditionTeam(req, res) {
  const { id } = req.params;
  if (!validId(id)) return res.status(400).json({ success: false, message: 'Invalid edition ID.' });
  try {
    const exists = await pool.query('SELECT id FROM fest_editions WHERE id = $1', [id]);
    if (!exists.rows.length) return res.status(404).json({ success: false, message: 'Fest edition not found.' });
    return res.json({ success: true, team: await readTeam(pool, id) });
  } catch (error) {
    console.error('Failed to load edition team:', error);
    return res.status(500).json({ success: false, message: 'Failed to load the team page.' });
  }
}

export async function saveEditionTeam(req, res) {
  const { id } = req.params;
  if (!validId(id)) return res.status(400).json({ success: false, message: 'Invalid edition ID.' });

  const mainPhoto = String(req.body.main_photo_url || '').trim();
  const ccs = req.body.ccs;
  const ocPhotos = req.body.oc_group_photos;
  if (mainPhoto.length > 2000 || !Array.isArray(ccs) || ccs.length > 200 ||
      !Array.isArray(ocPhotos) || ocPhotos.length !== 3) {
    return res.status(400).json({ success: false, message: 'Invalid team details.' });
  }
  const normalizedCcs = [];
  for (const item of ccs) {
    const name = String(item?.name || '').trim();
    const photoUrl = String(item?.photo_url || '').trim();
    if (name.length > 120 || photoUrl.length > 2000) {
      return res.status(400).json({ success: false, message: 'A CC name or photo URL is too long.' });
    }
    if (name || photoUrl) normalizedCcs.push({ name: name || null, photoUrl: photoUrl || null });
  }
  const normalizedPhotos = ocPhotos.map((url) => String(url || '').trim());
  if (normalizedPhotos.some((url) => url.length > 2000)) {
    return res.status(400).json({ success: false, message: 'An OC group photo URL is too long.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const exists = await client.query('SELECT id FROM fest_editions WHERE id = $1', [id]);
    if (!exists.rows.length) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Fest edition not found.' });
    }
    await client.query(
      `INSERT INTO edition_team_profiles (fest_edition_id, main_photo_url, updated_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (fest_edition_id) DO UPDATE SET main_photo_url = EXCLUDED.main_photo_url, updated_at = NOW()`,
      [id, mainPhoto]
    );
    await client.query('DELETE FROM edition_team_ccs WHERE fest_edition_id = $1', [id]);
    for (const [index, cc] of normalizedCcs.entries()) {
      await client.query(
        'INSERT INTO edition_team_ccs (fest_edition_id, name, photo_url, sort_order) VALUES ($1, $2, $3, $4)',
        [id, cc.name, cc.photoUrl, index]
      );
    }
    await client.query('DELETE FROM edition_team_oc_photos WHERE fest_edition_id = $1', [id]);
    for (const [index, photoUrl] of normalizedPhotos.entries()) {
      if (photoUrl) {
        await client.query(
          'INSERT INTO edition_team_oc_photos (fest_edition_id, slot, photo_url) VALUES ($1, $2, $3)',
          [id, index + 1, photoUrl]
        );
      }
    }
    const team = await readTeam(client, id);
    await client.query('COMMIT');
    return res.json({ success: true, team });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Failed to save edition team:', error);
    return res.status(500).json({ success: false, message: 'Failed to save the team page.' });
  } finally {
    client.release();
  }
}
