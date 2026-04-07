const Database = require("better-sqlite3");
const db = new Database("data.db");

// Clear existing test data
db.exec("DELETE FROM attendance_records");
db.exec("DELETE FROM attendance_sessions");
db.exec("DELETE FROM students");
db.exec("DELETE FROM batches");

// Reset auto-increment
db.exec("DELETE FROM sqlite_sequence");

// Create batches
const insertBatch = db.prepare("INSERT INTO batches (name, session) VALUES (?, ?)");
const batchA = insertBatch.run("Batch A", "2025-2026");
const batchB = insertBatch.run("Batch B", "2025-2026");

const batchAId = batchA.lastInsertRowid;
const batchBId = batchB.lastInsertRowid;

console.log("Batch A ID:", batchAId);
console.log("Batch B ID:", batchBId);

// Generate 4-digit PIN
function genPin() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

const insertStudent = db.prepare("INSERT INTO students (roll_number, name, batch_id, pin) VALUES (?, ?, ?, ?)");

// ========================
// BATCH A: Pages 1, 2, 5
// ========================

// Page 1: Radiology (BSRDT-01-001 to BSRDT-01-030)
const page1 = [
  ["BSRDT-01-001", "Muhammad Sudais"],
  ["BSRDT-01-002", "Muhammad Imran"],
  ["BSRDT-01-003", "Bushra Noor"],
  ["BSRDT-01-004", "Sayyeda Mansha Tayyab"],
  ["BSRDT-01-005", "Kalsoom Khan"],
  ["BSRDT-01-006", "Hafiza Haleema Mahsud"],
  ["BSRDT-01-007", "Adnan Khan"],
  ["BSRDT-01-008", "Amin Ullah"],
  ["BSRDT-01-009", "Suhaib Ullah"],
  ["BSRDT-01-010", "Saeed Ullah"],
  ["BSRDT-01-011", "Muhammad Amir"],
  ["BSRDT-01-012", "Luiza Arif"],
  ["BSRDT-01-013", "Muhammad Sabir"],
  ["BSRDT-01-014", "Ikram Ullah"],
  ["BSRDT-01-015", "Ahmad Nasir"],
  ["BSRDT-01-016", "Hafsa Shah Jehan"],
  ["BSRDT-01-017", "Yasrib"],
  ["BSRDT-01-018", "Wajahat Ali Shah"],
  ["BSRDT-01-019", "Alham Anwar"],
  ["BSRDT-01-020", "Murad Ali"],
  ["BSRDT-01-021", "Nayab Sameen"],
  ["BSRDT-01-022", "Maryam"],
  ["BSRDT-01-023", "Adil Hussain"],
  ["BSRDT-01-024", "Abubakar"],
  ["BSRDT-01-025", "Abdul Samad"],
  ["BSRDT-01-026", "Ijaz Ahmad"],
  ["BSRDT-01-027", "Muskan Habib"],
  ["BSRDT-01-028", "Ayesh Ahmad"],
  ["BSRDT-01-029", "Nimra Khan"],
  ["BSRDT-01-030", "Fozia Shahbaz"],
];

// Page 2: Anesthesia (BSANT-01-031 to BSANT-01-060)
const page2 = [
  ["BSANT-01-031", "Abubakkar Saeed"],
  ["BSANT-01-032", "Bibi Zainab"],
  ["BSANT-01-033", "Abubakkar Khan"],
  ["BSANT-01-034", "Muhammad Sohail Khan"],
  ["BSANT-01-035", "Muhammad Arshad"],
  ["BSANT-01-036", "Abbas Mehmood"],
  ["BSANT-01-037", "Madiha Khan"],
  ["BSANT-01-038", "Norin Karim"],
  ["BSANT-01-039", "Muhammad Imran"],
  ["BSANT-01-040", "Abdullah"],
  ["BSANT-01-041", "Malaika Habib"],
  ["BSANT-01-042", "Muneeba Karim"],
  ["BSANT-01-043", "Aina Hoor"],
  ["BSANT-01-044", "Sanober Gul"],
  ["BSANT-01-045", "Ali Usman"],
  ["BSANT-01-046", "Nagina Bibi"],
  ["BSANT-01-047", "Amina Bibi"],
  ["BSANT-01-048", "Masroor Bibi"],
  ["BSANT-01-049", "Aftab Ur Rehman"],
  ["BSANT-01-050", "Hazrat Musa"],
  ["BSANT-01-051", "Sadia Rasheed"],
  ["BSANT-01-052", "Murad Ali Khan"],
  ["BSANT-01-053", "Muskan"],
  ["BSANT-01-054", "Muhammad Abbas"],
  ["BSANT-01-055", "Warisha Riaz"],
  ["BSANT-01-056", "Muhammad Ali Hassan"],
  ["BSANT-01-057", "Hifsa Bibi"],
  ["BSANT-01-058", "Sudais Khan"],
  ["BSANT-01-059", "Malaika Azeem"],
  ["BSANT-01-060", "Alisha Amjad"],
];

// Page 5: RT & ICU Sec-A (BSRT-01-121 to BSRT-01-135)
const page5 = [
  ["BSRT-01-121", "Sahabia"],
  ["BSRT-01-122", "Ibad Ullah"],
  ["BSRT-01-123", "Hazrat Usman"],
  ["BSRT-01-124", "Noman Khan"],
  ["BSRT-01-125", "Safi Ullah"],
  ["BSRT-01-126", "Muhammad Abdullah Khan"],
  ["BSRT-01-127", "Ayesha Perveen"],
  ["BSRT-01-128", "Sumbal Bibi"],
  ["BSRT-01-129", "Mansoor Islam"],
  ["BSRT-01-130", "Shifa Iqbal"],
  ["BSRT-01-131", "Muhammad Haris Khan"],
  ["BSRT-01-132", "Zakir Ullah"],
  ["BSRT-01-133", "Momna"],
  ["BSRT-01-134", "Sundas Ijaz"],
  ["BSRT-01-135", "Fazal Ali Khan"],
];

// ========================
// BATCH B: Pages 3, 4, 6
// ========================

// Page 3: Cardiology (BSCRT-01-061 to BSCRT-01-090)
const page3 = [
  ["BSCRT-01-061", "Sawaira Bibi"],
  ["BSCRT-01-062", "Muneeba Bibi"],
  ["BSCRT-01-063", "Hamza Khan"],
  ["BSCRT-01-064", "Shahab Niaz"],
  ["BSCRT-01-065", "Aaiz Ur Rehman"],
  ["BSCRT-01-066", "Khushnuma"],
  ["BSCRT-01-067", "Mubashir Hassan"],
  ["BSCRT-01-068", "Areeba Rashid"],
  ["BSCRT-01-069", "Farid Ali"],
  ["BSCRT-01-070", "Kainat"],
  ["BSCRT-01-071", "Muhammad Hasnain"],
  ["BSCRT-01-072", "Laiba Razaq"],
  ["BSCRT-01-073", "Muhammad Mobeen Hussain"],
  ["BSCRT-01-074", "Muhammad Kashif"],
  ["BSCRT-01-075", "Saliha Noor"],
  ["BSCRT-01-076", "Seemab Ahsan"],
  ["BSCRT-01-077", "Nida Nawaz"],
  ["BSCRT-01-078", "Jawad Anwar"],
  ["BSCRT-01-079", "Sajjal Ibad"],
  ["BSCRT-01-080", "Habib Rasool"],
  ["BSCRT-01-081", ""],
  ["BSCRT-01-082", "Asma Khan Noori"],
  ["BSCRT-01-083", "Fatima Kanwal"],
  ["BSCRT-01-084", "Robina Bibi"],
  ["BSCRT-01-085", "Nusrat Naz"],
  ["BSCRT-01-086", "Muhammad Junaid Afridi"],
  ["BSCRT-01-087", "Sameena Subhan"],
  ["BSCRT-01-088", "Sapna"],
  ["BSCRT-01-089", "Javaria"],
  ["BSCRT-01-090", "Laiba Bibi"],
];

// Page 4: Emergency Care (BSEMT-01-091 to BSEMT-01-120)
const page4 = [
  ["BSEMT-01-091", "Maryam Muhammad"],
  ["BSEMT-01-092", "Zainab Syed"],
  ["BSEMT-01-093", "Aman Fayaz"],
  ["BSEMT-01-094", "Reganroy"],
  ["BSEMT-01-095", "Ibad Ullah"],
  ["BSEMT-01-096", "Amir Maavia"],
  ["BSEMT-01-097", "Zia Ullah"],
  ["BSEMT-01-098", "Insherah Aadil"],
  ["BSEMT-01-099", "Muhammad Shahid"],
  ["BSEMT-01-100", "Ruqia Seyal"],
  ["BSEMT-01-101", "Mati Ullah"],
  ["BSEMT-01-102", "Aiman Sahar"],
  ["BSEMT-01-103", "Aneela Bibi"],
  ["BSEMT-01-104", "Abdur Rehman"],
  ["BSEMT-01-105", "Iqra"],
  ["BSEMT-01-106", "Khawaja Muhammad Hash"],
  ["BSEMT-01-107", "Muneeba Zakir"],
  ["BSEMT-01-108", "Muhammad Asim"],
  ["BSEMT-01-109", "Urwa Naz"],
  ["BSEMT-01-110", "Huzaifa Wali"],
  ["BSEMT-01-111", "Nouman Khan"],
  ["BSEMT-01-112", "Muhammad Shahid"],
  ["BSEMT-01-113", "Awais Khan"],
  ["BSEMT-01-114", "Sohail Ahmad"],
  ["BSEMT-01-115", "Khadeeja"],
  ["BSEMT-01-116", "Jawad Khan"],
  ["BSEMT-01-117", "Muneeba Buneray"],
  ["BSEMT-01-118", "Muhammad Mustafa"],
  ["BSEMT-01-119", "Urooj Nazar"],
  ["BSEMT-01-120", ""],
];

// Page 6: RT & ICU Sec-B (BSRT-01-136 to BSRT-01-150)
const page6 = [
  ["BSRT-01-136", "Asma Afridi"],
  ["BSRT-01-137", "Marwa Subhan"],
  ["BSRT-01-138", "Haleema Younas"],
  ["BSRT-01-139", "Faryal"],
  ["BSRT-01-140", "Faryal Farman"],
  ["BSRT-01-141", "Muhammad Zakain"],
  ["BSRT-01-142", "Omama Qandeel"],
  ["BSRT-01-143", "Hafeez Ullah"],
  ["BSRT-01-144", "Mahmood Ul Hassan"],
  ["BSRT-01-145", "Ihsan Ullah"],
  ["BSRT-01-146", "Javeria Sher"],
  ["BSRT-01-147", "Muhammad Ihtisham"],
  ["BSRT-01-148", "Iqra Touheed"],
  ["BSRT-01-149", "Ishal Fatima"],
  ["BSRT-01-150", ""],
];

// Insert Batch A students (pages 1, 2, 5)
let batchACount = 0;
for (const list of [page1, page2, page5]) {
  for (const [roll, name] of list) {
    if (!name || name.trim() === "") continue; // Skip empty entries
    insertStudent.run(roll, name.trim(), Number(batchAId), genPin());
    batchACount++;
  }
}

// Insert Batch B students (pages 3, 4, 6)
let batchBCount = 0;
for (const list of [page3, page4, page6]) {
  for (const [roll, name] of list) {
    if (!name || name.trim() === "") continue; // Skip empty entries
    insertStudent.run(roll, name.trim(), Number(batchBId), genPin());
    batchBCount++;
  }
}

console.log(`Batch A: ${batchACount} students inserted`);
console.log(`Batch B: ${batchBCount} students inserted`);
console.log(`Total: ${batchACount + batchBCount} students`);

// Verify
const total = db.prepare("SELECT COUNT(*) as count FROM students").get();
console.log("DB verification - total students:", total.count);

const batchACnt = db.prepare("SELECT COUNT(*) as count FROM students WHERE batch_id = ?").get(Number(batchAId));
const batchBCnt = db.prepare("SELECT COUNT(*) as count FROM students WHERE batch_id = ?").get(Number(batchBId));
console.log("Batch A count:", batchACnt.count);
console.log("Batch B count:", batchBCnt.count);

db.close();
