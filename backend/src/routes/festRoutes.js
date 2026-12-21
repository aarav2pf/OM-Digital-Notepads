
import express from "express";

import {
  getFests,
  getFestEditions,
  createFestEdition,
  updateFestEdition,
  deleteFestEdition,
  getEditionDetails,
  getEditionDates,
  getEditionNotepads,
  searchEditionNotepads,
  getEditionTrash,
} from "../controllers/festController.js";

import {
  requireSuperadmin,
  requireSuperSuperAdmin,
} from "../middleware/authMiddleware.js";
import {
  getEditionOCs,
  addEditionOC,
  removeEditionOC,
} from "../controllers/editionOcController.js";
import { getEditionTeam, saveEditionTeam } from "../controllers/editionTeamController.js";

const router = express.Router();

router.use(requireSuperadmin);

router.get("/", getFests);
router.get("/:slug/editions", getFestEditions);

router.post(
  "/:slug/editions",
  requireSuperSuperAdmin,
  createFestEdition
);

router.put(
  "/editions/:id",
  requireSuperSuperAdmin,
  updateFestEdition
);

router.delete(
  "/editions/:id",
  requireSuperSuperAdmin,
  deleteFestEdition
);

router.get("/editions/:id", getEditionDetails);
router.get("/editions/:id/dates", getEditionDates);
router.get("/editions/:id/notepads", getEditionNotepads);
router.get("/editions/:id/search", searchEditionNotepads);
router.get("/editions/:id/trash", getEditionTrash);
router.get("/editions/:id/ocs", getEditionOCs);
router.post("/editions/:id/ocs", requireSuperSuperAdmin, addEditionOC);
router.delete("/editions/:id/ocs/:ocId", requireSuperSuperAdmin, removeEditionOC);
router.get("/editions/:id/team", getEditionTeam);
router.put("/editions/:id/team", requireSuperSuperAdmin, saveEditionTeam);

export default router;
