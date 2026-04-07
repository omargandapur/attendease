const Database = require("better-sqlite3");
const fs = require("fs");
const db = new Database("data.db");

// Batch A
const batchA = db.prepare("SELECT roll_number, name, pin FROM students WHERE batch_id = 1 ORDER BY roll_number").all();
let csvA = "Roll Number,Name,Personal PIN\n";
for (const s of batchA) {
  csvA += `${s.roll_number},"${s.name}",${s.pin}\n`;
}
fs.writeFileSync("/home/user/workspace/BatchA-PINs.csv", csvA);
console.log(`Batch A: ${batchA.length} students exported`);

// Batch B
const batchB = db.prepare("SELECT roll_number, name, pin FROM students WHERE batch_id = 2 ORDER BY roll_number").all();
let csvB = "Roll Number,Name,Personal PIN\n";
for (const s of batchB) {
  csvB += `${s.roll_number},"${s.name}",${s.pin}\n`;
}
fs.writeFileSync("/home/user/workspace/BatchB-PINs.csv", csvB);
console.log(`Batch B: ${batchB.length} students exported`);

db.close();
