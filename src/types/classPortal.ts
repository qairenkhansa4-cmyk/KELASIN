export type UserRole =
  | 'wali_kelas'
  | 'ketua_kelas'
  | 'sekretaris'
  | 'bendahara'
  | 'anggota';

export type DayName = 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu';

export type ActivityCategory = 'Pengumuman' | 'Kegiatan' | 'Tugas' | 'Piket';

export type AttendanceStatus = 'H' | 'I' | 'S' | 'A';

export interface UserSession {
  role: UserRole;
  name: string;
  nis: string;
  className: string;
  loggedInAt: string;
}

export interface ClassStructure {
  ketuaMurid: string;
  wakilKetuaMurid: string;
  sekretaris1: string;
  sekretaris2: string;
  bendahara1: string;
  bendahara2: string;
}

export interface PiketDay {
  day: string;
  members: string[];
}

export interface ClassConfig {
  className: string;
  schoolName: string;
  academicYear: string;
  semester?: string;
  homeroomTeacher: string;
  guruWali?: string;
  weeklyFee: number;
  strukturKelas?: ClassStructure;
  jadwalPiket?: PiketDay[];
}

export interface StudentRoster {
  id: string;
  absen: number;
  name: string;
  nis: string;
  classCode: string;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  teacher: string;
  room: string;
  hoursPerWeek: number;
  description: string;
}

export interface ScheduleSlot {
  id: string;
  day: DayName;
  dayOrder: number;
  startTime: string;
  endTime: string;
  subjectId: string;
  subjectName: string;
  teacher: string;
  room: string;
}

export interface ClassActivity {
  id: string;
  title: string;
  category: ActivityCategory;
  eventDate: string;
  location: string;
  description: string;
  isPinned: boolean;
  authorName: string;
  authorRole: UserRole;
  updatedAt: string;
}

export interface AttendanceRecord {
  id: string;
  date: string;
  studentId: string;
  studentName: string;
  studentAbsen: number;
  status: AttendanceStatus;
  note: string;
  updatedByName: string;
  updatedAt: string;
}

export interface CashRecord {
  id: string;
  monthKey: string;
  studentId: string;
  studentName: string;
  studentAbsen: number;
  week1: boolean;
  week2: boolean;
  week3: boolean;
  week4: boolean;
  weeklyAmount: number;
  note: string;
  updatedByName: string;
  updatedAt: string;
}

export interface CashExpense {
  id: string;
  monthKey: string;
  title: string;
  amount: number;
  expenseDate: string;
  note: string;
  recordedByName: string;
  updatedAt: string;
}

export interface GroupItem {
  groupNumber: number;
  leaderId: string;
  memberIds: string[];
}

export interface GroupSet {
  id: string;
  title: string;
  mode: 'count' | 'size';
  strategy: 'random' | 'zigzag';
  createdByName: string;
  createdByRole: UserRole;
  createdAt: string;
  groups: GroupItem[];
}

export interface PortalData {
  classConfig: ClassConfig;
  students: StudentRoster[];
  subjects: Subject[];
  schedules: ScheduleSlot[];
  activities: ClassActivity[];
  attendance: AttendanceRecord[];
  cashRecords: CashRecord[];
  cashExpenses: CashExpense[];
  groupSets: GroupSet[];
}

export const WEEKLY_FEE = 5000;

export const DAY_ORDER: Record<DayName, number> = {
  Senin: 1,
  Selasa: 2,
  Rabu: 3,
  Kamis: 4,
  Jumat: 5,
  Sabtu: 6,
};

export const DAYS_LIST: DayName[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export const ACTIVITY_CATEGORIES: ActivityCategory[] = [
  'Pengumuman',
  'Kegiatan',
  'Tugas',
  'Piket',
];

export const ROLE_OPTIONS: Array<{ value: UserRole; label: string }> = [
  { value: 'wali_kelas', label: 'Wali Kelas' },
  { value: 'ketua_kelas', label: 'Ketua Kelas' },
  { value: 'sekretaris', label: 'Sekretaris' },
  { value: 'bendahara', label: 'Bendahara' },
  { value: 'anggota', label: 'Anggota' },
];

export const ROLE_LABELS: Record<UserRole, string> = {
  wali_kelas: 'Wali Kelas',
  ketua_kelas: 'Ketua Kelas',
  sekretaris: 'Sekretaris',
  bendahara: 'Bendahara',
  anggota: 'Anggota',
};

export const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  H: 'Hadir',
  I: 'Izin',
  S: 'Sakit',
  A: 'Alpa',
};

export function canEditAttendanceRole(role: UserRole): boolean {
  return role === 'wali_kelas' || role === 'ketua_kelas' || role === 'sekretaris';
}

export function canEditKasRole(role: UserRole): boolean {
  return role === 'wali_kelas' || role === 'ketua_kelas' || role === 'bendahara';
}

export function canManageRosterRole(role: UserRole): boolean {
  return role !== 'anggota';
}

export function canEditClassConfigRole(role: UserRole): boolean {
  return role === 'wali_kelas' || role === 'ketua_kelas';
}

export const SCHEMA_LIMITS = {
  displayNameMax: 80,
  nisMax: 30,
  classNameMax: 40,
  subjectCodeMax: 20,
  subjectNameMax: 80,
  teacherMax: 80,
  roomMax: 40,
  subjectDescMax: 300,
  activityTitleMax: 120,
  activityLocationMax: 80,
  activityDescMax: 1000,
  cashNoteMax: 200,
  expenseTitleMax: 120,
};

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(): string {
  return getTodayIso().slice(0, 7);
}

export function formatMonthLabel(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const year = Number(yearStr);
  const monthIdx = Number(monthStr) - 1;
  const months = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  if (Number.isNaN(year) || monthIdx < 0 || monthIdx > 11) {
    return monthKey;
  }
  return `${months[monthIdx]} ${year}`;
}

export function getTodayDayName(): DayName {
  const dayIndex = new Date().getDay();
  const map: Record<number, DayName> = {
    0: 'Senin',
    1: 'Senin',
    2: 'Selasa',
    3: 'Rabu',
    4: 'Kamis',
    5: 'Jumat',
    6: 'Sabtu',
  };
  return map[dayIndex] || 'Senin';
}

export function formatIndoDate(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
  ];
  return `${d} ${months[m - 1] || ''} ${y}`;
}
