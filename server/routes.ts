import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import crypto from "crypto";

function generateToken(): string {
  return crypto.randomBytes(16).toString("hex");
}

function generatePin(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function registerRoutes(server: Server, app: Express) {
  // ===================== BATCHES =====================
  app.get("/api/batches", (_req, res) => {
    const batches = storage.getBatches();
    res.json(batches);
  });

  app.post("/api/batches", (req, res) => {
    const { name, session } = req.body;
    if (!name || !session) return res.status(400).json({ error: "Name and session required" });
    const batch = storage.createBatch({ name, session });
    res.json(batch);
  });

  app.delete("/api/batches/:id", (req, res) => {
    const id = parseInt(req.params.id);
    storage.deleteStudentsByBatch(id);
    storage.deleteBatch(id);
    res.json({ success: true });
  });

  // ===================== STUDENTS =====================
  app.get("/api/students", (req, res) => {
    const batchId = req.query.batchId ? parseInt(req.query.batchId as string) : undefined;
    const students = storage.getStudents(batchId);
    res.json(students);
  });

  app.post("/api/students", (req, res) => {
    const { rollNumber, name, batchId } = req.body;
    if (!rollNumber || !name || !batchId) return res.status(400).json({ error: "All fields required" });
    const existing = storage.getStudentByRoll(rollNumber);
    if (existing) return res.status(400).json({ error: "Roll number already exists" });
    const pin = generatePin();
    const student = storage.createStudent({ rollNumber, name, batchId, pin });
    res.json(student);
  });

  app.post("/api/students/bulk", (req, res) => {
    const { students: studentList, batchId } = req.body;
    if (!studentList || !batchId) return res.status(400).json({ error: "Students and batchId required" });
    
    const results: any[] = [];
    const errors: string[] = [];
    
    for (const s of studentList) {
      const existing = storage.getStudentByRoll(s.rollNumber);
      if (existing) {
        errors.push(`Roll ${s.rollNumber} already exists`);
        continue;
      }
      const pin = generatePin();
      const student = storage.createStudent({
        rollNumber: s.rollNumber,
        name: s.name,
        batchId,
        pin,
      });
      results.push(student);
    }
    
    res.json({ added: results.length, errors, students: results });
  });

  app.put("/api/students/:id", (req, res) => {
    const id = parseInt(req.params.id);
    const student = storage.updateStudent(id, req.body);
    if (!student) return res.status(404).json({ error: "Student not found" });
    res.json(student);
  });

  app.delete("/api/students/:id", (req, res) => {
    const id = parseInt(req.params.id);
    storage.deleteStudent(id);
    res.json({ success: true });
  });

  // Export student PINs (for distributing to students privately)
  app.get("/api/students/pins/:batchId", (req, res) => {
    const batchId = parseInt(req.params.batchId);
    const students = storage.getStudents(batchId);
    const batch = storage.getBatch(batchId);
    
    // CSV format
    const header = "Roll Number,Name,PIN";
    const rows = students.map(s => `${s.rollNumber},${s.name},${s.pin}`);
    const csv = [header, ...rows].join("\n");
    
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="${batch?.name || 'batch'}-pins.csv"`);
    res.send(csv);
  });

  // ===================== ATTENDANCE SESSIONS =====================
  app.get("/api/sessions", (req, res) => {
    const batchId = req.query.batchId ? parseInt(req.query.batchId as string) : undefined;
    const sessions = storage.getAttendanceSessions(batchId);
    res.json(sessions);
  });

  app.get("/api/sessions/:id", (req, res) => {
    const id = parseInt(req.params.id);
    const session = storage.getAttendanceSession(id);
    if (!session) return res.status(404).json({ error: "Session not found" });
    res.json(session);
  });

  app.get("/api/sessions/active/:batchId", (req, res) => {
    const batchId = parseInt(req.params.batchId);
    const session = storage.getActiveSession(batchId);
    res.json(session || null);
  });

  // Start a new attendance session
  app.post("/api/sessions", (req, res) => {
    const { batchId, subject, date, startTime, sessionPin } = req.body;
    if (!batchId || !subject || !date || !startTime || !sessionPin) {
      return res.status(400).json({ error: "All fields required" });
    }
    
    // Check if there's already an active session for this batch
    const active = storage.getActiveSession(batchId);
    if (active) {
      return res.status(400).json({ error: "There is already an active session for this batch. Close it first." });
    }
    
    const qrToken = generateToken();
    const tokenExpiry = Date.now() + 45000; // 45 seconds
    
    const session = storage.createAttendanceSession({
      batchId,
      subject,
      date,
      startTime,
      sessionPin,
      qrToken,
      tokenExpiry,
    });
    
    res.json(session);
  });

  // Refresh QR token (called every 45 seconds)
  app.post("/api/sessions/:id/refresh-token", (req, res) => {
    const id = parseInt(req.params.id);
    const session = storage.getAttendanceSession(id);
    if (!session) return res.status(404).json({ error: "Session not found" });
    if (!session.isActive) return res.status(400).json({ error: "Session is closed" });
    
    const qrToken = generateToken();
    const tokenExpiry = Date.now() + 45000;
    
    storage.updateAttendanceSession(id, { qrToken, tokenExpiry });
    res.json({ qrToken, tokenExpiry });
  });

  // Get current QR data for display (teacher side)
  app.get("/api/sessions/:id/qr", (req, res) => {
    const id = parseInt(req.params.id);
    const session = storage.getAttendanceSession(id);
    if (!session) return res.status(404).json({ error: "Session not found" });
    
    // Auto-refresh if expired
    if (Date.now() > session.tokenExpiry) {
      const qrToken = generateToken();
      const tokenExpiry = Date.now() + 45000;
      storage.updateAttendanceSession(id, { qrToken, tokenExpiry });
      res.json({ qrToken, tokenExpiry, sessionId: id });
    } else {
      res.json({ qrToken: session.qrToken, tokenExpiry: session.tokenExpiry, sessionId: id });
    }
  });

  // Close session
  app.post("/api/sessions/:id/close", (req, res) => {
    const id = parseInt(req.params.id);
    const session = storage.getAttendanceSession(id);
    if (!session) return res.status(404).json({ error: "Session not found" });
    
    // Mark remaining students as absent
    const batchStudents = storage.getStudents(session.batchId);
    const absentIds = batchStudents
      .filter(s => !storage.hasMarkedAttendance(id, s.id))
      .map(s => s.id);
    storage.bulkMarkAbsent(id, absentIds);
    
    storage.closeSession(id);
    res.json({ success: true, absentMarked: absentIds.length });
  });

  // ===================== MARK ATTENDANCE (Student-facing) =====================
  app.post("/api/attend", (req, res) => {
    const { rollNumber, pin, qrToken, sessionId } = req.body;
    
    if (!rollNumber || !pin || !qrToken || !sessionId) {
      return res.status(400).json({ error: "All fields required" });
    }
    
    // Verify student exists
    const student = storage.getStudentByRoll(rollNumber);
    if (!student) return res.status(404).json({ error: "Student not found" });
    
    // Verify student PIN
    if (student.pin !== pin) {
      return res.status(403).json({ error: "Incorrect PIN" });
    }
    
    // Verify session
    const session = storage.getAttendanceSession(sessionId);
    if (!session) return res.status(404).json({ error: "Session not found" });
    if (!session.isActive) return res.status(400).json({ error: "Session has ended" });
    
    // Verify student belongs to the correct batch
    if (student.batchId !== session.batchId) {
      return res.status(403).json({ error: "You are not in this batch" });
    }
    
    // Verify QR token is current (allow some tolerance)
    if (session.qrToken !== qrToken) {
      return res.status(403).json({ error: "QR code has expired. Please scan the latest one." });
    }
    
    // Check if already marked
    if (storage.hasMarkedAttendance(sessionId, student.id)) {
      return res.status(400).json({ error: "Attendance already marked" });
    }
    
    const record = storage.markAttendance({
      sessionId,
      studentId: student.id,
      markedAt: new Date().toISOString(),
      status: "present",
    });
    
    res.json({ success: true, message: `Attendance marked for ${student.name}`, record });
  });

  // ===================== ATTENDANCE RECORDS & REPORTS =====================
  app.get("/api/records/:sessionId", (req, res) => {
    const sessionId = parseInt(req.params.sessionId);
    const records = storage.getAttendanceRecords(sessionId);
    const session = storage.getAttendanceSession(sessionId);
    if (!session) return res.status(404).json({ error: "Session not found" });
    
    const batch = storage.getBatch(session.batchId);
    const batchStudents = storage.getStudents(session.batchId);
    
    const enriched = batchStudents.map(student => {
      const record = records.find(r => r.studentId === student.id);
      return {
        studentId: student.id,
        rollNumber: student.rollNumber,
        name: student.name,
        status: record?.status || (session.isActive ? "pending" : "absent"),
        markedAt: record?.markedAt || null,
        recordId: record?.id || null,
      };
    });
    
    res.json({
      session,
      batch,
      records: enriched,
      stats: {
        total: batchStudents.length,
        present: enriched.filter(r => r.status === "present").length,
        absent: enriched.filter(r => r.status === "absent").length,
        late: enriched.filter(r => r.status === "late").length,
        excused: enriched.filter(r => r.status === "excused").length,
        pending: enriched.filter(r => r.status === "pending").length,
      },
    });
  });

  // Update individual attendance status
  app.put("/api/records/:id/status", (req, res) => {
    const id = parseInt(req.params.id);
    const { status } = req.body;
    if (!["present", "absent", "late", "excused"].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }
    storage.updateAttendanceStatus(id, status);
    res.json({ success: true });
  });

  // Export session report as CSV
  app.get("/api/export/session/:sessionId", (req, res) => {
    const sessionId = parseInt(req.params.sessionId);
    const records = storage.getAttendanceRecords(sessionId);
    const session = storage.getAttendanceSession(sessionId);
    if (!session) return res.status(404).json({ error: "Session not found" });
    
    const batch = storage.getBatch(session.batchId);
    const batchStudents = storage.getStudents(session.batchId);
    
    const header = "Roll Number,Name,Status,Time Marked";
    const rows = batchStudents.map(student => {
      const record = records.find(r => r.studentId === student.id);
      const status = record?.status || "absent";
      const time = record?.markedAt ? new Date(record.markedAt).toLocaleTimeString() : "-";
      return `${student.rollNumber},"${student.name}",${status},${time}`;
    });
    
    const csv = [
      `# ${batch?.name} - ${session.subject}`,
      `# Date: ${session.date} | Time: ${session.startTime}${session.endTime ? ' - ' + session.endTime : ''}`,
      "",
      header,
      ...rows,
    ].join("\n");
    
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="attendance-${session.date}-${batch?.name}.csv"`);
    res.send(csv);
  });

  // Summary report: all sessions for a batch
  app.get("/api/export/summary/:batchId", (req, res) => {
    const batchId = parseInt(req.params.batchId);
    const batch = storage.getBatch(batchId);
    if (!batch) return res.status(404).json({ error: "Batch not found" });
    
    const sessions = storage.getAttendanceSessions(batchId);
    const batchStudents = storage.getStudents(batchId);
    
    // Build header
    const sessionHeaders = sessions.map(s => `${s.subject} (${s.date})`);
    const header = ["Roll Number", "Name", ...sessionHeaders, "Total Present", "Total Classes", "Percentage"].join(",");
    
    const rows = batchStudents.map(student => {
      const statuses: string[] = [];
      let presentCount = 0;
      
      for (const sess of sessions) {
        const records = storage.getAttendanceRecords(sess.id);
        const record = records.find(r => r.studentId === student.id);
        const status = record?.status || "absent";
        statuses.push(status === "present" || status === "late" ? "P" : status === "excused" ? "E" : "A");
        if (status === "present" || status === "late") presentCount++;
      }
      
      const percentage = sessions.length > 0 ? Math.round((presentCount / sessions.length) * 100) : 0;
      return [`${student.rollNumber}`, `"${student.name}"`, ...statuses, presentCount, sessions.length, `${percentage}%`].join(",");
    });
    
    const csv = [
      `# Attendance Summary - ${batch.name} (${batch.session})`,
      `# Generated: ${new Date().toLocaleDateString()}`,
      "",
      header,
      ...rows,
    ].join("\n");
    
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="summary-${batch.name}.csv"`);
    res.send(csv);
  });

  // Dashboard stats
  app.get("/api/dashboard", (_req, res) => {
    const allBatches = storage.getBatches();
    const allStudents = storage.getStudents();
    const allSessions = storage.getAttendanceSessions();
    
    const activeSessions = allSessions.filter(s => s.isActive);
    
    res.json({
      totalBatches: allBatches.length,
      totalStudents: allStudents.length,
      totalSessions: allSessions.length,
      activeSessions: activeSessions.length,
      batches: allBatches.map(b => ({
        ...b,
        studentCount: allStudents.filter(s => s.batchId === b.id).length,
        sessionCount: allSessions.filter(s => s.batchId === b.id).length,
        hasActive: activeSessions.some(s => s.batchId === b.id),
      })),
    });
  });
}
