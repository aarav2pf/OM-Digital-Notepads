import express from "express";

import {
  getNotepads,
  getTrash,
  createNotepad,
  updateNotepad,
  deleteNotepad,
  discardEmptyNotepad,
  restoreNotepad,
  permanentlyDeleteNotepad,
} from "../controllers/notepadController.js";

import {
  requireSuperadmin,
  requireSuperSuperAdmin,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(requireSuperadmin);

router.get("/", getNotepads);
router.get("/trash", getTrash);
router.post("/", createNotepad);
router.put("/:id", updateNotepad);
router.delete("/:id", deleteNotepad);
router.delete("/:id/empty", discardEmptyNotepad);
router.delete("/:id/permanent", requireSuperSuperAdmin, permanentlyDeleteNotepad);
router.patch("/:id/restore", restoreNotepad);

export default router;
