import db from "./db.js";
import fs from "fs/promises";

const assetTables = {
  computer: { table: "computer_assets", idColumn: "asset_id" },
  monitor: { table: "monitors", idColumn: "monitor_id" },
  printer: { table: "printers", idColumn: "printer_id" },
  other_equipment: { table: "other_equipment", idColumn: "equipment_id" }
};

function shapeRecord(row, images) {
  let specifications = row.specifications || null;
  if (typeof specifications === "string") {
    try {
      specifications = JSON.parse(specifications);
    } catch {
      // Preserve legacy plain-text specifications so the UI can still display them.
    }
  }

  return {
    ...row,
    specifications,
    images: images.filter(image => image.decommissioning_id === row.decommissioning_id)
      .map(({ decommissioning_id, ...image }) => image)
  };
}

function validateDecommissionDate(date) {
  if (!date) return;
  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)
    || Number.isNaN(parsedDate.getTime())
    || parsedDate.toISOString().slice(0, 10) !== date) {
    throw new Error("decommission_date must be a valid date in YYYY-MM-DD format");
  }
}

export async function getAllDecommissioningRecords() {
  const [records, images] = await Promise.all([
    db.all("SELECT * FROM decommissioning_records ORDER BY created_at DESC"),
    db.all("SELECT image_id, decommissioning_id, image_path FROM decommissioning_images ORDER BY image_id")
  ]);

  return records.map(record => shapeRecord(record, images));
}

export async function getDecommissioningRecordById(id) {
  const record = await db.get(
    "SELECT * FROM decommissioning_records WHERE decommissioning_id = ?",
    [id]
  );
  if (!record) return null;

  const images = await db.all(
    "SELECT image_id, decommissioning_id, image_path FROM decommissioning_images WHERE decommissioning_id = ? ORDER BY image_id",
    [id]
  );
  return shapeRecord(record, images);
}

export async function createDecommissioningRecord(record) {
  const itemName = record.item_name?.trim();
  if (!itemName) throw new Error("item_name is required");

  const assetId = record.asset_id === null ? null : Number(record.asset_id);
  if ((record.asset_type === null) !== (assetId === null)) {
    throw new Error("asset_type and asset_id must either both be provided or both be omitted");
  }
  if (assetId !== null && (!Number.isSafeInteger(assetId) || assetId < 1)) {
    throw new Error("asset_id must be a positive integer");
  }

  if (assetId !== null) {
    const assetTable = assetTables[record.asset_type];
    if (!assetTable) throw new Error("asset_type must be computer, monitor, printer, or other_equipment");

    const linkedAsset = await db.get(
      `SELECT 1 FROM ${assetTable.table} WHERE ${assetTable.idColumn} = ?`,
      [assetId]
    );
    if (!linkedAsset) throw new Error("The linked asset was not found");
  }

  validateDecommissionDate(record.decommission_date);

  const imagePaths = (record.images || []).map(image => image.path);

  try {
    await db.run("BEGIN TRANSACTION");
    const result = await db.run(
      `INSERT INTO decommissioning_records (
        item_name, asset_type, asset_id, serial_number, description, specifications,
        estimated_market_value, currency, decommission_date, reason, condition
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, date('now')), ?, ?)`,
      [
        itemName,
        record.asset_type,
        assetId,
        record.serial_number,
        record.description,
        record.specifications === null ? null : JSON.stringify(record.specifications),
        record.estimated_market_value,
        record.currency,
        record.decommission_date,
        record.reason,
        record.condition
      ]
    );

    for (const imagePath of imagePaths) {
      await db.run(
        "INSERT INTO decommissioning_images (decommissioning_id, image_path) VALUES (?, ?)",
        [result.lastID, imagePath]
      );
    }

    await db.run("COMMIT");
    return { decommissioning_id: result.lastID };
  } catch (error) {
    await db.run("ROLLBACK");
    await Promise.all((record.images || []).map(image => fs.unlink(image.diskPath).catch(() => {})));
    throw error;
  }
}

export async function updateDecommissioningRecord(id, record) {
  const decommissioningId = Number(id);
  if (!Number.isSafeInteger(decommissioningId) || decommissioningId < 1) {
    throw new Error("decommissioning_id must be a positive integer");
  }

  const existingRecord = await db.get(
    "SELECT decommissioning_id, decommission_date FROM decommissioning_records WHERE decommissioning_id = ?",
    [decommissioningId]
  );
  if (!existingRecord) return null;

  const itemName = record.item_name?.trim();
  if (!itemName) throw new Error("item_name is required");

  const decommissionDate = record.decommission_date || existingRecord.decommission_date;
  validateDecommissionDate(decommissionDate);

  const imagePaths = (record.images || []).map(image => image.path);
  try {
    await db.run("BEGIN TRANSACTION");
    const result = await db.run(
      `UPDATE decommissioning_records SET
        item_name = ?, serial_number = ?, description = ?, specifications = ?,
        estimated_market_value = ?, currency = ?, decommission_date = ?, reason = ?, condition = ?
       WHERE decommissioning_id = ?`,
      [
        itemName,
        record.serial_number,
        record.description,
        record.specifications === null ? null : JSON.stringify(record.specifications),
        record.estimated_market_value,
        record.currency,
        decommissionDate,
        record.reason,
        record.condition,
        decommissioningId
      ]
    );

    if (!result.changes) {
      await db.run("ROLLBACK");
      await Promise.all((record.images || []).map(image => fs.unlink(image.diskPath).catch(() => {})));
      return null;
    }

    for (const imagePath of imagePaths) {
      await db.run(
        "INSERT INTO decommissioning_images (decommissioning_id, image_path) VALUES (?, ?)",
        [decommissioningId, imagePath]
      );
    }

    await db.run("COMMIT");
    return { decommissioning_id: decommissioningId };
  } catch (error) {
    await db.run("ROLLBACK");
    await Promise.all((record.images || []).map(image => fs.unlink(image.diskPath).catch(() => {})));
    throw error;
  }
}