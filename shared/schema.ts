import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Batches table
export const batches = sqliteTable("batches", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  session: text("session").notNull(),
});

export const insertBatchSchema = createInsertSchema(batches).omit({ id: true });
export type InsertBatch = z.infer<typeof insertBatchSchema>;
export type Batch = typeof batches.$inferSelect;

// Students table
export const students = sqliteTable("students", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  rollNumber: text("roll_number").notNull().unique(),
  name: text("name").notNull(),
  batchId: integer("batch_id").notNull(),
  pin: text("pin").notNull(), // 4-digit PIN for anti-proxy
});

export const insertStudentSchema = createInsertSchema(students).omit({ id: true });
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type Student = typeof students.$inferSelect;

// Attendance sessions (each class you take)
export const attendanceSessions = sqliteTable("attendance_sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  batchId: integer("batch_id").notNull(),
  subject: text("subject").notNull(),
  date: text("date").notNull(), // YYYY-MM-DD
  startTime: text("start_time").notNull(), // HH:MM
  endTime: text("end_time"), // HH:MM - when session closed
  qrToken: text("qr_token").notNull(), // current rotating token
  tokenExpiry: integer("token_expiry").notNull(), // unix ms
  sessionPin: text("session_pin").notNull(), // 4-digit PIN announced verbally
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
});

export const insertAttendanceSessionSchema = createInsertSchema(attendanceSessions).omit({ id: true, qrToken: true, tokenExpiry: true, endTime: true, isActive: true });
export type InsertAttendanceSession = z.infer<typeof insertAttendanceSessionSchema>;
export type AttendanceSession = typeof attendanceSessions.$inferSelect;

// Attendance records
export const attendanceRecords = sqliteTable("attendance_records", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sessionId: integer("session_id").notNull(),
  studentId: integer("student_id").notNull(),
  markedAt: text("marked_at").notNull(), // ISO timestamp
  status: text("status").notNull().default("present"), // present, absent, late, excused
});

export const insertAttendanceRecordSchema = createInsertSchema(attendanceRecords).omit({ id: true });
export type InsertAttendanceRecord = z.infer<typeof insertAttendanceRecordSchema>;
export type AttendanceRecord = typeof attendanceRecords.$inferSelect;
