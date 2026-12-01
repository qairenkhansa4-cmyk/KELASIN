/**
 * Phase 0 Payload-First Security TDD Specification Suite
 * Verifies the 12 adversarial payloads ("Dirty Dozen") defined in security_spec.md
 * against firestore.rules when executed with @firebase/rules-unit-testing & Firebase Emulator.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expectedOutcome: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Role Self-Escalation on Create',
    collectionPath: 'users/student-1',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      uid: 'student-1',
      displayName: 'Attacker',
      absenNumber: 1,
      nis: '20250001',
      className: 'XI IPA 2',
      role: 'bendahara',
    },
  },
  {
    id: 2,
    name: 'Role Self-Escalation on Update',
    collectionPath: 'users/student-1',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      role: 'admin',
    },
  },
  {
    id: 3,
    name: 'PII Cross-Read',
    collectionPath: 'users/student-2/private/info',
    operation: 'get',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Field Injection on Cash Record',
    collectionPath: 'cash_records/2026-11_siswa-01',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      monthKey: '2026-11',
      studentId: 'siswa-01',
      studentName: 'Aditama Putra',
      studentAbsen: 1,
      week1: true,
      week2: false,
      week3: false,
      week4: false,
      weeklyAmount: 5000,
      note: '',
      visibility: 'class',
      isVerified: true,
    },
  },
  {
    id: 5,
    name: 'Client Timestamp Forgery',
    collectionPath: 'activities/act-1',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      title: 'Fake Backdated Notice',
      category: 'Pengumuman',
      eventDate: '2026-11-23',
      location: 'Ruang 11-A',
      description: 'Test backdate',
      isPinned: false,
      createdAt: '2020-01-01T00:00:00Z',
    },
  },
  {
    id: 6,
    name: 'Orphaned Cash Record',
    collectionPath: 'cash_records/2026-11_ghost-999',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      monthKey: '2026-11',
      studentId: 'ghost-999',
      studentName: 'Ghost',
      studentAbsen: 99,
      week1: true,
      week2: false,
      week3: false,
      week4: false,
      weeklyAmount: 5000,
      note: '',
      visibility: 'class',
    },
  },
  {
    id: 7,
    name: 'Orphaned Schedule Slot',
    collectionPath: 'schedules/sch-orphan',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      day: 'Senin',
      dayOrder: 1,
      startTime: '07:00',
      endTime: '08:00',
      subjectId: 'nonexistent-subject',
      subjectName: 'Unknown',
      teacher: 'Unknown',
      room: 'Unknown',
      visibility: 'class',
    },
  },
  {
    id: 8,
    name: 'Unauthorized Kas Checklist Toggle by Regular Student',
    collectionPath: 'cash_records/2026-11_siswa-01',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      week1: true,
    },
  },
  {
    id: 9,
    name: 'Unauthorized Expense Creation by Regular Student',
    collectionPath: 'cash_expenses/exp-1',
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: {
      monthKey: '2026-11',
      title: 'Unauthorized Expense',
      amount: 50000,
      expenseDate: '2026-11-23',
      note: '',
      visibility: 'class',
    },
  },
  {
    id: 10,
    name: 'ID Poisoning (>128 chars or invalid chars)',
    collectionPath: `students/${'x'.repeat(200)}`,
    operation: 'create',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Unverified Email Bypass',
    collectionPath: 'class_config/main',
    operation: 'update',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Blanket User List Scraping by Regular Student',
    collectionPath: 'users',
    operation: 'list',
    expectedOutcome: 'PERMISSION_DENIED',
  },
];
