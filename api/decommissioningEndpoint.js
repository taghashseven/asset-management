import express from "express";
import multer from "multer";
import { randomUUID } from "crypto";
import fs from "fs/promises";
import path from "path";
import {
  createDecommissioningRecord,
  getAllDecommissioningRecords,
  getDecommissioningRecordById,
  updateDecommissioningRecord
} from "../database/decommissioning.js";

const router = express.Router();
const uploadDir = path.resolve("public", "decommissioning");
const imageExtensions = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
  "image/heic": ".heic",
  "image/heif": ".heif"
};

const uploadImages = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => {
      fs.mkdir(uploadDir, { recursive: true })
        .then(() => callback(null, uploadDir))
        .catch(callback);
    },
    filename: (_req, file, callback) => {
      callback(null, `${randomUUID()}${imageExtensions[file.mimetype]}`);
    }
  }),
  limits: {
    files: 50,
    fileSize: 10 * 1024 * 1024
  },
  fileFilter: (_req, file, callback) => {
    if (!imageExtensions[file.mimetype]) {
      return callback(new Error("Only JPEG, PNG, WebP, GIF, AVIF, HEIC, and HEIF images are allowed"));
    }
    callback(null, true);
  }
}).array("images", 50);

async function removeUploadedFiles(files = []) {
  await Promise.all(files.map(file => fs.unlink(file.path).catch(() => {})));
}

function parseSpecifications(value) {
  if (value === undefined || value === "") return null;
  if (typeof value !== "string") return value;

  try {
    return JSON.parse(value);
  } catch {
    throw new Error("specifications must be valid JSON");
  }
}

function parseRecordInput(req) {
  const estimatedMarketValue = req.body.estimated_market_value === undefined || req.body.estimated_market_value === ""
    ? null
    : Number(req.body.estimated_market_value);

  if (estimatedMarketValue !== null && (!Number.isFinite(estimatedMarketValue) || estimatedMarketValue < 0)) {
    throw new Error("estimated_market_value must be a non-negative number");
  }

  const currency = estimatedMarketValue === null ? null : req.body.currency?.trim() || null;
  if (estimatedMarketValue !== null && !currency) {
    throw new Error("currency is required when estimated_market_value is provided");
  }

  return {
    item_name: req.body.item_name,
    asset_type: req.body.asset_type || null,
    asset_id: req.body.asset_id || null,
    serial_number: req.body.serial_number || null,
    description: req.body.description || null,
    specifications: parseSpecifications(req.body.specifications),
    estimated_market_value: estimatedMarketValue,
    currency,
    decommission_date: req.body.decommission_date || null,
    reason: req.body.reason || null,
    condition: req.body.condition || null,
    images: (req.files || []).map(file => ({
      path: `/decommissioning/${file.filename}`,
      diskPath: file.path
    }))
  };
}

router.get("/", async (_req, res) => {
  try {
    res.json(await getAllDecommissioningRecords());
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const record = await getDecommissioningRecordById(req.params.id);
    if (!record) return res.status(404).json({ error: "Decommissioning record not found" });
    res.json(record);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /api/decommissioning:
 *   post:
 *     summary: Create a decommissioning record
 *     description: Create a standalone record or optionally link it to an existing inventory item. Upload up to 50 images.
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [item_name]
 *             properties:
 *               item_name:
 *                 type: string
 *               asset_type:
 *                 type: string
 *                 enum: [computer, monitor, printer, other_equipment]
 *               asset_id:
 *                 type: integer
 *               serial_number:
 *                 type: string
 *               description:
 *                 type: string
 *               specifications:
 *                 type: string
 *                 description: JSON-encoded specifications
 *               estimated_market_value:
 *                 type: number
 *               currency:
 *                 type: string
 *                 description: Required when estimated_market_value is provided
 *               decommission_date:
 *                 type: string
 *                 format: date
 *               reason:
 *                 type: string
 *               condition:
 *                 type: string
 *               images:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *     responses:
 *       201:
 *         description: Decommissioning record created
 *       400:
 *         description: Invalid input or image upload
 */
router.post("/", (req, res, next) => {
  uploadImages(req, res, async error => {
    if (!error) return next();
    await removeUploadedFiles(req.files);
    res.status(400).json({ error: error.message });
  });
}, async (req, res) => {
  try {
    const result = await createDecommissioningRecord(parseRecordInput(req));

    res.status(201).json({ success: true, ...result });
  } catch (error) {
    await removeUploadedFiles(req.files);
    res.status(400).json({ error: error.message });
  }
});

/**
 * @swagger
 * /api/decommissioning/{id}:
 *   put:
 *     summary: Update a decommissioning record
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [item_name]
 *             properties:
 *               item_name:
 *                 type: string
 *               serial_number:
 *                 type: string
 *               description:
 *                 type: string
 *               specifications:
 *                 type: string
 *                 description: JSON-encoded specifications
 *               estimated_market_value:
 *                 type: number
 *               currency:
 *                 type: string
 *               decommission_date:
 *                 type: string
 *                 format: date
 *               reason:
 *                 type: string
 *               condition:
 *                 type: string
 *               images:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *     responses:
 *       200:
 *         description: Decommissioning record updated
 *       404:
 *         description: Decommissioning record not found
 *       400:
 *         description: Invalid input or image upload
 */
router.put("/:id", (req, res, next) => {
  uploadImages(req, res, async error => {
    if (!error) return next();
    await removeUploadedFiles(req.files);
    res.status(400).json({ error: error.message });
  });
}, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    await removeUploadedFiles(req.files);
    return res.status(400).json({ error: "decommissioning_id must be a positive integer" });
  }

  try {
    const result = await updateDecommissioningRecord(id, parseRecordInput(req));
    if (!result) {
      await removeUploadedFiles(req.files);
      return res.status(404).json({ error: "Decommissioning record not found" });
    }
    res.json({ success: true, ...result });
  } catch (error) {
    await removeUploadedFiles(req.files);
    res.status(400).json({ error: error.message });
  }
});

export default router;