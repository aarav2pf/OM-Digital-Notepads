
import pool from "../config/database.js";
import { NOTEPAD_FILLED_BY_NAMES } from "../../../frontend/src/shared/notepadValidation.mjs";

// GET /api/fests
export async function getFests(req, res) {
  try {
    const result = await pool.query(`
      SELECT
        fc.id,
        fc.name,
        fc.slug,
        fc.cover_image,
        fc.created_at,
        COUNT(fe.id)::INTEGER AS edition_count
      FROM fest_categories fc
      LEFT JOIN fest_editions fe
        ON fe.category_id = fc.id
      GROUP BY fc.id
      ORDER BY fc.name ASC
    `);

    res.json({
      success: true,
      fests: result.rows,
    });
  } catch (error) {
    console.error("Failed to fetch fests:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch fests.",
    });
  }
}

// GET /api/fests/:slug/editions
export async function getFestEditions(req, res) {
  try {
    const { slug } = req.params;

    const result = await pool.query(
      `
        SELECT
          fe.id,
          fe.category_id,
          fe.name,
          fe.year,
          fe.cover_image,
          fe.created_at,
          fc.name AS fest_name,
          fc.slug AS fest_slug,
          COUNT(n.id)::INTEGER AS total_notepads
        FROM fest_editions fe
        JOIN fest_categories fc
          ON fc.id = fe.category_id
        LEFT JOIN notepads n
          ON n.fest_edition_id = fe.id
        WHERE fc.slug = $1
        GROUP BY fe.id, fc.name, fc.slug
        ORDER BY fe.year DESC, fe.created_at DESC
      `,
      [slug]
    );

    const categoryCheck = await pool.query(
      "SELECT id FROM fest_categories WHERE slug = $1",
      [slug]
    );

    if (!categoryCheck.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Fest category not found.",
      });
    }

    res.json({
      success: true,
      editions: result.rows,
    });
  } catch (error) {
    console.error("Failed to fetch editions:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch editions.",
    });
  }
}

// POST /api/fests/:slug/editions
export async function createFestEdition(req, res) {
  try {
    const { slug } = req.params;
    const { name, year, cover_image } = req.body;

    const parsedYear = Number(year);

    if (
      !name ||
      !Number.isInteger(parsedYear) ||
      parsedYear < 2000 ||
      parsedYear > 2100
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid edition name and year are required.",
      });
    }

    const category = await pool.query(
      "SELECT id FROM fest_categories WHERE slug = $1",
      [slug]
    );

    if (!category.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Fest category not found.",
      });
    }

    const result = await pool.query(
      `
        WITH new_edition AS (
          INSERT INTO fest_editions (
            category_id,
            name,
            year,
            cover_image
          )
          VALUES ($1, $2, $3, $4)
          RETURNING *
        ), seeded_ocs AS (
          INSERT INTO edition_ocs (fest_edition_id, name)
          SELECT new_edition.id, names.name
          FROM new_edition
          CROSS JOIN unnest($5::TEXT[]) AS names(name)
          RETURNING id
        )
        SELECT * FROM new_edition
      `,
      [
        category.rows[0].id,
        name.trim(),
        parsedYear,
        cover_image || null,
        NOTEPAD_FILLED_BY_NAMES,
      ]
    );

    res.status(201).json({
      success: true,
      message: "Fest edition created successfully.",
      edition: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "An edition for this fest and year already exists.",
      });
    }

    console.error("Failed to create edition:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create fest edition.",
    });
  }
}

// PUT /api/fests/editions/:id
export async function updateFestEdition(req, res) {
  try {
    const { id } = req.params;
    const { name, year, cover_image } = req.body;
    const parsedYear = Number(year);

    if (
      !/^\d+$/.test(id) ||
      !String(name || '').trim() ||
      !Number.isInteger(parsedYear) ||
      parsedYear < 2000 ||
      parsedYear > 2100
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid edition ID, name, and year are required.",
      });
    }

    const result = await pool.query(
      `
        UPDATE fest_editions
        SET name = $1,
            year = $2,
            cover_image = $3
        WHERE id = $4
        RETURNING *
      `,
      [String(name).trim(), parsedYear, String(cover_image || '').trim() || null, id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Fest edition not found.",
      });
    }

    return res.json({
      success: true,
      message: "Fest edition updated successfully.",
      edition: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "An edition for this fest and year already exists.",
      });
    }

    console.error("Failed to update edition:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update fest edition.",
    });
  }
}

// GET /api/fests/editions/:id
export async function getEditionDetails(req, res) {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
        SELECT
          fe.*,
          fc.name AS fest_name,
          fc.slug AS fest_slug
        FROM fest_editions fe
        JOIN fest_categories fc
          ON fc.id = fe.category_id
        WHERE fe.id = $1
      `,
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Fest edition not found.",
      });
    }

    res.json({
      success: true,
      edition: result.rows[0],
    });
  } catch (error) {
    console.error("Failed to fetch edition:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch edition details.",
    });
  }
}

// GET /api/fests/editions/:id/dates
export async function getEditionDates(req, res) {
  try {
    const { id } = req.params;

    const edition = await pool.query(
      "SELECT id FROM fest_editions WHERE id = $1",
      [id]
    );

    if (!edition.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Fest edition not found.",
      });
    }

    const result = await pool.query(
      `
        SELECT
          TO_CHAR((created_at AT TIME ZONE 'Asia/Kolkata')::DATE, 'YYYY-MM-DD') AS date,
          COUNT(*)::INTEGER AS notepad_count
        FROM notepads
        WHERE fest_edition_id = $1
          AND deleted_at IS NULL
        GROUP BY (created_at AT TIME ZONE 'Asia/Kolkata')::DATE
        ORDER BY date DESC
      `,
      [id]
    );

    res.json({
      success: true,
      dates: result.rows,
    });
  } catch (error) {
    console.error("Failed to fetch edition dates:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch edition dates.",
    });
  }
}

// GET /api/fests/editions/:id/notepads?date=YYYY-MM-DD
export async function getEditionNotepads(req, res) {
  try {
    const { id } = req.params;
    const { date } = req.query;

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({
        success: false,
        message: "A valid date in YYYY-MM-DD format is required.",
      });
    }

    const result = await pool.query(
      `
        SELECT *
        FROM notepads
        WHERE fest_edition_id = $1
          AND (created_at AT TIME ZONE 'Asia/Kolkata')::DATE = $2::DATE
          AND deleted_at IS NULL
        ORDER BY created_at DESC
      `,
      [id, date]
    );

    res.json({
      success: true,
      notepads: result.rows,
    });
  } catch (error) {
    console.error("Failed to fetch date notepads:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch notepads for this date.",
    });
  }
}

// GET /api/fests/editions/:id/search?query=...
export async function searchEditionNotepads(req, res) {
  try {
    const { id } = req.params;
    const query = String(req.query.query || '').trim();

    if (!/^\d+$/.test(id) || !query) {
      return res.status(400).json({
        success: false,
        message: "A valid edition and search query are required.",
      });
    }

    const result = await pool.query(
      `
        SELECT
          id,
          college_name,
          event_name,
          team_name,
          created_at,
          TO_CHAR((created_at AT TIME ZONE 'Asia/Kolkata')::DATE, 'YYYY-MM-DD') AS created_date
        FROM notepads
        WHERE fest_edition_id = $1
          AND deleted_at IS NULL
          AND (
            college_name ILIKE $2 OR
            event_name ILIKE $2 OR
            team_name ILIKE $2 OR
            CONCAT_WS(' ', college_name, event_name, team_name) ILIKE $2 OR
            CONCAT_WS(' - ', college_name, event_name, team_name) ILIKE $2
          )
        ORDER BY created_at DESC
        LIMIT 100
      `,
      [id, `%${query}%`]
    );

    return res.json({
      success: true,
      notepads: result.rows,
    });
  } catch (error) {
    console.error("Failed to search edition notepads:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to search notepads in this edition.",
    });
  }
}


// GET /api/fests/editions/:id/trash
export async function getEditionTrash(req, res) {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
        SELECT *
        FROM notepads
        WHERE fest_edition_id = $1
          AND deleted_at IS NOT NULL
        ORDER BY deleted_at DESC
      `,
      [id]
    );

    res.json({
      success: true,
      trash: result.rows,
    });
  } catch (error) {
    console.error("Failed to fetch edition trash:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch edition trash.",
    });
  }
}


// DELETE /api/fests/editions/:id
export async function deleteFestEdition(req, res) {
  const client = await pool.connect();

  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid edition ID.",
      });
    }

    await client.query("BEGIN");

    // Lock the edition while checking and deleting it.
    const edition = await client.query(
      `
        SELECT id, name, year
        FROM fest_editions
        WHERE id = $1
        FOR UPDATE
      `,
      [id]
    );

    if (!edition.rows.length) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Fest edition not found.",
      });
    }

    // Count ALL notepads, including those in Trash.
    const notepads = await client.query(
      `
        SELECT COUNT(*)::INTEGER AS count
        FROM notepads
        WHERE fest_edition_id = $1
      `,
      [id]
    );

    if (notepads.rows[0].count > 0) {
      await client.query("ROLLBACK");

      return res.status(409).json({
        success: false,
        message:
          "This edition cannot be deleted because it still contains notepads. Clear its notepads and Trash first.",
        notepad_count: notepads.rows[0].count,
      });
    }

    await client.query(
      `
        DELETE FROM fest_editions
        WHERE id = $1
      `,
      [id]
    );

    await client.query("COMMIT");

    res.json({
      success: true,
      message: "Fest edition deleted successfully.",
      edition: edition.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Failed to delete edition:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete fest edition.",
    });
  } finally {
    client.release();
  }
}
