CREATE TABLE decommissioning_records (
    decommissioning_id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_name TEXT NOT NULL,
    asset_type TEXT CHECK (
        asset_type IS NULL OR asset_type IN ('computer', 'monitor', 'printer', 'other_equipment')
    ),
    asset_id INTEGER,
    serial_number TEXT,
    description TEXT,
    specifications TEXT,
    estimated_market_value REAL CHECK (
        estimated_market_value IS NULL OR estimated_market_value >= 0
    ),
    currency TEXT,
    decommission_date TEXT NOT NULL DEFAULT (date('now')),
    reason TEXT,
    condition TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK ((asset_type IS NULL AND asset_id IS NULL) OR (asset_type IS NOT NULL AND asset_id IS NOT NULL)),
    CHECK ((estimated_market_value IS NULL AND currency IS NULL) OR (estimated_market_value IS NOT NULL AND currency IS NOT NULL))
);

CREATE INDEX idx_decommissioning_asset
ON decommissioning_records(asset_type, asset_id);

CREATE TABLE decommissioning_images (
    image_id INTEGER PRIMARY KEY AUTOINCREMENT,
    decommissioning_id INTEGER NOT NULL,
    image_path TEXT NOT NULL,
    FOREIGN KEY (decommissioning_id)
        REFERENCES decommissioning_records(decommissioning_id)
        ON DELETE CASCADE
);