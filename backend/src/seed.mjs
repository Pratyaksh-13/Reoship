import { hashPassword } from "./auth.mjs";
import { openDatabase, runMigrations } from "./db.mjs";

export function seedDatabase(db) {
  const existing = db.prepare("SELECT COUNT(*) AS count FROM users").get();
  if (existing && existing.count > 0) return;

  const insertUser = db.prepare(
    "INSERT INTO users (email, name, company, role, password_hash, approved) VALUES (?, ?, ?, ?, ?, 1)",
  );

  const buyer = insertUser.run(
    "buyer@reoship.com",
    "Capt. Arjun Mehta",
    "Ocean Crest Shipping",
    "buyer",
    hashPassword("reoship-buyer-123"),
  );
  const supplierUser1 = insertUser.run(
    "supplier@harborline.com",
    "Elena Vance",
    "HarborLine Marine",
    "supplier",
    hashPassword("reoship-supplier-123"),
  );
  const supplierUser2 = insertUser.run(
    "quotes@pacificdeck.com",
    "Marcus Tan",
    "Pacific Deck Supply",
    "supplier",
    hashPassword("reoship-supplier-123"),
  );
  const supplierUser3 = insertUser.run(
    "desk@straitstech.com",
    "Lukas Lindqvist",
    "Straits Technical Marine",
    "supplier",
    hashPassword("reoship-supplier-123"),
  );
  insertUser.run(
    "admin@reoship.com",
    "Reoship Ops",
    "Reoship",
    "admin",
    hashPassword("reoship-admin-123"),
  );

  const insertSupplier = db.prepare(
    `INSERT INTO suppliers (user_id, name, ports_json, categories_json, lead_time_days, rating, verified)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );

  insertSupplier.run(
    supplierUser1.lastInsertRowid,
    "HarborLine Marine",
    JSON.stringify(["Singapore", "Rotterdam", "Mumbai", "Dubai"]),
    JSON.stringify(["hydraulics", "deck", "safety", "mooring", "valves", "filters"]),
    1,
    4.9,
    1,
  );
  insertSupplier.run(
    supplierUser2.lastInsertRowid,
    "Pacific Deck Supply",
    JSON.stringify(["Singapore", "Shanghai", "Busan", "Mumbai"]),
    JSON.stringify(["deck", "safety", "mooring", "ropes", "provisions"]),
    2,
    4.7,
    1,
  );
  insertSupplier.run(
    supplierUser3.lastInsertRowid,
    "Straits Technical Marine",
    JSON.stringify(["Singapore", "Rotterdam", "Houston", "Antwerp"]),
    JSON.stringify(["hydraulics", "engine", "filters", "electrical", "pumps"]),
    1,
    4.8,
    1,
  );
  insertSupplier.run(
    null,
    "EuroPort Chandlers",
    JSON.stringify(["Rotterdam", "Hamburg", "Antwerp"]),
    JSON.stringify(["provisions", "safety", "deck", "galley"]),
    2,
    4.6,
    1,
  );

  void buyer;
}

if (process.argv[1] && process.argv[1].endsWith("seed.mjs")) {
  const db = openDatabase();
  runMigrations(db);
  seedDatabase(db);
  db.close();
  console.log("Database seeded.");
}
