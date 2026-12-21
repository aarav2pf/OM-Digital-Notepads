import pool from '../config/database.js';

const configuredRetentionDays = Number(process.env.TRASH_RETENTION_DAYS ?? 7);
export const TRASH_RETENTION_DAYS =
  Number.isInteger(configuredRetentionDays) && configuredRetentionDays > 0
    ? configuredRetentionDays
    : 7;

const CLEANUP_INTERVAL_MS = 24 * 60 * 60 * 1000;

export async function cleanupExpiredTrash() {
  try {
    const result = await pool.query(
      `
        DELETE FROM notepads
        WHERE deleted_at IS NOT NULL
          AND deleted_at <= NOW() - make_interval(days => $1::INTEGER)
      `,
      [TRASH_RETENTION_DAYS]
    );

    console.log(
      `Trash cleanup permanently deleted ${result.rowCount} expired notepad(s).`
    );
    return result.rowCount;
  } catch (error) {
    console.error('Trash cleanup failed:', error.message);
    return null;
  }
}

export function startTrashCleanup() {
  void cleanupExpiredTrash();

  const interval = setInterval(() => {
    void cleanupExpiredTrash();
  }, CLEANUP_INTERVAL_MS);

  interval.unref?.();
}
