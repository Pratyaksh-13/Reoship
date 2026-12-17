import { openDatabase, runMigrations } from "./db.mjs";

const db = openDatabase();
runMigrations(db);
db.close();
console.log("Database migrations applied.");
