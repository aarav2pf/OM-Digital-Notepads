import pool from '../config/database.js';

function validId(value) {
  return /^\d+$/.test(String(value || ''));
}

export async function getEditionOCs(req, res) {
  try {
    const { id } = req.params;

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid edition ID.',
      });
    }

    const edition = await pool.query(
      'SELECT id FROM fest_editions WHERE id = $1',
      [id]
    );

    if (!edition.rows.length) {
      return res.status(404).json({
        success: false,
        message: 'Fest edition not found.',
      });
    }

    const result = await pool.query(
      `
        SELECT id, name, created_at
        FROM edition_ocs
        WHERE fest_edition_id = $1
        ORDER BY created_at ASC, id ASC
      `,
      [id]
    );

    return res.json({ success: true, ocs: result.rows });
  } catch (error) {
    console.error('Failed to fetch edition OC names:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch OC names for this edition.',
    });
  }
}

export async function addEditionOC(req, res) {
  try {
    const { id } = req.params;
    const name = String(req.body.name || '').trim();

    if (!validId(id) || !name) {
      return res.status(400).json({
        success: false,
        message: 'A valid edition and OC name are required.',
      });
    }

    const result = await pool.query(
      `
        INSERT INTO edition_ocs (fest_edition_id, name)
        SELECT fe.id, $2
        FROM fest_editions fe
        WHERE fe.id = $1
        RETURNING id, name, created_at
      `,
      [id, name]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: 'Fest edition not found.',
      });
    }

    return res.status(201).json({
      success: true,
      message: 'OC name added to this edition.',
      oc: result.rows[0],
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        success: false,
        message: 'That OC name is already in this edition list.',
      });
    }

    console.error('Failed to add edition OC name:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to add OC name.',
    });
  }
}

export async function removeEditionOC(req, res) {
  try {
    const { id, ocId } = req.params;

    if (!validId(id) || !validId(ocId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid edition or OC name ID.',
      });
    }

    const result = await pool.query(
      `
        DELETE FROM edition_ocs
        WHERE fest_edition_id = $1
          AND id = $2
        RETURNING id
      `,
      [id, ocId]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: 'OC name not found in this edition list.',
      });
    }

    return res.json({
      success: true,
      message: 'OC name removed from this edition.',
      id: result.rows[0].id,
    });
  } catch (error) {
    console.error('Failed to remove edition OC name:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to remove OC name.',
    });
  }
}
