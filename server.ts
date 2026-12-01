import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

type UserRole = 'wali_kelas' | 'ketua_kelas' | 'sekretaris' | 'bendahara' | 'anggota';
type DayName = 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu';
type ActivityCategory = 'Pengumuman' | 'Kegiatan' | 'Tugas' | 'Piket';
type AttendanceStatus = 'H' | 'I' | 'S' | 'A';

interface ClassStructure {
  ketuaMurid: string;
  wakilKetuaMurid: string;
  sekretaris1: string;
  sekretaris2: string;
  bendahara1: string;
  bendahara2: string;
}

interface PiketDay {
  day: string;
  members: string[];
}

interface ClassConfig {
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

interface StudentRoster {
  id: string;
  absen: number;
  name: string;
  nis: string;
  classCode: string;
}

interface Subject {
  id: string;
  code: string;
  name: string;
  teacher: string;
  room: string;
  hoursPerWeek: number;
  description: string;
}

interface ScheduleSlot {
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

interface ClassActivity {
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

interface AttendanceRecord {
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

interface CashRecord {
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

interface CashExpense {
  id: string;
  monthKey: string;
  title: string;
  amount: number;
  expenseDate: string;
  note: string;
  recordedByName: string;
  updatedAt: string;
}

interface GroupItem {
  groupNumber: number;
  leaderId: string;
  memberIds: string[];
}

interface GroupSet {
  id: string;
  title: string;
  mode: 'count' | 'size';
  strategy: 'random' | 'zigzag';
  createdByName: string;
  createdByRole: UserRole;
  createdAt: string;
  groups: GroupItem[];
}

interface PortalDatabase {
  seedVersion?: string;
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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'class-portal.json');
const CURRENT_SEED_VERSION = 'sman1tasik-x03-v1';

const VALID_ROLES: UserRole[] = [
  'wali_kelas',
  'ketua_kelas',
  'sekretaris',
  'bendahara',
  'anggota',
];

const DAY_ORDER: Record<DayName, number> = {
  Senin: 1,
  Selasa: 2,
  Rabu: 3,
  Kamis: 4,
  Jumat: 5,
  Sabtu: 6,
};

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getMonthKey(): string {
  return getTodayIso().slice(0, 7);
}

function createSeedData(): PortalDatabase {
  const today = getTodayIso();
  const monthKey = getMonthKey();
  const nowIso = new Date().toISOString();

  const rawStudents: Array<[string, string]> = [
    ['0113256570', 'Adreena Khayla Raissa'],
    ['0103453917', 'Alvito Santosa Ariabhumi'],
    ['0118240065', 'Armina Mutiara Azzahara'],
    ['0103052653', 'Arvel Praditama Firdaus'],
    ['0113297205', 'Belva Nimeesha Pahlevi'],
    ['0109363290', 'Cheyza Laila Majidah'],
    ['0103368164', "Faa'iq Abdul Khosi"],
    ['0107015994', 'Fadila Nur Faizah'],
    ['0108774778', 'Fadli Muhammad Hafizh'],
    ['3113495378', 'Ghina Uswah Karima'],
    ['0109738291', 'Kiandra Iwana Putri'],
    ['0108664523', 'Lady Calysta Rachma Dyantika'],
    ['0117547434', 'Muhammad El Qowiyyul Amin'],
    ['0118374643', 'Muhammad Fawwaz Dzakir'],
    ['0103656535', 'Muhammad Haikal Lutviansyah'],
    ['0109277588', 'Muhammad Subhan Wildan Fauzi'],
    ['0108368556', 'Muhammad Syahbi Albiyan Sururi'],
    ['0105440503', 'Muhammad Wafa Rahiq Makhtum'],
    ['0126347196', 'Nafiddien Maliyana'],
    ['0104749639', 'Najila Alfia Mumtaz'],
    ['0113965873', 'Patrialis Nur Agni Al Hasby'],
    ['0105081996', 'Pranaja Banu Abhirama'],
    ['0119277277', 'Qairen Khansa Shafiradewi'],
    ['0115261702', 'Ratu Diena Yasmin'],
    ['0112105304', 'Raya Fauzan Nurjamil'],
    ['0101613855', 'Rayhan Mahardika Putra'],
    ['0109882561', 'Riri Huriati Azra'],
    ['0102618516', 'Riyana Ardefta Afriliani'],
    ['0119302107', 'Sabitah Aruna Widyatamaka'],
    ['0115364015', 'Sayu Ngurah Muqit Indraprameswari'],
    ['0108392227', 'Widyana Althafunnisa'],
    ['0117725529', 'Zahra Mufida Syahida'],
  ];

  const students: StudentRoster[] = rawStudents.map(([nis, name], idx) => ({
    id: `siswa-${String(idx + 1).padStart(2, '0')}`,
    absen: idx + 1,
    name,
    nis,
    classCode: 'X-03',
  }));

  const subjects: Subject[] = [
    {
      id: 'mapel-bsun',
      code: 'BSUN',
      name: 'Bahasa Sunda',
      teacher: 'Susi Yahara, S.S.',
      room: 'Ruang X-03',
      hoursPerWeek: 2,
      description: 'Bahasa dan sastra Sunda serta komunikasi daerah.',
    },
    {
      id: 'mapel-mtk',
      code: 'MTK',
      name: 'Matematika',
      teacher: 'Hilman Fauzi Rahmatiah, S.Pd.',
      room: 'Ruang X-03',
      hoursPerWeek: 4,
      description: 'Eksponen, logaritma, barisan deret, dan sistem persamaan.',
    },
    {
      id: 'mapel-inf',
      code: 'INF',
      name: 'Informatika',
      teacher: 'Iwan Suryana, S.Pd.',
      room: 'Lab Informatika',
      hoursPerWeek: 2,
      description: 'Berpikir komputasional, algoritma dasar, dan sistem komputer.',
    },
    {
      id: 'mapel-kka',
      code: 'KKA',
      name: 'Koding dan Kecerdasan Artifisial',
      teacher: 'Wina Wulansari, S.Pd.',
      room: 'Lab Komputer',
      hoursPerWeek: 2,
      description: 'Pemrograman dasar dan pengenalan kecerdasan artifisial.',
    },
    {
      id: 'mapel-geo',
      code: 'GEO',
      name: 'Geografi',
      teacher: 'Ujang Jerry Melica, S.Pd., M.Pd.',
      room: 'Ruang X-03',
      hoursPerWeek: 2,
      description: 'Konsep dasar geografi, pemetaan, dan dinamika litosfer.',
    },
    {
      id: 'mapel-ppkn',
      code: 'PPKN',
      name: 'Pendidikan Pancasila',
      teacher: 'Peti Puspitasari, S.H.',
      room: 'Ruang X-03',
      hoursPerWeek: 2,
      description: 'Nilai Pancasila, konstitusi, dan kesadaran berbangsa.',
    },
    {
      id: 'mapel-bk',
      code: 'BK',
      name: 'Bimbingan Konseling',
      teacher: 'Indah Nira Natalia, S.Pd.',
      room: 'Ruang X-03',
      hoursPerWeek: 1,
      description: 'Pengembangan diri, perencanaan belajar, dan bimbingan karier.',
    },
    {
      id: 'mapel-bing',
      code: 'BING',
      name: 'Bahasa Inggris',
      teacher: 'Nisa El Fitri, S.Pd.',
      room: 'Ruang X-03',
      hoursPerWeek: 3,
      description: 'Recount text, descriptive text, dan academic speaking.',
    },
    {
      id: 'mapel-bind',
      code: 'BIND',
      name: 'Bahasa Indonesia',
      teacher: 'Deki Giatama, S.Pd.',
      room: 'Ruang X-03',
      hoursPerWeek: 3,
      description: 'Teks laporan hasil observasi, anekdot, dan hikayat.',
    },
    {
      id: 'mapel-pjok',
      code: 'PJOK',
      name: 'Pendidikan Jasmani, Olahraga, dan Kesehatan',
      teacher: 'Amaia Francisca Yudistia, S.Pd.',
      room: 'Lapangan Olahraga',
      hoursPerWeek: 3,
      description: 'Kebugaran jasmani, permainan bola besar, dan atletik.',
    },
    {
      id: 'mapel-pkwu',
      code: 'PKWU',
      name: 'Prakarya dan Kewirausahaan',
      teacher: 'Hj. Rinin Anggriani, S.Pd.',
      room: 'Ruang X-03',
      hoursPerWeek: 2,
      description: 'Kerajinan berbasis budaya lokal dan dasar kewirausahaan.',
    },
    {
      id: 'mapel-eko',
      code: 'EKO',
      name: 'Ekonomi',
      teacher: 'Gina Pertiwi, S.Pd.',
      room: 'Ruang X-03',
      hoursPerWeek: 3,
      description: 'Ilmu ekonomi dasar, kelangkaan, dan mekanisme pasar.',
    },
    {
      id: 'mapel-bio',
      code: 'BIO',
      name: 'Biologi',
      teacher: 'Anna Pertiwi, S.Pd.',
      room: 'Lab Biologi',
      hoursPerWeek: 3,
      description: 'Keanekaragaman hayati, virus, dan ekosistem.',
    },
    {
      id: 'mapel-sej',
      code: 'SEJ',
      name: 'Sejarah',
      teacher: 'Feronika Sryudha Whardiyantie, S.Pd.',
      room: 'Ruang X-03',
      hoursPerWeek: 2,
      description: 'Konsep ilmu sejarah dan peradaban awal Nusantara.',
    },
    {
      id: 'mapel-sos',
      code: 'SOS',
      name: 'Sosiologi',
      teacher: 'Yosep Sandy Faturahman, S.Pd.',
      room: 'Ruang X-03',
      hoursPerWeek: 2,
      description: 'Interaksi sosial, nilai, norma, dan gejala sosial.',
    },
    {
      id: 'mapel-kim',
      code: 'KIM',
      name: 'Kimia',
      teacher: 'Simi Wahyuni, S.Pd.',
      room: 'Lab Kimia',
      hoursPerWeek: 3,
      description: 'Struktur atom, sistem periodik unsur, dan ikatan kimia.',
    },
    {
      id: 'mapel-fis',
      code: 'FIS',
      name: 'Fisika',
      teacher: 'Nurma Mahendra Sani, S.Si.',
      room: 'Lab Fisika',
      hoursPerWeek: 3,
      description: 'Pengukuran, besaran satuan, dan prinsip kerja ilmiah.',
    },
    {
      id: 'mapel-pabp',
      code: 'PABP',
      name: 'Pendidikan Agama dan Budi Pekerti',
      teacher: 'Acep Maman, S.Ag.',
      room: 'Ruang X-03',
      hoursPerWeek: 2,
      description: 'Pendidikan akhlak, ibadah, dan budi pekerti luhur.',
    },
    {
      id: 'mapel-keg',
      code: 'SATAS',
      name: 'Kegiatan Sekolah & Pembiasaan',
      teacher: 'Susi Yahara, S.S. / Tim Sekolah',
      room: 'SMA Negeri 1 Tasikmalaya',
      hoursPerWeek: 10,
      description: 'Habit Karakter, Literasi, Kewalikelasan, SATAS Kidemang, Tadarus, Makan Bergizi Gratis, dan Salat Berjamaah.',
    },
  ];

  const schedules: ScheduleSlot[] = [
    // SENIN
    { id: 'sen-01', day: 'Senin', dayOrder: 1, startTime: '06:00', endTime: '06:30', subjectId: 'mapel-keg', subjectName: 'Tutup Pintu Gerbang / Habit Karakter / Literasi', teacher: 'Tim Ketertiban', room: 'Gerbang & Ruang X-03' },
    { id: 'sen-02', day: 'Senin', dayOrder: 1, startTime: '06:30', endTime: '08:00', subjectId: 'mapel-keg', subjectName: 'Upacara / Satas Exion / Sharing Session', teacher: 'Tim Sekolah', room: 'Lapangan Utama' },
    { id: 'sen-03', day: 'Senin', dayOrder: 1, startTime: '08:00', endTime: '08:40', subjectId: 'mapel-keg', subjectName: 'Kewalikelasan (Satuan Seni Berseka - Satas Kidemang)', teacher: 'Susi Yahara, S.S.', room: 'Ruang X-03' },
    { id: 'sen-04', day: 'Senin', dayOrder: 1, startTime: '08:40', endTime: '09:20', subjectId: 'mapel-keg', subjectName: 'Kewalikelasan (Tadarus - Poe Ibu - Konseling)', teacher: 'Susi Yahara, S.S.', room: 'Ruang X-03' },
    { id: 'sen-05', day: 'Senin', dayOrder: 1, startTime: '09:20', endTime: '10:00', subjectId: 'mapel-keg', subjectName: 'Makan Bergizi Gratis', teacher: 'Panitia Kelas', room: 'Ruang X-03' },
    { id: 'sen-06', day: 'Senin', dayOrder: 1, startTime: '10:00', endTime: '10:45', subjectId: 'mapel-bsun', subjectName: 'Bahasa Sunda', teacher: 'Susi Yahara, S.S.', room: 'Ruang X-03' },
    { id: 'sen-07', day: 'Senin', dayOrder: 1, startTime: '10:45', endTime: '11:30', subjectId: 'mapel-bsun', subjectName: 'Bahasa Sunda', teacher: 'Susi Yahara, S.S.', room: 'Ruang X-03' },
    { id: 'sen-08', day: 'Senin', dayOrder: 1, startTime: '11:30', endTime: '12:35', subjectId: 'mapel-keg', subjectName: 'Salat Dzuhur Berjamaah & Istirahat', teacher: 'Tim Keagamaan', room: 'Masjid Sekolah' },
    { id: 'sen-09', day: 'Senin', dayOrder: 1, startTime: '12:35', endTime: '13:10', subjectId: 'mapel-mtk', subjectName: 'Matematika', teacher: 'Hilman Fauzi Rahmatiah, S.Pd.', room: 'Ruang X-03' },
    { id: 'sen-10', day: 'Senin', dayOrder: 1, startTime: '13:10', endTime: '13:45', subjectId: 'mapel-mtk', subjectName: 'Matematika', teacher: 'Hilman Fauzi Rahmatiah, S.Pd.', room: 'Ruang X-03' },
    { id: 'sen-11', day: 'Senin', dayOrder: 1, startTime: '13:45', endTime: '14:20', subjectId: 'mapel-inf', subjectName: 'Informatika', teacher: 'Iwan Suryana, S.Pd.', room: 'Lab Informatika' },
    { id: 'sen-12', day: 'Senin', dayOrder: 1, startTime: '14:20', endTime: '15:00', subjectId: 'mapel-inf', subjectName: 'Informatika', teacher: 'Iwan Suryana, S.Pd.', room: 'Lab Informatika' },
    { id: 'sen-13', day: 'Senin', dayOrder: 1, startTime: '15:00', endTime: '15:45', subjectId: 'mapel-keg', subjectName: 'Salat Asar Berjamaah & Istirahat', teacher: 'Tim Keagamaan', room: 'Masjid Sekolah' },
    { id: 'sen-14', day: 'Senin', dayOrder: 1, startTime: '15:45', endTime: '17:00', subjectId: 'mapel-keg', subjectName: 'Pulang', teacher: 'Wali Kelas', room: 'SMA Negeri 1 Tasikmalaya' },
    { id: 'sen-15', day: 'Senin', dayOrder: 1, startTime: '17:00', endTime: '18:00', subjectId: 'mapel-keg', subjectName: 'Tutup Gerbang', teacher: 'Keamanan Sekolah', room: 'Gerbang Sekolah' },

    // SELASA
    { id: 'sel-01', day: 'Selasa', dayOrder: 2, startTime: '06:00', endTime: '06:30', subjectId: 'mapel-keg', subjectName: 'Tutup Pintu Gerbang / Habit Karakter / Literasi', teacher: 'Tim Ketertiban', room: 'Gerbang & Ruang X-03' },
    { id: 'sel-02', day: 'Selasa', dayOrder: 2, startTime: '06:30', endTime: '06:45', subjectId: 'mapel-keg', subjectName: 'SATAS Kidemang - Tadarus dan Poe Ibu', teacher: 'Susi Yahara, S.S.', room: 'Ruang X-03' },
    { id: 'sel-03', day: 'Selasa', dayOrder: 2, startTime: '06:45', endTime: '07:25', subjectId: 'mapel-kka', subjectName: 'Koding dan Kecerdasan Artifisial', teacher: 'Wina Wulansari, S.Pd.', room: 'Lab Komputer' },
    { id: 'sel-04', day: 'Selasa', dayOrder: 2, startTime: '07:25', endTime: '08:05', subjectId: 'mapel-kka', subjectName: 'Koding dan Kecerdasan Artifisial', teacher: 'Wina Wulansari, S.Pd.', room: 'Lab Komputer' },
    { id: 'sel-05', day: 'Selasa', dayOrder: 2, startTime: '08:05', endTime: '08:45', subjectId: 'mapel-geo', subjectName: 'Geografi', teacher: 'Ujang Jerry Melica, S.Pd., M.Pd.', room: 'Ruang X-03' },
    { id: 'sel-06', day: 'Selasa', dayOrder: 2, startTime: '08:45', endTime: '09:25', subjectId: 'mapel-geo', subjectName: 'Geografi', teacher: 'Ujang Jerry Melica, S.Pd., M.Pd.', room: 'Ruang X-03' },
    { id: 'sel-07', day: 'Selasa', dayOrder: 2, startTime: '09:25', endTime: '10:10', subjectId: 'mapel-keg', subjectName: 'Istirahat & Makan Bergizi Gratis', teacher: 'Panitia Kelas', room: 'Ruang X-03' },
    { id: 'sel-08', day: 'Selasa', dayOrder: 2, startTime: '10:10', endTime: '10:50', subjectId: 'mapel-ppkn', subjectName: 'Pendidikan Pancasila', teacher: 'Peti Puspitasari, S.H.', room: 'Ruang X-03' },
    { id: 'sel-09', day: 'Selasa', dayOrder: 2, startTime: '10:50', endTime: '11:30', subjectId: 'mapel-ppkn', subjectName: 'Pendidikan Pancasila', teacher: 'Peti Puspitasari, S.H.', room: 'Ruang X-03' },
    { id: 'sel-10', day: 'Selasa', dayOrder: 2, startTime: '11:30', endTime: '12:35', subjectId: 'mapel-keg', subjectName: 'Salat Dzuhur Berjamaah & Istirahat', teacher: 'Tim Keagamaan', room: 'Masjid Sekolah' },
    { id: 'sel-11', day: 'Selasa', dayOrder: 2, startTime: '12:35', endTime: '13:10', subjectId: 'mapel-bk', subjectName: 'Bimbingan Konseling', teacher: 'Indah Nira Natalia, S.Pd.', room: 'Ruang X-03' },
    { id: 'sel-12', day: 'Selasa', dayOrder: 2, startTime: '13:10', endTime: '13:45', subjectId: 'mapel-bing', subjectName: 'Bahasa Inggris', teacher: 'Nisa El Fitri, S.Pd.', room: 'Ruang X-03' },
    { id: 'sel-13', day: 'Selasa', dayOrder: 2, startTime: '13:45', endTime: '14:20', subjectId: 'mapel-bing', subjectName: 'Bahasa Inggris', teacher: 'Nisa El Fitri, S.Pd.', room: 'Ruang X-03' },
    { id: 'sel-14', day: 'Selasa', dayOrder: 2, startTime: '14:20', endTime: '15:00', subjectId: 'mapel-bing', subjectName: 'Bahasa Inggris', teacher: 'Nisa El Fitri, S.Pd.', room: 'Ruang X-03' },
    { id: 'sel-15', day: 'Selasa', dayOrder: 2, startTime: '15:00', endTime: '15:45', subjectId: 'mapel-keg', subjectName: 'Salat Asar Berjamaah & Istirahat', teacher: 'Tim Keagamaan', room: 'Masjid Sekolah' },
    { id: 'sel-16', day: 'Selasa', dayOrder: 2, startTime: '15:45', endTime: '17:00', subjectId: 'mapel-keg', subjectName: 'Kegiatan Kosong', teacher: '-', room: 'SMA Negeri 1 Tasikmalaya' },
    { id: 'sel-17', day: 'Selasa', dayOrder: 2, startTime: '17:00', endTime: '17:45', subjectId: 'mapel-keg', subjectName: 'Tutup Gerbang', teacher: 'Keamanan Sekolah', room: 'Gerbang Sekolah' },

    // RABU
    { id: 'rab-01', day: 'Rabu', dayOrder: 3, startTime: '06:00', endTime: '06:30', subjectId: 'mapel-keg', subjectName: 'Tutup Pintu Gerbang / Habit Karakter / Literasi', teacher: 'Tim Ketertiban', room: 'Gerbang & Ruang X-03' },
    { id: 'rab-02', day: 'Rabu', dayOrder: 3, startTime: '06:30', endTime: '06:45', subjectId: 'mapel-keg', subjectName: 'SATAS Kidemang - Tadarus dan Poe Ibu', teacher: 'Susi Yahara, S.S.', room: 'Ruang X-03' },
    { id: 'rab-03', day: 'Rabu', dayOrder: 3, startTime: '06:45', endTime: '07:25', subjectId: 'mapel-bind', subjectName: 'Bahasa Indonesia', teacher: 'Deki Giatama, S.Pd.', room: 'Ruang X-03' },
    { id: 'rab-04', day: 'Rabu', dayOrder: 3, startTime: '07:25', endTime: '08:05', subjectId: 'mapel-bind', subjectName: 'Bahasa Indonesia', teacher: 'Deki Giatama, S.Pd.', room: 'Ruang X-03' },
    { id: 'rab-05', day: 'Rabu', dayOrder: 3, startTime: '08:05', endTime: '08:45', subjectId: 'mapel-bind', subjectName: 'Bahasa Indonesia', teacher: 'Deki Giatama, S.Pd.', room: 'Ruang X-03' },
    { id: 'rab-06', day: 'Rabu', dayOrder: 3, startTime: '08:45', endTime: '09:25', subjectId: 'mapel-pjok', subjectName: 'Pendidikan Jasmani, Olahraga, dan Kesehatan', teacher: 'Amaia Francisca Yudistia, S.Pd.', room: 'Lapangan Olahraga' },
    { id: 'rab-07', day: 'Rabu', dayOrder: 3, startTime: '09:25', endTime: '10:10', subjectId: 'mapel-keg', subjectName: 'Istirahat & Makan Bergizi Gratis', teacher: 'Panitia Kelas', room: 'Ruang X-03' },
    { id: 'rab-08', day: 'Rabu', dayOrder: 3, startTime: '10:10', endTime: '10:50', subjectId: 'mapel-pjok', subjectName: 'Pendidikan Jasmani, Olahraga, dan Kesehatan', teacher: 'Amaia Francisca Yudistia, S.Pd.', room: 'Lapangan Olahraga' },
    { id: 'rab-09', day: 'Rabu', dayOrder: 3, startTime: '10:50', endTime: '11:30', subjectId: 'mapel-pjok', subjectName: 'Pendidikan Jasmani, Olahraga, dan Kesehatan', teacher: 'Amaia Francisca Yudistia, S.Pd.', room: 'Lapangan Olahraga' },
    { id: 'rab-10', day: 'Rabu', dayOrder: 3, startTime: '11:30', endTime: '12:35', subjectId: 'mapel-keg', subjectName: 'Salat Dzuhur Berjamaah & Istirahat', teacher: 'Tim Keagamaan', room: 'Masjid Sekolah' },
    { id: 'rab-11', day: 'Rabu', dayOrder: 3, startTime: '12:35', endTime: '13:10', subjectId: 'mapel-pkwu', subjectName: 'Prakarya dan Kewirausahaan', teacher: 'Hj. Rinin Anggriani, S.Pd.', room: 'Ruang X-03' },
    { id: 'rab-12', day: 'Rabu', dayOrder: 3, startTime: '13:10', endTime: '13:45', subjectId: 'mapel-pkwu', subjectName: 'Prakarya dan Kewirausahaan', teacher: 'Hj. Rinin Anggriani, S.Pd.', room: 'Ruang X-03' },
    { id: 'rab-13', day: 'Rabu', dayOrder: 3, startTime: '13:45', endTime: '14:20', subjectId: 'mapel-mtk', subjectName: 'Matematika', teacher: 'Hilman Fauzi Rahmatiah, S.Pd.', room: 'Ruang X-03' },
    { id: 'rab-14', day: 'Rabu', dayOrder: 3, startTime: '14:20', endTime: '15:00', subjectId: 'mapel-mtk', subjectName: 'Matematika', teacher: 'Hilman Fauzi Rahmatiah, S.Pd.', room: 'Ruang X-03' },
    { id: 'rab-15', day: 'Rabu', dayOrder: 3, startTime: '15:00', endTime: '15:45', subjectId: 'mapel-keg', subjectName: 'Salat Asar Berjamaah & Istirahat', teacher: 'Tim Keagamaan', room: 'Masjid Sekolah' },
    { id: 'rab-16', day: 'Rabu', dayOrder: 3, startTime: '15:45', endTime: '17:00', subjectId: 'mapel-keg', subjectName: 'Kegiatan Kosong', teacher: '-', room: 'SMA Negeri 1 Tasikmalaya' },
    { id: 'rab-17', day: 'Rabu', dayOrder: 3, startTime: '17:00', endTime: '17:45', subjectId: 'mapel-keg', subjectName: 'Pulang & Tutup Gerbang', teacher: 'Keamanan Sekolah', room: 'Gerbang Sekolah' },

    // KAMIS
    { id: 'kam-01', day: 'Kamis', dayOrder: 4, startTime: '06:00', endTime: '06:30', subjectId: 'mapel-keg', subjectName: 'Tutup Pintu Gerbang / Habit Karakter / Literasi', teacher: 'Tim Ketertiban', room: 'Gerbang & Ruang X-03' },
    { id: 'kam-02', day: 'Kamis', dayOrder: 4, startTime: '06:30', endTime: '06:45', subjectId: 'mapel-keg', subjectName: 'SATAS Kidemang - Tadarus dan Poe Ibu', teacher: 'Susi Yahara, S.S.', room: 'Ruang X-03' },
    { id: 'kam-03', day: 'Kamis', dayOrder: 4, startTime: '06:45', endTime: '07:25', subjectId: 'mapel-eko', subjectName: 'Ekonomi', teacher: 'Gina Pertiwi, S.Pd.', room: 'Ruang X-03' },
    { id: 'kam-04', day: 'Kamis', dayOrder: 4, startTime: '07:25', endTime: '08:05', subjectId: 'mapel-eko', subjectName: 'Ekonomi', teacher: 'Gina Pertiwi, S.Pd.', room: 'Ruang X-03' },
    { id: 'kam-05', day: 'Kamis', dayOrder: 4, startTime: '08:05', endTime: '08:45', subjectId: 'mapel-eko', subjectName: 'Ekonomi', teacher: 'Gina Pertiwi, S.Pd.', room: 'Ruang X-03' },
    { id: 'kam-06', day: 'Kamis', dayOrder: 4, startTime: '08:45', endTime: '09:25', subjectId: 'mapel-bio', subjectName: 'Biologi', teacher: 'Anna Pertiwi, S.Pd.', room: 'Lab Biologi' },
    { id: 'kam-07', day: 'Kamis', dayOrder: 4, startTime: '09:25', endTime: '10:10', subjectId: 'mapel-keg', subjectName: 'Istirahat & Makan Bergizi Gratis', teacher: 'Panitia Kelas', room: 'Ruang X-03' },
    { id: 'kam-08', day: 'Kamis', dayOrder: 4, startTime: '10:10', endTime: '10:50', subjectId: 'mapel-bio', subjectName: 'Biologi', teacher: 'Anna Pertiwi, S.Pd.', room: 'Lab Biologi' },
    { id: 'kam-09', day: 'Kamis', dayOrder: 4, startTime: '10:50', endTime: '11:30', subjectId: 'mapel-bio', subjectName: 'Biologi', teacher: 'Anna Pertiwi, S.Pd.', room: 'Lab Biologi' },
    { id: 'kam-10', day: 'Kamis', dayOrder: 4, startTime: '11:30', endTime: '12:35', subjectId: 'mapel-keg', subjectName: 'Salat Dzuhur Berjamaah & Istirahat', teacher: 'Tim Keagamaan', room: 'Masjid Sekolah' },
    { id: 'kam-11', day: 'Kamis', dayOrder: 4, startTime: '12:35', endTime: '13:10', subjectId: 'mapel-sej', subjectName: 'Sejarah', teacher: 'Feronika Sryudha Whardiyantie, S.Pd.', room: 'Ruang X-03' },
    { id: 'kam-12', day: 'Kamis', dayOrder: 4, startTime: '13:10', endTime: '13:45', subjectId: 'mapel-sej', subjectName: 'Sejarah', teacher: 'Feronika Sryudha Whardiyantie, S.Pd.', room: 'Ruang X-03' },
    { id: 'kam-13', day: 'Kamis', dayOrder: 4, startTime: '13:45', endTime: '14:20', subjectId: 'mapel-sos', subjectName: 'Sosiologi', teacher: 'Yosep Sandy Faturahman, S.Pd.', room: 'Ruang X-03' },
    { id: 'kam-14', day: 'Kamis', dayOrder: 4, startTime: '14:20', endTime: '15:00', subjectId: 'mapel-sos', subjectName: 'Sosiologi', teacher: 'Yosep Sandy Faturahman, S.Pd.', room: 'Ruang X-03' },
    { id: 'kam-15', day: 'Kamis', dayOrder: 4, startTime: '15:00', endTime: '15:45', subjectId: 'mapel-keg', subjectName: 'Salat Asar Berjamaah & Istirahat', teacher: 'Tim Keagamaan', room: 'Masjid Sekolah' },
    { id: 'kam-16', day: 'Kamis', dayOrder: 4, startTime: '15:45', endTime: '17:00', subjectId: 'mapel-keg', subjectName: 'Kegiatan Kosong', teacher: '-', room: 'SMA Negeri 1 Tasikmalaya' },
    { id: 'kam-17', day: 'Kamis', dayOrder: 4, startTime: '17:00', endTime: '17:45', subjectId: 'mapel-keg', subjectName: 'Pulang & Tutup Gerbang', teacher: 'Keamanan Sekolah', room: 'Gerbang Sekolah' },

    // JUMAT
    { id: 'jum-01', day: 'Jumat', dayOrder: 5, startTime: '06:00', endTime: '06:30', subjectId: 'mapel-keg', subjectName: 'Tutup Pintu Gerbang / Habit Karakter / Literasi', teacher: 'Tim Ketertiban', room: 'Gerbang & Ruang X-03' },
    { id: 'jum-02', day: 'Jumat', dayOrder: 5, startTime: '06:30', endTime: '07:10', subjectId: 'mapel-keg', subjectName: 'Sehat Jiwa Raga (Doa Bersama Lintas Agama & Budi Pekerti)', teacher: 'Tim Sekolah', room: 'Lapangan Utama' },
    { id: 'jum-03', day: 'Jumat', dayOrder: 5, startTime: '07:10', endTime: '07:50', subjectId: 'mapel-keg', subjectName: 'Sehat Jiwa Raga (Doa Bersama Lintas Agama & Budi Pekerti)', teacher: 'Tim Sekolah', room: 'Lapangan Utama' },
    { id: 'jum-04', day: 'Jumat', dayOrder: 5, startTime: '07:50', endTime: '08:50', subjectId: 'mapel-keg', subjectName: 'Makan Bergizi Gratis & Istirahat', teacher: 'Panitia Kelas', room: 'Ruang X-03' },
    { id: 'jum-05', day: 'Jumat', dayOrder: 5, startTime: '08:50', endTime: '09:30', subjectId: 'mapel-kim', subjectName: 'Kimia', teacher: 'Simi Wahyuni, S.Pd.', room: 'Lab Kimia' },
    { id: 'jum-06', day: 'Jumat', dayOrder: 5, startTime: '09:30', endTime: '10:10', subjectId: 'mapel-kim', subjectName: 'Kimia', teacher: 'Simi Wahyuni, S.Pd.', room: 'Lab Kimia' },
    { id: 'jum-07', day: 'Jumat', dayOrder: 5, startTime: '10:10', endTime: '10:50', subjectId: 'mapel-kim', subjectName: 'Kimia', teacher: 'Simi Wahyuni, S.Pd.', room: 'Lab Kimia' },
    { id: 'jum-08', day: 'Jumat', dayOrder: 5, startTime: '10:50', endTime: '11:30', subjectId: 'mapel-fis', subjectName: 'Fisika', teacher: 'Nurma Mahendra Sani, S.Si.', room: 'Lab Fisika' },
    { id: 'jum-09', day: 'Jumat', dayOrder: 5, startTime: '11:30', endTime: '11:45', subjectId: 'mapel-keg', subjectName: 'Persiapan Salat Dzuhur - Jumat-Cermin', teacher: 'Tim Keagamaan', room: 'Masjid Sekolah' },
    { id: 'jum-10', day: 'Jumat', dayOrder: 5, startTime: '11:45', endTime: '12:35', subjectId: 'mapel-keg', subjectName: 'Salat Dzuhur - Jumat-Cermin & Istirahat', teacher: 'Tim Keagamaan', room: 'Masjid Sekolah' },
    { id: 'jum-11', day: 'Jumat', dayOrder: 5, startTime: '12:35', endTime: '13:10', subjectId: 'mapel-fis', subjectName: 'Fisika', teacher: 'Nurma Mahendra Sani, S.Si.', room: 'Lab Fisika' },
    { id: 'jum-12', day: 'Jumat', dayOrder: 5, startTime: '13:10', endTime: '13:50', subjectId: 'mapel-fis', subjectName: 'Fisika', teacher: 'Nurma Mahendra Sani, S.Si.', room: 'Lab Fisika' },
    { id: 'jum-13', day: 'Jumat', dayOrder: 5, startTime: '13:50', endTime: '14:25', subjectId: 'mapel-pabp', subjectName: 'Pendidikan Agama dan Budi Pekerti', teacher: 'Acep Maman, S.Ag.', room: 'Ruang X-03' },
    { id: 'jum-14', day: 'Jumat', dayOrder: 5, startTime: '14:25', endTime: '15:00', subjectId: 'mapel-pabp', subjectName: 'Pendidikan Agama dan Budi Pekerti', teacher: 'Acep Maman, S.Ag.', room: 'Ruang X-03' },
    { id: 'jum-15', day: 'Jumat', dayOrder: 5, startTime: '15:00', endTime: '15:45', subjectId: 'mapel-keg', subjectName: 'Salat Asar Berjamaah & Istirahat', teacher: 'Tim Keagamaan', room: 'Masjid Sekolah' },
  ];

  const jadwalPiket: PiketDay[] = [
    { day: 'Senin', members: ['Belva', 'Fadli', 'M. Subhan', 'Qairen', 'Sayu', 'Zahra'] },
    { day: 'Selasa', members: ['Armina', 'Arvel', 'Cheyza', 'Fadila', 'M. Fawwaz', 'Riri', 'Sabitah'] },
    { day: 'Rabu', members: ['Alvito', 'M. Haikal', 'M. Syahbi', 'Nafiddien', 'Najila', 'Riyana', 'Widiyana'] },
    { day: 'Kamis', members: ['Adreena', 'Faaiq', 'Ghina', 'Kiandra', 'M. El Qowiyul', 'Rayhan'] },
    { day: 'Jumat', members: ['Lady', 'M. Wafa', 'Patrialis', 'Pranajabanu', 'Ratu', 'Raya'] },
  ];

  const activities: ClassActivity[] = [
    {
      id: 'keg-struktur-x03',
      title: 'Struktur Pengurus Kelas X-03 Tahun Ajaran 2025/2026',
      category: 'Pengumuman',
      eventDate: today,
      location: 'Ruang X-03 · SMAN 1 Tasikmalaya',
      description:
        'Wali Kelas: Susi Yahara, S.S.\nGuru Wali: Feronika Sryudha Wihardyantie, S.Pd.\nKetua Murid: Raya Fauzan Nurjamil\nWakil Ketua Murid: Muhammad Haikal Lutviansyah\nSekretaris I: Patrialis Nur Agni Al-hasby\nSekretaris II: Kiandra Irwana Putri\nBendahara I: Armina Mutiara Azzahara\nBendahara II: Muhammad Syahbi Albian Sururi',
      isPinned: true,
      authorName: 'Susi Yahara, S.S.',
      authorRole: 'wali_kelas',
      updatedAt: nowIso,
    },
    {
      id: 'keg-piket-x03',
      title: 'Jadwal Piket Kebersihan Kelas X-03 (Senin – Jumat)',
      category: 'Piket',
      eventDate: today,
      location: 'Ruang X-03',
      description:
        'Senin: Belva, Fadli, M. Subhan, Qairen, Sayu, Zahra\nSelasa: Armina, Arvel, Cheyza, Fadila, M. Fawwaz, Riri, Sabitah\nRabu: Alvito, M. Haikal, M. Syahbi, Nafiddien, Najila, Riyana, Widiyana\nKamis: Adreena, Faaiq, Ghina, Kiandra, M. El Qowiyul, Rayhan\nJumat: Lady, M. Wafa, Patrialis, Pranajabanu, Ratu, Raya',
      isPinned: true,
      authorName: 'Patrialis Nur Agni Al Hasby',
      authorRole: 'sekretaris',
      updatedAt: nowIso,
    },
    {
      id: 'keg-habit-pagi',
      title: 'Pembiasaan Pagi: Tutup Gerbang 06.30 & SATAS Kidemang',
      category: 'Kegiatan',
      eventDate: today,
      location: 'SMA Negeri 1 Tasikmalaya',
      description:
        'Seluruh siswa X-03 hadir sebelum pukul 06.30 WIB untuk kegiatan Habit Karakter, Literasi, Tadarus, dan Poe Ibu.',
      isPinned: false,
      authorName: 'Raya Fauzan Nurjamil',
      authorRole: 'ketua_kelas',
      updatedAt: nowIso,
    },
  ];

  const attendance: AttendanceRecord[] = students.map((st) => ({
    id: `${today}_${st.id}`,
    date: today,
    studentId: st.id,
    studentName: st.name,
    studentAbsen: st.absen,
    status: 'H',
    note: '',
    updatedByName: 'Patrialis Nur Agni Al Hasby',
    updatedAt: nowIso,
  }));

  const cashRecords: CashRecord[] = students.map((st) => ({
    id: `${monthKey}_${st.id}`,
    monthKey,
    studentId: st.id,
    studentName: st.name,
    studentAbsen: st.absen,
    week1: false,
    week2: false,
    week3: false,
    week4: false,
    weeklyAmount: 5000,
    note: '',
    updatedByName: 'Armina Mutiara Azzahara',
    updatedAt: nowIso,
  }));

  const cashExpenses: CashExpense[] = [];

  const groupSets: GroupSet[] = [
    {
      id: 'grp-piket-x03',
      title: 'Kelompok Piket Harian X-03',
      mode: 'count',
      strategy: 'zigzag',
      createdByName: 'Raya Fauzan Nurjamil',
      createdByRole: 'ketua_kelas',
      createdAt: nowIso,
      groups: [
        {
          groupNumber: 1,
          leaderId: 'siswa-05',
          memberIds: ['siswa-05', 'siswa-09', 'siswa-16', 'siswa-23', 'siswa-30', 'siswa-32'],
        },
        {
          groupNumber: 2,
          leaderId: 'siswa-03',
          memberIds: ['siswa-03', 'siswa-04', 'siswa-06', 'siswa-08', 'siswa-14', 'siswa-27', 'siswa-29'],
        },
        {
          groupNumber: 3,
          leaderId: 'siswa-02',
          memberIds: ['siswa-02', 'siswa-15', 'siswa-17', 'siswa-19', 'siswa-20', 'siswa-28', 'siswa-31'],
        },
        {
          groupNumber: 4,
          leaderId: 'siswa-01',
          memberIds: ['siswa-01', 'siswa-07', 'siswa-10', 'siswa-11', 'siswa-13', 'siswa-26'],
        },
        {
          groupNumber: 5,
          leaderId: 'siswa-12',
          memberIds: ['siswa-12', 'siswa-18', 'siswa-21', 'siswa-22', 'siswa-24', 'siswa-25'],
        },
      ],
    },
  ];

  return {
    seedVersion: CURRENT_SEED_VERSION,
    classConfig: {
      className: 'X-03',
      schoolName: 'SMA Negeri 1 Tasikmalaya',
      academicYear: '2025/2026',
      semester: 'Semester Ganjil',
      homeroomTeacher: 'Susi Yahara, S.S.',
      guruWali: 'Feronika Sryudha Wihardyantie, S.Pd.',
      weeklyFee: 5000,
      strukturKelas: {
        ketuaMurid: 'Raya Fauzan Nurjamil',
        wakilKetuaMurid: 'Muhammad Haikal Lutviansyah',
        sekretaris1: 'Patrialis Nur Agni Al-hasby',
        sekretaris2: 'Kiandra Irwana Putri',
        bendahara1: 'Armina Mutiara Azzahara',
        bendahara2: 'Muhammad Syahbi Albian Sururi',
      },
      jadwalPiket,
    },
    students,
    subjects,
    schedules,
    activities,
    attendance,
    cashRecords,
    cashExpenses,
    groupSets,
  };
}

function loadDatabase(): PortalDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    const seed = createSeedData();
    fs.writeFileSync(DATA_FILE, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as PortalDatabase;
    if (parsed.seedVersion !== CURRENT_SEED_VERSION) {
      const seed = createSeedData();
      fs.writeFileSync(DATA_FILE, JSON.stringify(seed, null, 2), 'utf8');
      return seed;
    }
    if (!parsed.attendance) parsed.attendance = [];
    if (!parsed.groupSets) parsed.groupSets = [];
    return parsed;
  } catch {
    const seed = createSeedData();
    fs.writeFileSync(DATA_FILE, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
}

let dbState: PortalDatabase = loadDatabase();
let writeChain: Promise<void> = Promise.resolve();

function persistDatabase(): Promise<void> {
  const snapshot = JSON.stringify(dbState, null, 2);
  writeChain = writeChain.then(async () => {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${DATA_FILE}.tmp`;
    await fs.promises.writeFile(tmpFile, snapshot, 'utf8');
    await fs.promises.rename(tmpFile, DATA_FILE);
  });
  return writeChain;
}

function getActor(req: express.Request): { role: UserRole; name: string; nis: string } | null {
  const roleRaw = String(req.header('x-user-role') || '').trim() as UserRole;
  const nameRaw = decodeURIComponent(String(req.header('x-user-name') || '').trim());
  const nisRaw = decodeURIComponent(String(req.header('x-user-nis') || '').trim());
  if (!VALID_ROLES.includes(roleRaw) || !nameRaw || !nisRaw) {
    return null;
  }
  return {
    role: roleRaw,
    name: nameRaw.slice(0, 80),
    nis: nisRaw.slice(0, 30),
  };
}

function canEditAttendance(role: UserRole): boolean {
  return role === 'wali_kelas' || role === 'ketua_kelas' || role === 'sekretaris';
}

function canEditKas(role: UserRole): boolean {
  return role === 'wali_kelas' || role === 'ketua_kelas' || role === 'bendahara';
}

function canManageRoster(role: UserRole): boolean {
  return role !== 'anggota';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/login', (req, res) => {
    const role = String(req.body?.role || '').trim() as UserRole;
    const name = String(req.body?.name || '').trim().slice(0, 80);
    const nis = String(req.body?.nis || '').trim().slice(0, 30);

    if (!VALID_ROLES.includes(role)) {
      res.status(400).json({ error: 'Pilih peran masuk yang valid.' });
      return;
    }
    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Masukkan nama lengkap minimal 2 karakter.' });
      return;
    }
    if (!nis || nis.length < 3) {
      res.status(400).json({ error: 'Masukkan NIS / NISN yang valid.' });
      return;
    }

    res.json({
      session: {
        role,
        name,
        nis,
        className: dbState.classConfig.className,
        loggedInAt: new Date().toISOString(),
      },
    });
  });

  app.get('/api/portal', (req, res) => {
    const actor = getActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Sesi belum login.' });
      return;
    }
    res.json(dbState);
  });

  app.put('/api/class-config', async (req, res) => {
    const actor = getActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Sesi belum login.' });
      return;
    }
    if (actor.role !== 'wali_kelas' && actor.role !== 'ketua_kelas') {
      res.status(403).json({ error: 'Hanya Wali Kelas atau Ketua Kelas yang dapat mengubah info kelas.' });
      return;
    }
    const className = String(req.body?.className || '').trim().slice(0, 50);
    const schoolName = String(req.body?.schoolName || '').trim().slice(0, 80);
    const homeroomTeacher = String(req.body?.homeroomTeacher || '').trim().slice(0, 80);
    const academicYear = String(req.body?.academicYear || '').trim().slice(0, 20);
    const guruWali = String(req.body?.guruWali || dbState.classConfig.guruWali || '').trim().slice(0, 80);
    if (!className || !schoolName || !homeroomTeacher || !academicYear) {
      res.status(400).json({ error: 'Semua kolom identitas kelas wajib diisi.' });
      return;
    }
    dbState.classConfig = {
      ...dbState.classConfig,
      className,
      schoolName,
      homeroomTeacher,
      guruWali,
      academicYear,
    };
    await persistDatabase();
    res.json(dbState.classConfig);
  });

  app.post('/api/subjects', async (req, res) => {
    const actor = getActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Sesi belum login.' });
      return;
    }
    const code = String(req.body?.code || '').trim().toUpperCase().slice(0, 20);
    const name = String(req.body?.name || '').trim().slice(0, 80);
    const teacher = String(req.body?.teacher || '').trim().slice(0, 80);
    const room = String(req.body?.room || '').trim().slice(0, 40);
    const hoursPerWeek = Math.min(12, Math.max(1, Number(req.body?.hoursPerWeek) || 2));
    const description = String(req.body?.description || '').trim().slice(0, 300);

    if (!code || !name || !teacher || !room) {
      res.status(400).json({ error: 'Kode, nama mapel, guru, dan ruang wajib diisi.' });
      return;
    }
    const subject: Subject = {
      id: `mapel-${crypto.randomUUID().slice(0, 8)}`,
      code,
      name,
      teacher,
      room,
      hoursPerWeek,
      description,
    };
    dbState.subjects.push(subject);
    await persistDatabase();
    res.json(subject);
  });

  app.put('/api/subjects/:id', async (req, res) => {
    const actor = getActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Sesi belum login.' });
      return;
    }
    const idx = dbState.subjects.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Mata pelajaran tidak ditemukan.' });
      return;
    }
    const code = String(req.body?.code || '').trim().toUpperCase().slice(0, 20);
    const name = String(req.body?.name || '').trim().slice(0, 80);
    const teacher = String(req.body?.teacher || '').trim().slice(0, 80);
    const room = String(req.body?.room || '').trim().slice(0, 40);
    const hoursPerWeek = Math.min(12, Math.max(1, Number(req.body?.hoursPerWeek) || 2));
    const description = String(req.body?.description || '').trim().slice(0, 300);

    if (!code || !name || !teacher || !room) {
      res.status(400).json({ error: 'Kode, nama mapel, guru, dan ruang wajib diisi.' });
      return;
    }
    dbState.subjects[idx] = {
      ...dbState.subjects[idx],
      code,
      name,
      teacher,
      room,
      hoursPerWeek,
      description,
    };
    dbState.schedules = dbState.schedules.map((sch) =>
      sch.subjectId === req.params.id
        ? { ...sch, subjectName: name, teacher, room }
        : sch
    );
    await persistDatabase();
    res.json(dbState.subjects[idx]);
  });

  app.delete('/api/subjects/:id', async (req, res) => {
    const actor = getActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Sesi belum login.' });
      return;
    }
    dbState.subjects = dbState.subjects.filter((s) => s.id !== req.params.id);
    dbState.schedules = dbState.schedules.filter((sch) => sch.subjectId !== req.params.id);
    await persistDatabase();
    res.json({ ok: true });
  });

  app.post('/api/schedules', async (req, res) => {
    const actor = getActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Sesi belum login.' });
      return;
    }
    const day = String(req.body?.day || '') as DayName;
    const startTime = String(req.body?.startTime || '').trim();
    const endTime = String(req.body?.endTime || '').trim();
    const subjectId = String(req.body?.subjectId || '').trim();
    const subj = dbState.subjects.find((s) => s.id === subjectId);

    if (!DAY_ORDER[day] || !subj || !startTime || !endTime) {
      res.status(400).json({ error: 'Data jadwal tidak lengkap.' });
      return;
    }
    const slot: ScheduleSlot = {
      id: `jad-${crypto.randomUUID().slice(0, 8)}`,
      day,
      dayOrder: DAY_ORDER[day],
      startTime,
      endTime,
      subjectId: subj.id,
      subjectName: subj.name,
      teacher: subj.teacher,
      room: subj.room,
    };
    dbState.schedules.push(slot);
    await persistDatabase();
    res.json(slot);
  });

  app.put('/api/schedules/:id', async (req, res) => {
    const actor = getActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Sesi belum login.' });
      return;
    }
    const idx = dbState.schedules.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Jadwal tidak ditemukan.' });
      return;
    }
    const day = String(req.body?.day || '') as DayName;
    const startTime = String(req.body?.startTime || '').trim();
    const endTime = String(req.body?.endTime || '').trim();
    const subjectId = String(req.body?.subjectId || '').trim();
    const subj = dbState.subjects.find((s) => s.id === subjectId);

    if (!DAY_ORDER[day] || !subj || !startTime || !endTime) {
      res.status(400).json({ error: 'Data jadwal tidak lengkap.' });
      return;
    }
    dbState.schedules[idx] = {
      ...dbState.schedules[idx],
      day,
      dayOrder: DAY_ORDER[day],
      startTime,
      endTime,
      subjectId: subj.id,
      subjectName: subj.name,
      teacher: subj.teacher,
      room: subj.room,
    };
    await persistDatabase();
    res.json(dbState.schedules[idx]);
  });

  app.delete('/api/schedules/:id', async (req, res) => {
    const actor = getActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Sesi belum login.' });
      return;
    }
    dbState.schedules = dbState.schedules.filter((s) => s.id !== req.params.id);
    await persistDatabase();
    res.json({ ok: true });
  });

  app.post('/api/activities', async (req, res) => {
    const actor = getActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Sesi belum login.' });
      return;
    }
    const title = String(req.body?.title || '').trim().slice(0, 120);
    const category = String(req.body?.category || 'Pengumuman') as ActivityCategory;
    const eventDate = String(req.body?.eventDate || getTodayIso()).trim().slice(0, 10);
    const location = String(req.body?.location || '').trim().slice(0, 80);
    const description = String(req.body?.description || '').trim().slice(0, 1000);
    const isPinned = Boolean(req.body?.isPinned);

    if (!title || !description) {
      res.status(400).json({ error: 'Judul dan isi informasi wajib diisi.' });
      return;
    }
    const item: ClassActivity = {
      id: `keg-${crypto.randomUUID().slice(0, 8)}`,
      title,
      category,
      eventDate,
      location,
      description,
      isPinned,
      authorName: actor.name,
      authorRole: actor.role,
      updatedAt: new Date().toISOString(),
    };
    dbState.activities.unshift(item);
    await persistDatabase();
    res.json(item);
  });

  app.put('/api/activities/:id', async (req, res) => {
    const actor = getActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Sesi belum login.' });
      return;
    }
    const idx = dbState.activities.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Informasi tidak ditemukan.' });
      return;
    }
    const title = String(req.body?.title || '').trim().slice(0, 120);
    const category = String(req.body?.category || 'Pengumuman') as ActivityCategory;
    const eventDate = String(req.body?.eventDate || getTodayIso()).trim().slice(0, 10);
    const location = String(req.body?.location || '').trim().slice(0, 80);
    const description = String(req.body?.description || '').trim().slice(0, 1000);
    const isPinned = Boolean(req.body?.isPinned);

    if (!title || !description) {
      res.status(400).json({ error: 'Judul dan isi informasi wajib diisi.' });
      return;
    }
    dbState.activities[idx] = {
      ...dbState.activities[idx],
      title,
      category,
      eventDate,
      location,
      description,
      isPinned,
      authorName: actor.name,
      authorRole: actor.role,
      updatedAt: new Date().toISOString(),
    };
    await persistDatabase();
    res.json(dbState.activities[idx]);
  });

  app.delete('/api/activities/:id', async (req, res) => {
    const actor = getActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Sesi belum login.' });
      return;
    }
    dbState.activities = dbState.activities.filter((a) => a.id !== req.params.id);
    await persistDatabase();
    res.json({ ok: true });
  });

  app.post('/api/students', async (req, res) => {
    const actor = getActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Sesi belum login.' });
      return;
    }
    if (!canManageRoster(actor.role)) {
      res.status(403).json({ error: 'Anggota tidak dapat mengubah daftar siswa.' });
      return;
    }
    const absen = Math.min(60, Math.max(1, Number(req.body?.absen) || 1));
    const name = String(req.body?.name || '').trim().slice(0, 80);
    const nis = String(req.body?.nis || '').trim().slice(0, 30);
    if (!name || !nis) {
      res.status(400).json({ error: 'Nama siswa dan NIS wajib diisi.' });
      return;
    }
    const student: StudentRoster = {
      id: `siswa-${crypto.randomUUID().slice(0, 8)}`,
      absen,
      name,
      nis,
      classCode: dbState.classConfig.className.replace(/\s+/g, '-'),
    };
    dbState.students.push(student);
    await persistDatabase();
    res.json(student);
  });

  app.delete('/api/students/:id', async (req, res) => {
    const actor = getActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Sesi belum login.' });
      return;
    }
    if (!canManageRoster(actor.role)) {
      res.status(403).json({ error: 'Anggota tidak dapat menghapus daftar siswa.' });
      return;
    }
    dbState.students = dbState.students.filter((s) => s.id !== req.params.id);
    await persistDatabase();
    res.json({ ok: true });
  });

  app.put('/api/attendance', async (req, res) => {
    const actor = getActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Sesi belum login.' });
      return;
    }
    if (!canEditAttendance(actor.role)) {
      res.status(403).json({ error: 'Hanya Wali Kelas, Ketua Kelas, atau Sekretaris yang dapat mencentang absensi.' });
      return;
    }
    const date = String(req.body?.date || '').trim().slice(0, 10);
    const studentId = String(req.body?.studentId || '').trim();
    const status = String(req.body?.status || 'H') as AttendanceStatus;
    const note = String(req.body?.note || '').trim().slice(0, 150);

    const student = dbState.students.find((s) => s.id === studentId);
    if (!student || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !['H', 'I', 'S', 'A'].includes(status)) {
      res.status(400).json({ error: 'Data absensi tidak valid.' });
      return;
    }

    const recordId = `${date}_${student.id}`;
    const idx = dbState.attendance.findIndex((a) => a.id === recordId);
    const entry: AttendanceRecord = {
      id: recordId,
      date,
      studentId: student.id,
      studentName: student.name,
      studentAbsen: student.absen,
      status,
      note,
      updatedByName: actor.name,
      updatedAt: new Date().toISOString(),
    };
    if (idx === -1) dbState.attendance.push(entry);
    else dbState.attendance[idx] = entry;
    await persistDatabase();
    res.json(entry);
  });

  app.put('/api/attendance/mark-all', async (req, res) => {
    const actor = getActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Sesi belum login.' });
      return;
    }
    if (!canEditAttendance(actor.role)) {
      res.status(403).json({ error: 'Hanya Wali Kelas, Ketua Kelas, atau Sekretaris yang dapat mencentang absensi.' });
      return;
    }
    const date = String(req.body?.date || '').trim().slice(0, 10);
    const status = String(req.body?.status || 'H') as AttendanceStatus;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !['H', 'I', 'S', 'A'].includes(status)) {
      res.status(400).json({ error: 'Tanggal atau status absensi tidak valid.' });
      return;
    }
    const nowIso = new Date().toISOString();
    for (const student of dbState.students) {
      const recordId = `${date}_${student.id}`;
      const idx = dbState.attendance.findIndex((a) => a.id === recordId);
      const entry: AttendanceRecord = {
        id: recordId,
        date,
        studentId: student.id,
        studentName: student.name,
        studentAbsen: student.absen,
        status,
        note: idx !== -1 ? dbState.attendance[idx].note : '',
        updatedByName: actor.name,
        updatedAt: nowIso,
      };
      if (idx === -1) dbState.attendance.push(entry);
      else dbState.attendance[idx] = entry;
    }
    await persistDatabase();
    res.json(dbState.attendance.filter((a) => a.date === date));
  });

  app.put('/api/cash-records', async (req, res) => {
    const actor = getActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Sesi belum login.' });
      return;
    }
    if (!canEditKas(actor.role)) {
      res.status(403).json({ error: 'Hanya Wali Kelas, Ketua Kelas, atau Bendahara yang dapat mengubah uang kas.' });
      return;
    }
    const monthKey = String(req.body?.monthKey || '').trim().slice(0, 7);
    const studentId = String(req.body?.studentId || '').trim();
    const student = dbState.students.find((s) => s.id === studentId);
    if (!student || !/^\d{4}-\d{2}$/.test(monthKey)) {
      res.status(400).json({ error: 'Data uang kas tidak valid.' });
      return;
    }

    const recordId = `${monthKey}_${student.id}`;
    const idx = dbState.cashRecords.findIndex((r) => r.id === recordId);
    const existing = idx !== -1 ? dbState.cashRecords[idx] : null;

    const entry: CashRecord = {
      id: recordId,
      monthKey,
      studentId: student.id,
      studentName: student.name,
      studentAbsen: student.absen,
      week1: typeof req.body?.week1 === 'boolean' ? req.body.week1 : existing?.week1 || false,
      week2: typeof req.body?.week2 === 'boolean' ? req.body.week2 : existing?.week2 || false,
      week3: typeof req.body?.week3 === 'boolean' ? req.body.week3 : existing?.week3 || false,
      week4: typeof req.body?.week4 === 'boolean' ? req.body.week4 : existing?.week4 || false,
      weeklyAmount: 5000,
      note:
        typeof req.body?.note === 'string'
          ? req.body.note.trim().slice(0, 200)
          : existing?.note || '',
      updatedByName: actor.name,
      updatedAt: new Date().toISOString(),
    };

    if (idx === -1) dbState.cashRecords.push(entry);
    else dbState.cashRecords[idx] = entry;

    await persistDatabase();
    res.json(entry);
  });

  app.post('/api/cash-expenses', async (req, res) => {
    const actor = getActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Sesi belum login.' });
      return;
    }
    if (!canEditKas(actor.role)) {
      res.status(403).json({ error: 'Hanya Wali Kelas, Ketua Kelas, atau Bendahara yang dapat mencatat pengeluaran kas.' });
      return;
    }
    const monthKey = String(req.body?.monthKey || '').trim().slice(0, 7);
    const title = String(req.body?.title || '').trim().slice(0, 120);
    const amount = Math.max(1, Number(req.body?.amount) || 0);
    const expenseDate = String(req.body?.expenseDate || getTodayIso()).trim().slice(0, 10);
    const note = String(req.body?.note || '').trim().slice(0, 200);

    if (!title || amount <= 0 || !/^\d{4}-\d{2}$/.test(monthKey)) {
      res.status(400).json({ error: 'Data pengeluaran tidak lengkap.' });
      return;
    }
    const entry: CashExpense = {
      id: `exp-${crypto.randomUUID().slice(0, 8)}`,
      monthKey,
      title,
      amount,
      expenseDate,
      note,
      recordedByName: actor.name,
      updatedAt: new Date().toISOString(),
    };
    dbState.cashExpenses.unshift(entry);
    await persistDatabase();
    res.json(entry);
  });

  app.delete('/api/cash-expenses/:id', async (req, res) => {
    const actor = getActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Sesi belum login.' });
      return;
    }
    if (!canEditKas(actor.role)) {
      res.status(403).json({ error: 'Hanya Wali Kelas, Ketua Kelas, atau Bendahara yang dapat menghapus pengeluaran kas.' });
      return;
    }
    dbState.cashExpenses = dbState.cashExpenses.filter((e) => e.id !== req.params.id);
    await persistDatabase();
    res.json({ ok: true });
  });

  app.post('/api/groups', async (req, res) => {
    const actor = getActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Sesi belum login.' });
      return;
    }
    const title = String(req.body?.title || '').trim().slice(0, 120);
    const mode = req.body?.mode === 'size' ? 'size' : 'count';
    const strategy = req.body?.strategy === 'zigzag' ? 'zigzag' : 'random';
    const groups = Array.isArray(req.body?.groups) ? (req.body.groups as GroupItem[]) : [];

    if (!title || groups.length === 0) {
      res.status(400).json({ error: 'Judul dan daftar kelompok wajib diisi.' });
      return;
    }
    const groupSet: GroupSet = {
      id: `grp-${crypto.randomUUID().slice(0, 8)}`,
      title,
      mode,
      strategy,
      createdByName: actor.name,
      createdByRole: actor.role,
      createdAt: new Date().toISOString(),
      groups,
    };
    dbState.groupSets.unshift(groupSet);
    await persistDatabase();
    res.json(groupSet);
  });

  app.delete('/api/groups/:id', async (req, res) => {
    const actor = getActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Sesi belum login.' });
      return;
    }
    dbState.groupSets = dbState.groupSets.filter((g) => g.id !== req.params.id);
    await persistDatabase();
    res.json({ ok: true });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KelasKu server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
