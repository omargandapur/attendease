# AttendEase - Smart Attendance System
## Zulfiqar Ali Bhutto Postgraduate Paramedical Institute (ZABPGPI)

### Quick Start (Run on Your Laptop)

**Prerequisites:** Install [Node.js](https://nodejs.org/) (version 18 or later) on your laptop.

**Step 1: Extract the zip file** to any folder on your laptop.

**Step 2: Open Terminal/Command Prompt** and navigate to the folder:
```bash
cd path/to/attendance-system
```

**Step 3: Install dependencies** (only needed once):
```bash
npm install
```

**Step 4: Initialize the database** (only needed once):
```bash
npx drizzle-kit push
```

**Step 5: Seed the student data** (only needed once):
```bash
node seed.cjs
```

**Step 6: Start the server:**
```bash
npm run dev
```

**Step 7: Open your browser** and go to:
```
http://localhost:5000
```

That's it! The system is running. Students on the same WiFi network can access it at:
```
http://YOUR-LAPTOP-IP:5000
```

To find your IP, run `ipconfig` (Windows) or `ifconfig` (Mac/Linux).

---

### How It Works

#### Teacher Side (Your Laptop)
1. Open the dashboard at `http://localhost:5000`
2. Click **"Take Attendance"** on the batch you're teaching
3. Enter the subject name and click **Start Session**
4. A **QR code** appears on screen - project it for students to scan
5. **Announce the Session PIN** verbally (shown below the QR code)
6. Watch attendance fill in live
7. Click **"End Session"** when done - remaining students are auto-marked absent

#### Student Side (Phone)
1. Scan the QR code displayed in class with phone camera
2. Enter their **Roll Number**
3. Enter their **Personal PIN** (unique per student - distributed privately)
4. Enter the **Session PIN** (announced by teacher in class)
5. Done!

### Anti-Proxy Security (3-Factor Verification)

| Factor | What It Is | Why It Prevents Cheating |
|--------|-----------|--------------------------|
| **QR Code** | Rotates every 45 seconds | Can't share screenshots - they expire |
| **Personal PIN** | Unique 4-digit code per student | Only the real student knows their PIN |
| **Session PIN** | Announced verbally by teacher | Must be physically present in the room to hear it |

### Exporting Data
- **Per-session CSV**: Click "Export CSV" on any session report
- **Full batch summary**: Click "Export Summary" from the batch page
- **Student PINs**: Click "PINs CSV" to download all PINs for distribution

### Batches
- **Batch A** (75 students): Radiology, Anesthesia, RT & ICU Sec-A
- **Batch B** (72 students): Cardiology, Emergency Care, RT & ICU Sec-B

### Technical Notes
- Data is stored in `data.db` (SQLite file) - back this up regularly
- The app runs on port 5000 by default
- Students must be on the same network as your laptop
- Works on any modern browser (Chrome, Safari, Firefox)
