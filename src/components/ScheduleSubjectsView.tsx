import React, { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  Clock,
  Edit3,
  MapPin,
  Plus,
  Search,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  DAYS_LIST,
  DayName,
  getTodayDayName,
  ScheduleSlot,
  SCHEMA_LIMITS,
  Subject,
  UserSession,
} from '../types/classPortal';
import {
  createSchedule,
  createSubject,
  deleteSchedule,
  deleteSubject,
  updateSchedule,
  updateSubject,
} from '../services/apiClient';

interface ScheduleSubjectsViewProps {
  session: UserSession;
  subjects: Subject[];
  schedules: ScheduleSlot[];
  onRefresh: () => Promise<void>;
  lockedMode?: 'jadwal' | 'mapel';
}

const SCHOOL_DAYS: DayName[] = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];

const DAY_CARD_META: Record<
  DayName,
  {
    short: string;
    icon: React.ComponentType<{ className?: string }>;
    accentBg: string;
    accentText: string;
  }
> = {
  Senin: {
    short: 'SEN',
    icon: CalendarDays,
    accentBg: 'bg-[#25344F]',
    accentText: 'text-[#D5B893]',
  },
  Selasa: {
    short: 'SEL',
    icon: CalendarClock,
    accentBg: 'bg-[#6F4D38]',
    accentText: 'text-[#FAF8F4]',
  },
  Rabu: {
    short: 'RAB',
    icon: CalendarRange,
    accentBg: 'bg-[#632024]',
    accentText: 'text-[#D5B893]',
  },
  Kamis: {
    short: 'KAM',
    icon: CalendarCheck,
    accentBg: 'bg-[#25344F]',
    accentText: 'text-[#D5B893]',
  },
  Jumat: {
    short: 'JUM',
    icon: Calendar,
    accentBg: 'bg-[#617891]',
    accentText: 'text-white',
  },
  Sabtu: {
    short: 'SAB',
    icon: Calendar,
    accentBg: 'bg-[#6F4D38]',
    accentText: 'text-[#FAF8F4]',
  },
};

export const ScheduleSubjectsView: React.FC<ScheduleSubjectsViewProps> = ({
  session,
  subjects,
  schedules,
  onRefresh,
  lockedMode,
}) => {
  // Semua peran (Wali Kelas, Ketua Kelas, Sekretaris, Bendahara, Anggota) dapat menambah & mengubah jadwal & mapel
  const [subTab, setSubTab] = useState<'jadwal' | 'mapel'>(lockedMode || 'jadwal');
  const activeMode = lockedMode || subTab;
  const [selectedDay, setSelectedDay] = useState<DayName | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Modal Schedule
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<ScheduleSlot | null>(null);
  const [schDay, setSchDay] = useState<DayName>('Senin');
  const [schStart, setSchStart] = useState('07:00');
  const [schEnd, setSchEnd] = useState('08:30');
  const [schSubjectId, setSchSubjectId] = useState('');

  // Modal Subject
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [subjCode, setSubjCode] = useState('');
  const [subjName, setSubjName] = useState('');
  const [subjTeacher, setSubjTeacher] = useState('');
  const [subjRoom, setSubjRoom] = useState('');
  const [subjHours, setSubjHours] = useState('2');
  const [subjDesc, setSubjDesc] = useState('');

  const [saving, setSaving] = useState(false);

  const todayName = getTodayDayName();

  const hasSaturdaySlots = schedules.some((s) => s.day === 'Sabtu');
  const visibleDays: DayName[] = hasSaturdaySlots ? DAYS_LIST : SCHOOL_DAYS;

  const trimmedQuery = searchTerm.trim().toLowerCase();

  const activeDaySlots = selectedDay
    ? schedules
        .filter((s) => s.day === selectedDay)
        .filter((s) => {
          if (!trimmedQuery) return true;
          return (
            s.subjectName.toLowerCase().includes(trimmedQuery) ||
            s.teacher.toLowerCase().includes(trimmedQuery) ||
            s.room.toLowerCase().includes(trimmedQuery)
          );
        })
        .sort((a, b) => a.startTime.localeCompare(b.startTime))
    : [];

  const searchAcrossAllDays =
    !selectedDay && trimmedQuery
      ? schedules
          .filter(
            (s) =>
              s.subjectName.toLowerCase().includes(trimmedQuery) ||
              s.teacher.toLowerCase().includes(trimmedQuery) ||
              s.room.toLowerCase().includes(trimmedQuery) ||
              s.day.toLowerCase().includes(trimmedQuery)
          )
          .sort((a, b) => {
            if (a.dayOrder !== b.dayOrder) return a.dayOrder - b.dayOrder;
            return a.startTime.localeCompare(b.startTime);
          })
      : [];

  const filteredSubjects = subjects
    .filter((sub) => {
      if (!trimmedQuery) return true;
      return (
        sub.name.toLowerCase().includes(trimmedQuery) ||
        sub.code.toLowerCase().includes(trimmedQuery) ||
        sub.teacher.toLowerCase().includes(trimmedQuery)
      );
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const openAddSchedule = () => {
    setEditingSchedule(null);
    setSchDay(selectedDay || 'Senin');
    setSchStart('07:00');
    setSchEnd('08:30');
    setSchSubjectId(subjects[0]?.id || '');
    setShowScheduleModal(true);
  };

  const openEditSchedule = (slot: ScheduleSlot) => {
    setEditingSchedule(slot);
    setSchDay(slot.day);
    setSchStart(slot.startTime);
    setSchEnd(slot.endTime);
    setSchSubjectId(slot.subjectId);
    setShowScheduleModal(true);
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schSubjectId) return;

    setSaving(true);
    try {
      if (editingSchedule) {
        await updateSchedule(session, editingSchedule.id, {
          day: schDay,
          startTime: schStart,
          endTime: schEnd,
          subjectId: schSubjectId,
        });
      } else {
        await createSchedule(session, {
          day: schDay,
          startTime: schStart,
          endTime: schEnd,
          subjectId: schSubjectId,
        });
      }
      await onRefresh();
      setShowScheduleModal(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSchedule = async (id: string) => {
    await deleteSchedule(session, id);
    await onRefresh();
  };

  const openAddSubject = () => {
    setEditingSubject(null);
    setSubjCode('');
    setSubjName('');
    setSubjTeacher('');
    setSubjRoom('Ruang X-03');
    setSubjHours('2');
    setSubjDesc('');
    setShowSubjectModal(true);
  };

  const openEditSubject = (sub: Subject) => {
    setEditingSubject(sub);
    setSubjCode(sub.code);
    setSubjName(sub.name);
    setSubjTeacher(sub.teacher);
    setSubjRoom(sub.room);
    setSubjHours(String(sub.hoursPerWeek));
    setSubjDesc(sub.description);
    setShowSubjectModal(true);
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      code: subjCode.trim().toUpperCase().slice(0, SCHEMA_LIMITS.subjectCodeMax),
      name: subjName.trim().slice(0, SCHEMA_LIMITS.subjectNameMax),
      teacher: subjTeacher.trim().slice(0, SCHEMA_LIMITS.teacherMax),
      room: subjRoom.trim().slice(0, SCHEMA_LIMITS.roomMax),
      hoursPerWeek: Math.min(12, Math.max(1, parseInt(subjHours, 10) || 2)),
      description: subjDesc.trim().slice(0, SCHEMA_LIMITS.subjectDescMax),
    };
    if (!payload.code || !payload.name || !payload.teacher || !payload.room) return;

    setSaving(true);
    try {
      if (editingSubject) {
        await updateSubject(session, editingSubject.id, payload);
      } else {
        await createSubject(session, payload);
      }
      await onRefresh();
      setShowSubjectModal(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSubject = async (id: string) => {
    await deleteSubject(session, id);
    await onRefresh();
  };

  const handleSelectDay = (day: DayName) => {
    setSelectedDay(day);
    setSearchTerm('');
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#617891]/25">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#25344F]">
            {activeMode === 'jadwal'
              ? selectedDay
                ? `Jadwal Hari ${selectedDay}`
                : 'Jadwal Pelajaran'
              : 'Daftar Mata Pelajaran'}
          </h1>
          <p className="text-sm text-[#617891]">
            {activeMode === 'jadwal'
              ? selectedDay
                ? `Menampilkan jadwal khusus hari ${selectedDay}. Seluruh siswa dan pengurus dapat menambah atau mengubah jadwal.`
                : 'Pilih ikon hari (Senin – Jumat) untuk langsung membuka jadwal hari tersebut.'
              : 'Seluruh siswa dan pengurus dapat melihat, menambah, dan mengubah daftar mata pelajaran.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!lockedMode && (
            <div className="inline-flex p-1 bg-[#25344F]/10 rounded-lg">
              <button
                type="button"
                onClick={() => setSubTab('jadwal')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeMode === 'jadwal'
                    ? 'bg-[#25344F] text-[#D5B893]'
                    : 'text-[#25344F] hover:bg-white/60'
                }`}
              >
                Jadwal Mingguan
              </button>
              <button
                type="button"
                onClick={() => setSubTab('mapel')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeMode === 'mapel'
                    ? 'bg-[#25344F] text-[#D5B893]'
                    : 'text-[#25344F] hover:bg-white/60'
                }`}
              >
                Daftar Mata Pelajaran
              </button>
            </div>
          )}

          {activeMode === 'jadwal' ? (
            <button
              type="button"
              onClick={openAddSchedule}
              disabled={subjects.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#632024] text-[#FAF8F4] text-xs font-semibold rounded-lg hover:bg-[#6F4D38] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#D5B893]" />
              Tambah Jadwal
            </button>
          ) : (
            <button
              type="button"
              onClick={openAddSubject}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#632024] text-[#FAF8F4] text-xs font-semibold rounded-lg hover:bg-[#6F4D38] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#D5B893]" />
              Tambah Mapel
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {activeMode === 'jadwal' ? (
        !selectedDay ? (
          /* Step 1: Day Icon Grid (Senin - Jumat) */
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs font-semibold text-[#617891]">
                Klik ikon hari di bawah untuk melihat jadwal tanpa perlu scroll panjang
              </p>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-[#617891] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Cari mapel atau guru..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#617891]/35 rounded-lg text-[#25344F] focus:outline-none focus:ring-2 focus:ring-[#25344F]"
                />
              </div>
            </div>

            {trimmedQuery ? (
              <div className="bg-white border border-[#617891]/25 rounded-2xl overflow-hidden">
                <div className="px-5 py-3.5 bg-[#25344F] text-[#FAF8F4] flex items-center justify-between">
                  <span className="text-sm font-bold">
                    Hasil Pencarian "{searchTerm.trim()}"
                  </span>
                  <span className="text-xs font-mono text-[#D5B893]">
                    {searchAcrossAllDays.length} sesi ditemukan
                  </span>
                </div>
                {searchAcrossAllDays.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#617891]">
                    Tidak ada sesi jadwal yang cocok dengan pencarian Anda.
                  </div>
                ) : (
                  <div className="divide-y divide-[#617891]/15">
                    {searchAcrossAllDays.map((slot) => (
                      <div
                        key={slot.id}
                        className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#FAF8F4]"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleSelectDay(slot.day)}
                              className="px-2 py-0.5 rounded bg-[#25344F] text-[#D5B893] text-[11px] font-bold cursor-pointer"
                            >
                              {slot.day}
                            </button>
                            <span className="font-mono tabular-nums text-xs font-bold text-[#6F4D38]">
                              {slot.startTime} – {slot.endTime}
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-[#25344F] truncate">
                            {slot.subjectName}
                          </p>
                          <p className="text-xs text-[#617891] truncate">
                            {slot.teacher} · {slot.room}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSelectDay(slot.day)}
                          className="px-3 py-1.5 text-xs font-semibold text-[#25344F] bg-[#FAF8F4] border border-[#617891]/30 rounded-lg hover:bg-[#D5B893]/25 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Buka {slot.day}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 py-2">
                {visibleDays.map((day) => {
                  const meta = DAY_CARD_META[day];
                  const DayIcon = meta.icon;
                  const daySlots = schedules
                    .filter((s) => s.day === day)
                    .sort((a, b) => a.startTime.localeCompare(b.startTime));
                  const isToday = day === todayName;
                  const firstTime = daySlots[0]?.startTime;
                  const lastTime = daySlots[daySlots.length - 1]?.endTime;

                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => handleSelectDay(day)}
                      className={`group relative bg-white rounded-2xl p-6 border flex flex-col items-center justify-center gap-3 text-center transition-all hover:-translate-y-0.5 hover:shadow-md cursor-pointer ${
                        isToday
                          ? 'border-[#25344F] ring-2 ring-[#D5B893]'
                          : 'border-[#617891]/30 hover:border-[#25344F]'
                      }`}
                    >
                      {isToday && (
                        <span className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-[#D5B893] text-[#25344F] text-[10px] font-bold">
                          Hari Ini
                        </span>
                      )}

                      <div
                        className={`w-16 h-16 rounded-2xl ${meta.accentBg} ${meta.accentText} flex flex-col items-center justify-center group-hover:scale-105 transition-transform`}
                      >
                        <DayIcon className="w-7 h-7" />
                      </div>

                      <div className="space-y-1">
                        <p className="text-base font-bold text-[#25344F]">
                          {day}
                        </p>
                        <p className="text-xs font-mono tabular-nums font-semibold text-[#6F4D38]">
                          {daySlots.length} sesi
                        </p>
                        {firstTime && lastTime && (
                          <p className="text-[11px] font-mono tabular-nums text-[#617891]">
                            {firstTime} – {lastTime}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Step 2: Single Selected Day View (Isolated, Zero Scroll Fatigue) */
          <div className="space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDay(null);
                    setSearchTerm('');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#25344F] text-[#D5B893] text-xs font-bold rounded-lg hover:bg-[#1B273B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Pilih Hari Lain
                </button>

                <div className="flex flex-wrap items-center gap-1 p-1 bg-[#25344F]/10 rounded-lg">
                  {visibleDays.map((day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => handleSelectDay(day)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedDay === day
                          ? 'bg-[#25344F] text-[#D5B893]'
                          : 'text-[#25344F] hover:bg-white/60'
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative w-full md:w-64">
                <Search className="w-4 h-4 text-[#617891] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={`Cari di hari ${selectedDay}...`}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#617891]/35 rounded-lg text-[#25344F] focus:outline-none focus:ring-2 focus:ring-[#25344F]"
                />
              </div>
            </div>

            <div className="bg-white border border-[#25344F]/25 rounded-2xl overflow-hidden">
              <div className="px-5 py-4 bg-[#25344F] text-[#FAF8F4] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <CalendarDays className="w-5 h-5 text-[#D5B893]" />
                  <h2 className="text-base font-bold text-white">
                    Hari {selectedDay}
                  </h2>
                  {selectedDay === todayName && (
                    <span className="px-2 py-0.5 rounded bg-[#D5B893] text-[#25344F] text-[11px] font-bold">
                      Hari Ini
                    </span>
                  )}
                </div>
                <span className="text-xs font-mono tabular-nums text-[#D5B893]">
                  {activeDaySlots.length} sesi
                </span>
              </div>

              {activeDaySlots.length === 0 ? (
                <div className="p-8 text-sm text-[#617891] text-center">
                  Tidak ada jadwal pelajaran di hari {selectedDay}.
                </div>
              ) : (
                <div className="divide-y divide-[#617891]/15">
                  {activeDaySlots.map((slot, index) => (
                    <div
                      key={slot.id}
                      className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF8F4] transition-colors"
                    >
                      <div className="flex items-start sm:items-center gap-4 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-[#FAF8F4] border border-[#617891]/25 flex items-center justify-center font-mono text-xs font-bold text-[#25344F] shrink-0">
                          {index + 1}
                        </div>

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums text-xs font-bold text-[#6F4D38] bg-[#D5B893]/25 px-2.5 py-0.5 rounded-md">
                              <Clock className="w-3 h-3" />
                              {slot.startTime} – {slot.endTime}
                            </span>
                            <p className="text-sm font-bold text-[#25344F]">
                              {slot.subjectName}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#617891]">
                            <span className="inline-flex items-center gap-1">
                              <User className="w-3.5 h-3.5" />
                              {slot.teacher}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5" />
                              {slot.room}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                        <button
                          type="button"
                          onClick={() => openEditSchedule(slot)}
                          aria-label={`Edit jadwal ${slot.subjectName}`}
                          className="p-2 text-[#617891] hover:text-[#25344F] hover:bg-[#25344F]/5 rounded-lg cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSchedule(slot.id)}
                          aria-label={`Hapus jadwal ${slot.subjectName}`}
                          className="p-2 text-[#617891] hover:text-[#632024] hover:bg-[#632024]/5 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <p className="text-xs text-[#617891]">
              Menampilkan {filteredSubjects.length} mata pelajaran aktif
            </p>
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-[#617891] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari mapel, guru, atau ruang..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#617891]/35 rounded-lg text-[#25344F] focus:outline-none focus:ring-2 focus:ring-[#25344F]"
              />
            </div>
          </div>
        </div>
      )}

      {activeMode === 'mapel' && (
        <div className="bg-white border border-[#617891]/25 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#617891]/20 bg-[#25344F] text-xs font-semibold text-[#D5B893]">
                  <th className="py-3 px-4">Kode</th>
                  <th className="py-3 px-4">Mata Pelajaran</th>
                  <th className="py-3 px-4">Guru Pengampu</th>
                  <th className="py-3 px-4">Ruang</th>
                  <th className="py-3 px-4 text-right">Jam/Minggu</th>
                  <th className="py-3 px-4">Materi &amp; Keterangan</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#617891]/15 text-sm">
                {filteredSubjects.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 text-center text-[#617891] text-sm"
                    >
                      Belum ada mata pelajaran yang cocok.
                    </td>
                  </tr>
                ) : (
                  filteredSubjects.map((sub) => (
                    <tr key={sub.id} className="hover:bg-[#FAF8F4] transition-colors">
                      <td className="py-3 px-4 font-mono text-xs font-bold text-[#632024] whitespace-nowrap">
                        {sub.code}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#25344F]">
                        {sub.name}
                      </td>
                      <td className="py-3 px-4 text-[#6F4D38]">{sub.teacher}</td>
                      <td className="py-3 px-4 text-[#617891] whitespace-nowrap">
                        {sub.room}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#25344F]">
                        {sub.hoursPerWeek} JP
                      </td>
                      <td className="py-3 px-4 text-xs text-[#617891] max-w-xs">
                        {sub.description || '-'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditSubject(sub)}
                          className="p-1.5 text-[#617891] hover:text-[#25344F] rounded-md cursor-pointer"
                          aria-label={`Edit ${sub.name}`}
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSubject(sub.id)}
                          className="p-1.5 text-[#617891] hover:text-[#632024] rounded-md cursor-pointer"
                          aria-label={`Hapus ${sub.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Schedule */}
      {showScheduleModal && (
        <div className="fixed inset-0 z-50 bg-[#25344F]/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#D5B893] rounded-xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#25344F]">
                {editingSchedule ? 'Edit Jadwal Pelajaran' : 'Tambah Jadwal Pelajaran'}
              </h3>
              <button
                type="button"
                onClick={() => setShowScheduleModal(false)}
                className="p-1.5 text-[#617891] hover:text-[#25344F] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSchedule} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                  Hari
                </label>
                <select
                  value={schDay}
                  onChange={(e) => setSchDay(e.target.value as DayName)}
                  className="w-full px-3 py-2 text-sm border border-[#617891]/40 rounded-lg bg-white text-[#25344F]"
                >
                  {DAYS_LIST.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                    Jam Mulai
                  </label>
                  <input
                    type="time"
                    required
                    value={schStart}
                    onChange={(e) => setSchStart(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#617891]/40 rounded-lg text-[#25344F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                    Jam Selesai
                  </label>
                  <input
                    type="time"
                    required
                    value={schEnd}
                    onChange={(e) => setSchEnd(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#617891]/40 rounded-lg text-[#25344F]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                  Mata Pelajaran
                </label>
                <select
                  value={schSubjectId}
                  onChange={(e) => setSchSubjectId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#617891]/40 rounded-lg bg-white text-[#25344F]"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.teacher})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowScheduleModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#25344F] bg-[#FAF8F4] rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-[#FAF8F4] bg-[#25344F] rounded-lg hover:bg-[#1B273B] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Jadwal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Subject */}
      {showSubjectModal && (
        <div className="fixed inset-0 z-50 bg-[#25344F]/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#D5B893] rounded-xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#25344F]">
                {editingSubject ? 'Edit Mata Pelajaran' : 'Tambah Mata Pelajaran'}
              </h3>
              <button
                type="button"
                onClick={() => setShowSubjectModal(false)}
                className="p-1.5 text-[#617891] hover:text-[#25344F] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSubject} className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                    Kode
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={SCHEMA_LIMITS.subjectCodeMax}
                    value={subjCode}
                    onChange={(e) => setSubjCode(e.target.value)}
                    placeholder="MTK"
                    className="w-full px-3 py-2 text-sm font-mono border border-[#617891]/40 rounded-lg text-[#25344F]"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                    Nama Mata Pelajaran
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={SCHEMA_LIMITS.subjectNameMax}
                    value={subjName}
                    onChange={(e) => setSubjName(e.target.value)}
                    placeholder="Matematika Peminatan"
                    className="w-full px-3 py-2 text-sm border border-[#617891]/40 rounded-lg text-[#25344F]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                  Guru Pengampu
                </label>
                <input
                  type="text"
                  required
                  maxLength={SCHEMA_LIMITS.teacherMax}
                  value={subjTeacher}
                  onChange={(e) => setSubjTeacher(e.target.value)}
                  placeholder="Ibu Ratna Sari, S.Pd"
                  className="w-full px-3 py-2 text-sm border border-[#617891]/40 rounded-lg text-[#25344F]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                    Ruang Kelas
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={SCHEMA_LIMITS.roomMax}
                    value={subjRoom}
                    onChange={(e) => setSubjRoom(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#617891]/40 rounded-lg text-[#25344F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                    Jam per Minggu
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    required
                    value={subjHours}
                    onChange={(e) => setSubjHours(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#617891]/40 rounded-lg text-[#25344F]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                  Catatan Materi
                </label>
                <textarea
                  rows={2}
                  maxLength={SCHEMA_LIMITS.subjectDescMax}
                  value={subjDesc}
                  onChange={(e) => setSubjDesc(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#617891]/40 rounded-lg text-[#25344F]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSubjectModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#25344F] bg-[#FAF8F4] rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-[#FAF8F4] bg-[#25344F] rounded-lg hover:bg-[#1B273B] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Mapel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
