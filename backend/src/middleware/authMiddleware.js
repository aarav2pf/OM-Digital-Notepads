
import { createClient } from "@supabase/supabase-js";
import pool from "../config/database.js";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_PUBLISHABLE_KEY
);

// Comma-separated list of elevated accounts.
// Falls back to the existing account if the variable is not configured.
const configuredSuperSuperAdmins =
  process.env.SUPER_SUPER_ADMIN_EMAILS ||
  "aaravsadhu7@gmail.com";

export const SUPER_SUPER_ADMIN_EMAILS = new Set(
  configuredSuperSuperAdmins
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
);

export function isSuperSuperAdminEmail(email) {
  return SUPER_SUPER_ADMIN_EMAILS.has(
    email?.trim().toLowerCase()
  );
}

export async function requireSuperadmin(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const token = authHeader.replace("Bearer ", "");

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);

    if (error || !user) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired authentication token.",
      });
    }

    const result = await pool.query(
      `
        SELECT *
        FROM superadmins
        WHERE LOWER(email) = LOWER($1)
          AND is_active = TRUE
      `,
      [user.email]
    );

    const configuredSuperSuperAdmin = isSuperSuperAdminEmail(user.email);

    // Configured Super Superadmins are the bootstrap owners of the admin
    // roster. Let them in even when a local database is missing their row.
    if (!result.rows.length && !configuredSuperSuperAdmin) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You are not a Superadmin.",
      });
    }

    req.user = user;
    req.superadmin = result.rows[0] || {
      id: null,
      email: user.email,
      is_active: true,
      configured: true,
    };
    req.isSuperSuperAdmin = configuredSuperSuperAdmin;

    next();
  } catch (error) {
    console.error("Authentication error:", error);

    res.status(500).json({
      success: false,
      message: "Authentication service error.",
    });
  }
}

export function requireSuperSuperAdmin(req, res, next) {
  if (!req.isSuperSuperAdmin) {
    return res.status(403).json({
      success: false,
      message: "Only a Super Superadmin can perform this action.",
    });
  }

  next();
}
