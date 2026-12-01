import React, { useState } from 'react';
import { Check, CheckCheck, Download, Edit3, Search, X } from 'lucide-react';
import {
  ATTENDANCE_LABELS,
  AttendanceRecord,
  AttendanceStatus,
  canEditAttendanceRole,
  formatIndoDate,
  formatMonthLabel,
  getCurrentMonthKey,
  getTodayIso,
  StudentRoster,
  UserSession,
} from '../types/classPortal';
import { markAllAttendance, upsertAttendance } from '../services/apiClient';

interface AttendanceViewProps {
  session: UserSession;
  students: StudentRoster[];
  attendance: AttendanceRecord[];
  onRefresh: () => Promise<void>;
}

const STATUS_LIST: AttendanceStatus[] = ['H', 'I', 'S', 'A'];

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  session,
  students,
  attendance,
  onRefresh,
}) => {
  const canEdit = canEditAttendanceRole(session.role);

  const [subTab, setSubTab] = useState<'harian' | 'rekap'>('harian');
  const [selectedDate, setSelectedDate] = useState(getTodayIso());
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey());
  const [searchTerm, setSearchTerm] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [noteStudent, setNoteStudent] = useState<StudentRoster | null>(null);
  const [noteText, setNoteText] = useState('');

  const sortedStudents = [...students].sort((a, b) => a.absen - b.absen);
  const filteredStudents = sortedStudents.filter((st) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      st.name.toLowerCase().includes(q) ||
      String(st.absen).includes(q) ||
      st.nis.toLowerCase().includes(q)
    );
  });

  const dayRecords = attendance.filter((a) => a.date === selectedDate);
  const dayMap = new Map(dayRecords.map((a) => [a.studentId, a]));

  const countByStatus = (status: AttendanceStatus) =>
    dayRecords.filter((r) => r.status === status).length;

  const handleSetStatus = async (
    student: StudentRoster,
    status: AttendanceStatus
  ) => {
    if (!canEdit) return;
    setErrorMsg(null);
    setBusyId(`${student.id}_${status}`);
    try {
      const existing = dayMap.get(student.id);
      await upsertAttendance(session, {
        date: selectedDate,
        studentId: student.id,
        status,
        note: existing?.note || '',
      });
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan absensi.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkAllPresent = async () => {
    if (!canEdit) return;
    setErrorMsg(null);
    setBusyId('mark_all');
    try {
      await markAllAttendance(session, { date: selectedDate, status: 'H' });
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menandai semua hadir.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !noteStudent) return;
    const existing = dayMap.get(noteStudent.id);
    setBusyId('note');
    try {
      await upsertAttendance(session, {
        date: selectedDate,
        studentId: noteStudent.id,
        status: existing?.status || 'H',
        note: noteText.trim(),
      });
      await onRefresh();
      setNoteStudent(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan catatan.');
    } finally {
      setBusyId(null);
    }
  };

  // Monthly recap computation
  const monthRecords = attendance.filter((a) => a.date.startsWith(selectedMonth));

  const getStudentMonthlyStats = (studentId: string) => {
    const recs = monthRecords.filter((r) => r.studentId === studentId);
    const H = recs.filter((r) => r.status === 'H').length;
    const I = recs.filter((r) => r.status === 'I').length;
    const S = recs.filter((r) => r.status === 'S').length;
    const A = recs.filter((r) => r.status === 'A').length;
    const total = H + I + S + A;
    const pct = total > 0 ? Math.round((H / total) * 100) : 0;
    return { H, I, S, A, total, pct };
  };

  const handleExportCsv = () => {
    const header = ['Absen', 'Nama', 'NIS', 'Hadir', 'Izin', 'Sakit', 'Alpa', 'Persentase Hadir'];
    const rows = sortedStudents.map((st) => {
      const s = getStudentMonthlyStats(st.id);
      return [
        String(st.absen),
        `"${st.name.replace(/"/g, '""')}"`,
        st.nis,
        String(s.H),
        String(s.I),
        String(s.S),
        String(s.A),
        `${s.pct}%`,
      ].join(',');
    });
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-absensi-${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#617891]/25">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#25344F]">
            Absensi &amp; Rekap Kehadiran
          </h1>
          <p className="text-sm text-[#617891]">
            {subTab === 'harian'
              ? `Pencatatan kehadiran harian tanggal ${formatIndoDate(selectedDate)}`
              : `Rekapitulasi kehadiran bulan ${formatMonthLabel(selectedMonth)}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex p-1 bg-[#25344F]/10 rounded-lg">
            <button
              type="button"
              onClick={() => setSubTab('harian')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'harian'
                  ? 'bg-[#25344F] text-[#D5B893]'
                  : 'text-[#25344F] hover:bg-white/60'
              }`}
            >
              Absensi Harian
            </button>
            <button
              type="button"
              onClick={() => setSubTab('rekap')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'rekap'
                  ? 'bg-[#25344F] text-[#D5B893]'
                  : 'text-[#25344F] hover:bg-white/60'
              }`}
            >
              Rekap Bulanan
            </button>
          </div>

          {subTab === 'harian' ? (
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              aria-label="Pilih tanggal absensi"
              className="px-3 py-1.5 text-xs font-mono font-semibold bg-white border border-[#617891]/35 rounded-lg text-[#25344F]"
            />
          ) : (
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => e.target.value && setSelectedMonth(e.target.value)}
              aria-label="Pilih bulan rekap absensi"
              className="px-3 py-1.5 text-xs font-mono font-semibold bg-white border border-[#617891]/35 rounded-lg text-[#25344F]"
            />
          )}

          {subTab === 'harian' && canEdit && (
            <button
              type="button"
              disabled={busyId === 'mark_all'}
              onClick={handleMarkAllPresent}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#25344F] text-[#D5B893] text-xs font-semibold rounded-lg hover:bg-[#1B273B] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
              Tandai Semua Hadir
            </button>
          )}

          {subTab === 'rekap' && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#617891]/35 text-[#25344F] text-xs font-semibold rounded-lg hover:bg-[#FAF8F4] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh Rekap CSV
            </button>
          )}
        </div>
      </div>

      {/* Role Notice */}
      {!canEdit && (
        <div className="p-4 rounded-xl bg-[#D5B893]/20 border border-[#D5B893] text-xs text-[#25344F]">
          <strong>Mode Lihat Rekap:</strong> Anda dapat melihat rekap absensi kelas. Pencentrangan absensi hanya dapat dilakukan oleh{' '}
          <strong>Wali Kelas</strong>, <strong>Ketua Kelas</strong>, atau <strong>Sekretaris</strong>.
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-lg bg-[#632024]/10 border border-[#632024]/30 text-xs font-medium text-[#632024]">
          {errorMsg}
        </div>
      )}

      {/* Daily Summary Cards */}
      {subTab === 'harian' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#617891]/25 rounded-xl p-4">
            <p className="text-xs font-medium text-[#617891]">Hadir (H)</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-800">
              {countByStatus('H')}
            </p>
          </div>
          <div className="bg-white border border-[#617891]/25 rounded-xl p-4">
            <p className="text-xs font-medium text-[#617891]">Izin (I)</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#25344F]">
              {countByStatus('I')}
            </p>
          </div>
          <div className="bg-white border border-[#617891]/25 rounded-xl p-4">
            <p className="text-xs font-medium text-[#617891]">Sakit (S)</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#6F4D38]">
              {countByStatus('S')}
            </p>
          </div>
          <div className="bg-white border border-[#617891]/25 rounded-xl p-4">
            <p className="text-xs font-medium text-[#617891]">Alpa (A)</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#632024]">
              {countByStatus('A')}
            </p>
          </div>
        </div>
      )}

      {/* Search Bar */}
      <div className="flex justify-end">
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#617891] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari nama atau nomor absen..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#617891]/35 rounded-lg text-[#25344F] focus:outline-none focus:ring-2 focus:ring-[#25344F]"
          />
        </div>
      </div>

      {/* Table */}
      {subTab === 'harian' ? (
        <div className="bg-white border border-[#617891]/25 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#617891]/20 bg-[#25344F] text-xs font-semibold text-[#D5B893]">
                  <th className="py-3 px-4 w-16">Absen</th>
                  <th className="py-3 px-4 min-w-[180px]">Nama Siswa</th>
                  <th className="py-3 px-4 text-center">Ceklis Kehadiran (H / I / S / A)</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 min-w-[180px]">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#617891]/15 text-sm">
                {filteredStudents.map((st) => {
                  const rec = dayMap.get(st.id);
                  const currentStatus = rec?.status;

                  return (
                    <tr key={st.id} className="hover:bg-[#FAF8F4] transition-colors">
                      <td className="py-3 px-4 font-mono tabular-nums text-xs font-bold text-[#25344F]">
                        {String(st.absen).padStart(2, '0')}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#25344F]">{st.name}</p>
                        <p className="text-xs font-mono tabular-nums text-[#617891]">
                          NIS {st.nis}
                        </p>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="flex items-center justify-center gap-1.5">
                          {STATUS_LIST.map((code) => {
                            const active = currentStatus === code;
                            let activeClass = 'bg-emerald-700 text-white border-emerald-700';
                            if (code === 'I') activeClass = 'bg-[#25344F] text-[#D5B893] border-[#25344F]';
                            if (code === 'S') activeClass = 'bg-[#6F4D38] text-white border-[#6F4D38]';
                            if (code === 'A') activeClass = 'bg-[#632024] text-white border-[#632024]';

                            return (
                              <button
                                key={code}
                                type="button"
                                disabled={!canEdit || busyId === `${st.id}_${code}`}
                                onClick={() => handleSetStatus(st, code)}
                                title={ATTENDANCE_LABELS[code]}
                                className={`w-9 h-9 text-xs font-bold rounded-lg border transition-colors inline-flex items-center justify-center ${
                                  active
                                    ? activeClass
                                    : 'bg-white text-[#617891] border-[#617891]/35'
                                } ${
                                  canEdit
                                    ? 'cursor-pointer hover:border-[#25344F]'
                                    : 'cursor-default opacity-85'
                                }`}
                              >
                                {active && code === 'H' ? (
                                  <Check className="w-4 h-4 stroke-[2.5]" />
                                ) : (
                                  code
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold whitespace-nowrap">
                        {currentStatus ? (
                          <span
                            className={
                              currentStatus === 'H'
                                ? 'text-emerald-800'
                                : currentStatus === 'I'
                                  ? 'text-[#25344F]'
                                  : currentStatus === 'S'
                                    ? 'text-[#6F4D38]'
                                    : 'text-[#632024]'
                            }
                          >
                            {ATTENDANCE_LABELS[currentStatus]}
                          </span>
                        ) : (
                          <span className="text-[#617891]">Belum dicentang</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#617891]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate max-w-[180px]">
                            {rec?.note || '-'}
                          </span>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => {
                                setNoteStudent(st);
                                setNoteText(rec?.note || '');
                              }}
                              aria-label={`Edit catatan absen ${st.name}`}
                              className="p-1 text-[#617891] hover:text-[#25344F] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#617891]/25 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#617891]/20 bg-[#25344F] text-xs font-semibold text-[#D5B893]">
                  <th className="py-3 px-4 w-16">Absen</th>
                  <th className="py-3 px-4">Nama Siswa</th>
                  <th className="py-3 px-4 text-right">Hadir</th>
                  <th className="py-3 px-4 text-right">Izin</th>
                  <th className="py-3 px-4 text-right">Sakit</th>
                  <th className="py-3 px-4 text-right">Alpa</th>
                  <th className="py-3 px-4 text-right">Kehadiran</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#617891]/15 text-sm">
                {filteredStudents.map((st) => {
                  const s = getStudentMonthlyStats(st.id);
                  return (
                    <tr key={st.id} className="hover:bg-[#FAF8F4]">
                      <td className="py-3 px-4 font-mono tabular-nums text-xs font-bold text-[#25344F]">
                        {String(st.absen).padStart(2, '0')}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#25344F]">
                        {st.name}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-800">
                        {s.H}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#25344F]">
                        {s.I}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#6F4D38]">
                        {s.S}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#632024]">
                        {s.A}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#25344F]">
                        {s.total > 0 ? `${s.pct}%` : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Note Modal */}
      {noteStudent && (
        <div className="fixed inset-0 z-50 bg-[#25344F]/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#D5B893] rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#25344F]">
                Keterangan Absen · {noteStudent.name}
              </h3>
              <button
                type="button"
                onClick={() => setNoteStudent(null)}
                className="p-1 text-[#617891] hover:text-[#25344F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveNote} className="space-y-4">
              <input
                type="text"
                maxLength={150}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Contoh: Surat izin orang tua / Sakit demam"
                className="w-full px-3 py-2 text-sm border border-[#617891]/40 rounded-lg"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNoteStudent(null)}
                  className="px-4 py-2 text-xs font-semibold text-[#25344F] bg-[#FAF8F4] rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={busyId === 'note'}
                  className="px-4 py-2 text-xs font-semibold text-[#FAF8F4] bg-[#25344F] rounded-lg hover:bg-[#1B273B] cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
