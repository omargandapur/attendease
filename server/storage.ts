import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq, and, desc } from "drizzle-orm";
import {
  batches, students, attendanceSessions, attendanceRecords,
  type Batch, type InsertBatch,
  type Student, type InsertStudent,
  type AttendanceSession, type InsertAttendanceSession,
  type AttendanceRecord, type InsertAttendanceRecord,
} from "@shared/schema";

const sqlite = new Database("data.db");
sqlite.pragma("journal_mode = WAL");
export const db = drizzle(sqlite);

export interface IStorage {
  // Batches
  getBatches(): Batch[];
  getBatch(id: number): Batch | undefined;
  createBatch(data: InsertBatch): Batch;
  deleteBatch(id: number): void;

  // Students
  getStudents(batchId?: number): Student[];
  getStudent(id: number): Student | undefined;
  getStudentByRoll(rollNumber: string): Student | undefined;
  createStudent(data: InsertStudent): Student;
  createStudents(data: InsertStudent[]): Student[];
  updateStudent(id: number, data: Partial<InsertStudent>): Student | undefined;
  deleteStudent(id: number): void;
  deleteStudentsByBatch(batchId: number): void;

  // Attendance Sessions
  getAttendanceSessions(batchId?: number): AttendanceSession[];
  getAttendanceSession(id: number): AttendanceSession | undefined;
  getActiveSession(batchId: number): AttendanceSession | undefined;
  createAttendanceSession(data: InsertAttendanceSession & { qrToken: string; tokenExpiry: number }): AttendanceSession;
  updateAttendanceSession(id: number, data: Partial<AttendanceSession>): AttendanceSession | undefined;
  closeSession(id: number): void;

  // Attendance Records
  getAttendanceRecords(sessionId: number): AttendanceRecord[];
  getStudentAttendance(studentId: number): AttendanceRecord[];
  markAttendance(data: InsertAttendanceRecord): AttendanceRecord;
  updateAttendanceStatus(id: number, status: string): void;
  hasMarkedAttendance(sessionId: number, studentId: number): boolean;
  bulkMarkAbsent(sessionId: number, studentIds: number[]): void;
}

export class DatabaseStorage implements IStorage {
  getBatches(): Batch[] {
    return db.select().from(batches).all();
  }

  getBatch(id: number): Batch | undefined {
    return db.select().from(batches).where(eq(batches.id, id)).get();
  }

  createBatch(data: InsertBatch): Batch {
    return db.insert(batches).values(data).returning().get();
  }

  deleteBatch(id: number): void {
    db.delete(batches).where(eq(batches.id, id)).run();
  }

  getStudents(batchId?: number): Student[] {
    if (batchId) {
      return db.select().from(students).where(eq(students.batchId, batchId)).all();
    }
    return db.select().from(students).all();
  }

  getStudent(id: number): Student | undefined {
    return db.select().from(students).where(eq(students.id, id)).get();
  }

  getStudentByRoll(rollNumber: string): Student | undefined {
    return db.select().from(students).where(eq(students.rollNumber, rollNumber)).get();
  }

  createStudent(data: InsertStudent): Student {
    return db.insert(students).values(data).returning().get();
  }

  createStudents(data: InsertStudent[]): Student[] {
    if (data.length === 0) return [];
    const result: Student[] = [];
    for (const d of data) {
      result.push(db.insert(students).values(d).returning().get());
    }
    return result;
  }

  updateStudent(id: number, data: Partial<InsertStudent>): Student | undefined {
    return db.update(students).set(data).where(eq(students.id, id)).returning().get();
  }

  deleteStudent(id: number): void {
    db.delete(students).where(eq(students.id, id)).run();
  }

  deleteStudentsByBatch(batchId: number): void {
    db.delete(students).where(eq(students.batchId, batchId)).run();
  }

  getAttendanceSessions(batchId?: number): AttendanceSession[] {
    if (batchId) {
      return db.select().from(attendanceSessions).where(eq(attendanceSessions.batchId, batchId)).orderBy(desc(attendanceSessions.id)).all();
    }
    return db.select().from(attendanceSessions).orderBy(desc(attendanceSessions.id)).all();
  }

  getAttendanceSession(id: number): AttendanceSession | undefined {
    return db.select().from(attendanceSessions).where(eq(attendanceSessions.id, id)).get();
  }

  getActiveSession(batchId: number): AttendanceSession | undefined {
    return db.select().from(attendanceSessions)
      .where(and(eq(attendanceSessions.batchId, batchId), eq(attendanceSessions.isActive, true)))
      .get();
  }

  createAttendanceSession(data: InsertAttendanceSession & { qrToken: string; tokenExpiry: number }): AttendanceSession {
    return db.insert(attendanceSessions).values({
      ...data,
      isActive: true,
    }).returning().get();
  }

  updateAttendanceSession(id: number, data: Partial<AttendanceSession>): AttendanceSession | undefined {
    return db.update(attendanceSessions).set(data).where(eq(attendanceSessions.id, id)).returning().get();
  }

  closeSession(id: number): void {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    db.update(attendanceSessions)
      .set({ isActive: false, endTime: `${hh}:${mm}` })
      .where(eq(attendanceSessions.id, id))
      .run();
  }

  getAttendanceRecords(sessionId: number): AttendanceRecord[] {
    return db.select().from(attendanceRecords).where(eq(attendanceRecords.sessionId, sessionId)).all();
  }

  getStudentAttendance(studentId: number): AttendanceRecord[] {
    return db.select().from(attendanceRecords).where(eq(attendanceRecords.studentId, studentId)).all();
  }

  markAttendance(data: InsertAttendanceRecord): AttendanceRecord {
    return db.insert(attendanceRecords).values(data).returning().get();
  }

  updateAttendanceStatus(id: number, status: string): void {
    db.update(attendanceRecords).set({ status }).where(eq(attendanceRecords.id, id)).run();
  }

  hasMarkedAttendance(sessionId: number, studentId: number): boolean {
    const record = db.select().from(attendanceRecords)
      .where(and(eq(attendanceRecords.sessionId, sessionId), eq(attendanceRecords.studentId, studentId)))
      .get();
    return !!record;
  }

  bulkMarkAbsent(sessionId: number, studentIds: number[]): void {
    for (const studentId of studentIds) {
      const exists = this.hasMarkedAttendance(sessionId, studentId);
      if (!exists) {
        db.insert(attendanceRecords).values({
          sessionId,
          studentId,
          markedAt: new Date().toISOString(),
          status: "absent",
        }).run();
      }
    }
  }
}

export const storage = new DatabaseStorage();
