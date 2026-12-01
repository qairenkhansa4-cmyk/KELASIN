import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit3,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  canEditKasRole,
  CashExpense,
  CashRecord,
  formatIndoDate,
  formatMonthLabel,
  formatRupiah,
  getCurrentMonthKey,
  getTodayIso,
  SCHEMA_LIMITS,
  StudentRoster,
  UserSession,
  WEEKLY_FEE,
} from '../types/classPortal';
import {
  createCashExpense,
  createStudent,
  deleteCashExpense,
  upsertCashRecord,
} from '../services/apiClient';

interface UangKasViewProps {
  session: UserSession;
  students: StudentRoster[];
  cashRecords: CashRecord[];
  cashExpenses: CashExpense[];
  onRefresh: () => Promise<void>;
}

type WeekKey = 'week1' | 'week2' | 'week3' | 'week4';

export const UangKasView: React.FC<UangKasViewProps> = ({
  session,
  students,
  cashRecords,
  cashExpenses,
  onRefresh,
}) => {
  const canEditKas = canEditKasRole(session.role);

  const [monthKey, setMonthKey] = useState(getCurrentMonthKey());
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'semua' | 'lunas' | 'belum'>(
    'semua'
  );
  const [busyCell, setBusyCell] = useState<string | null>(null);
  const [copiedWa, setCopiedWa] = useState(false);

  // Note modal
  const [noteStudent, setNoteStudent] = useState<StudentRoster | null>(null);
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  // Student modal
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [newAbsen, setNewAbsen] = useState('');
  const [newName, setNewName] = useState('');
  const [newNis, setNewNis] = useState('');
  const [savingStudent, setSavingStudent] = useState(false);

  // Expense modal
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState(getTodayIso());
  const [expNote, setExpNote] = useState('');
  const [savingExpense, setSavingExpense] = useState(false);

  const sortedStudents = [...students].sort((a, b) => a.absen - b.absen);
  const monthRecords = cashRecords.filter((r) => r.monthKey === monthKey);
  const recordByStudentId = new Map(monthRecords.map((r) => [r.studentId, r]));

  const monthExpenses = cashExpenses
    .filter((e) => e.monthKey === monthKey)
    .sort((a, b) => b.expenseDate.localeCompare(a.expenseDate));

  const totalCollected = sortedStudents.reduce((sum, st) => {
    const rec = recordByStudentId.get(st.id);
    if (!rec) return sum;
    const weeks = [rec.week1, rec.week2, rec.week3, rec.week4].filter(Boolean).length;
    return sum + weeks * WEEKLY_FEE;
  }, 0);

  const monthlyTarget = sortedStudents.length * 4 * WEEKLY_FEE;
  const totalExpenses = monthExpenses.reduce((sum, ex) => sum + ex.amount, 0);
  const netBalance = totalCollected - totalExpenses;

  const lunasCount = sortedStudents.filter((st) => {
    const rec = recordByStudentId.get(st.id);
    return rec && rec.week1 && rec.week2 && rec.week3 && rec.week4;
  }).length;

  const filteredStudents = sortedStudents.filter((st) => {
    const q = searchTerm.trim().toLowerCase();
    const matchesQuery =
      !q ||
      st.name.toLowerCase().includes(q) ||
      String(st.absen).includes(q) ||
      st.nis.toLowerCase().includes(q);
    if (!matchesQuery) return false;

    const rec = recordByStudentId.get(st.id);
    const paidWeeks = rec
      ? [rec.week1, rec.week2, rec.week3, rec.week4].filter(Boolean).length
      : 0;

    if (statusFilter === 'lunas') return paidWeeks === 4;
    if (statusFilter === 'belum') return paidWeeks < 4;
    return true;
  });

  const shiftMonth = (delta: number) => {
    const [y, m] = monthKey.split('-').map(Number);
    const dt = new Date(y, m - 1 + delta, 1);
    const nextY = dt.getFullYear();
    const nextM = String(dt.getMonth() + 1).padStart(2, '0');
    setMonthKey(`${nextY}-${nextM}`);
  };

  const handleToggleWeek = async (student: StudentRoster, weekKey: WeekKey) => {
    if (!canEditKas) return;
    const existing = recordByStudentId.get(student.id);
    setBusyCell(`${student.id}_${weekKey}`);
    try {
      await upsertCashRecord(session, {
        monthKey,
        studentId: student.id,
        [weekKey]: !(existing?.[weekKey] || false),
      });
      await onRefresh();
    } finally {
      setBusyCell(null);
    }
  };

  const handleMarkAllWeeks = async (student: StudentRoster, paid: boolean) => {
    if (!canEditKas) return;
    const existing = recordByStudentId.get(student.id);
    setBusyCell(`${student.id}_all`);
    try {
      await upsertCashRecord(session, {
        monthKey,
        studentId: student.id,
        week1: paid,
        week2: paid,
        week3: paid,
        week4: paid,
        note: paid && !existing?.note ? 'Lunas 1 bulan' : existing?.note || '',
      });
      await onRefresh();
    } finally {
      setBusyCell(null);
    }
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditKas || !noteStudent) return;
    setSavingNote(true);
    try {
      await upsertCashRecord(session, {
        monthKey,
        studentId: noteStudent.id,
        note: noteText.trim().slice(0, SCHEMA_LIMITS.cashNoteMax),
      });
      await onRefresh();
      setNoteStudent(null);
    } finally {
      setSavingNote(false);
    }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditKas) return;
    const absenInt = Math.min(60, Math.max(1, parseInt(newAbsen, 10) || 1));
    const cleanName = newName.trim().slice(0, SCHEMA_LIMITS.displayNameMax);
    const cleanNis = newNis.trim().slice(0, SCHEMA_LIMITS.nisMax);
    if (!cleanName || !cleanNis) return;

    setSavingStudent(true);
    try {
      await createStudent(session, {
        absen: absenInt,
        name: cleanName,
        nis: cleanNis,
      });
      await onRefresh();
      setShowStudentModal(false);
      setNewAbsen('');
      setNewName('');
      setNewNis('');
    } finally {
      setSavingStudent(false);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditKas) return;
    const cleanTitle = expTitle.trim().slice(0, SCHEMA_LIMITS.expenseTitleMax);
    const cleanNote = expNote.trim().slice(0, SCHEMA_LIMITS.cashNoteMax);
    const amountInt = Math.max(1, parseInt(expAmount, 10) || 0);
    if (!cleanTitle || amountInt <= 0) return;

    setSavingExpense(true);
    try {
      await createCashExpense(session, {
        monthKey,
        title: cleanTitle,
        amount: amountInt,
        expenseDate: expDate,
        note: cleanNote,
      });
      await onRefresh();
      setShowExpenseModal(false);
      setExpTitle('');
      setExpAmount('');
      setExpNote('');
    } finally {
      setSavingExpense(false);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (!canEditKas) return;
    await deleteCashExpense(session, id);
    await onRefresh();
  };

  const handleExportCsv = () => {
    const header = [
      'Absen',
      'Nama Siswa',
      'NIS',
      'Minggu 1 (Rp5.000)',
      'Minggu 2 (Rp5.000)',
      'Minggu 3 (Rp5.000)',
      'Minggu 4 (Rp5.000)',
      'Total Terbayar (Rp)',
      'Status',
      'Keterangan',
    ];
    const rows = sortedStudents.map((st) => {
      const rec = recordByStudentId.get(st.id);
      const w1 = rec?.week1 ? 'Sudah' : 'Belum';
      const w2 = rec?.week2 ? 'Sudah' : 'Belum';
      const w3 = rec?.week3 ? 'Sudah' : 'Belum';
      const w4 = rec?.week4 ? 'Sudah' : 'Belum';
      const paidWeeks = rec
        ? [rec.week1, rec.week2, rec.week3, rec.week4].filter(Boolean).length
        : 0;
      const total = paidWeeks * WEEKLY_FEE;
      const status =
        paidWeeks === 4
          ? 'Lunas'
          : paidWeeks > 0
            ? `Sebagian (${paidWeeks}/4)`
            : 'Belum Bayar';
      return [
        String(st.absen),
        `"${st.name.replace(/"/g, '""')}"`,
        st.nis,
        w1,
        w2,
        w3,
        w4,
        String(total),
        status,
        `"${(rec?.note || '').replace(/"/g, '""')}"`,
      ].join(',');
    });

    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `uang-kas-${monthKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyWaSummary = async () => {
    const lines = [
      `*REKAP UANG KAS KELAS — ${formatMonthLabel(monthKey).toUpperCase()}*`,
      `Iuran: Rp 5.000/minggu (4 minggu = Rp 20.000)`,
      `Terkumpul: ${formatRupiah(totalCollected)} | Pengeluaran: ${formatRupiah(totalExpenses)} | Saldo: ${formatRupiah(netBalance)}`,
      '',
      ...sortedStudents.map((st) => {
        const rec = recordByStudentId.get(st.id);
        const w = [
          rec?.week1 ? 'M1' : '-',
          rec?.week2 ? 'M2' : '-',
          rec?.week3 ? 'M3' : '-',
          rec?.week4 ? 'M4' : '-',
        ].join(' | ');
        const paidCount = rec
          ? [rec.week1, rec.week2, rec.week3, rec.week4].filter(Boolean).length
          : 0;
        const statusText = paidCount === 4 ? 'LUNAS' : `${paidCount}/4`;
        return `${String(st.absen).padStart(2, '0')}. ${st.name} [${w}] — ${statusText}`;
      }),
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedWa(true);
      setTimeout(() => setCopiedWa(false), 2000);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#617891]/25">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#25344F]">
            Uang Kas Kelas · {formatMonthLabel(monthKey)}
          </h1>
          <p className="text-sm text-[#617891]">
            Ketentuan kas: <span className="font-semibold text-[#25344F]">Rp 5.000 / minggu</span> · 4 minggu per bulan (<span className="font-mono tabular-nums">Rp 20.000 / siswa</span>)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center bg-white border border-[#617891]/35 rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="px-3 py-2 text-xs font-semibold text-[#25344F] hover:bg-[#FAF8F4] border-r border-[#617891]/20 cursor-pointer"
            >
              ‹
            </button>
            <input
              type="month"
              value={monthKey}
              onChange={(e) => e.target.value && setMonthKey(e.target.value)}
              aria-label="Pilih bulan uang kas"
              className="px-3 py-1.5 text-xs font-mono font-semibold text-[#25344F] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="px-3 py-2 text-xs font-semibold text-[#25344F] hover:bg-[#FAF8F4] border-l border-[#617891]/20 cursor-pointer"
            >
              ›
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopyWaSummary}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#617891]/35 text-[#25344F] text-xs font-semibold rounded-lg hover:bg-[#FAF8F4] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedWa ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" />
                Rekap Tersalin
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Salin Rekap WA
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#617891]/35 text-[#25344F] text-xs font-semibold rounded-lg hover:bg-[#FAF8F4] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Unduh CSV
          </button>

          {canEditKas && (
            <button
              type="button"
              onClick={() => {
                setNewAbsen(String(sortedStudents.length + 1));
                setShowStudentModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#632024] text-[#FAF8F4] text-xs font-semibold rounded-lg hover:bg-[#6F4D38] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5 text-[#D5B893]" />
              Tambah Siswa
            </button>
          )}
        </div>
      </div>

      {/* Role Access Info Banner */}
      {!canEditKas && (
        <div className="p-4 rounded-xl bg-[#D5B893]/20 border border-[#D5B893] text-xs text-[#25344F]">
          <strong>Mode Transparansi:</strong> Anda dapat melihat rekap kas dan siapa saja yang sudah membayar. Pencentrangan &amp; perubahan rekap kas hanya dapat dilakukan oleh{' '}
          <strong>Wali Kelas</strong>, <strong>Ketua Kelas</strong>, atau <strong>Bendahara</strong>.
        </div>
      )}

      {/* 4-Column Financial Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#617891]/25 rounded-xl p-5">
          <p className="text-xs font-medium text-[#617891]">
            Pemasukan Terkumpul
          </p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-emerald-800">
            {formatRupiah(totalCollected)}
          </p>
          <p className="mt-1 text-xs text-[#617891] font-mono tabular-nums">
            Target bulan ini {formatRupiah(monthlyTarget)}
          </p>
        </div>

        <div className="bg-white border border-[#617891]/25 rounded-xl p-5">
          <p className="text-xs font-medium text-[#617891]">
            Pengeluaran Bulan Ini
          </p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#632024]">
            {formatRupiah(totalExpenses)}
          </p>
          <p className="mt-1 text-xs text-[#617891]">
            {monthExpenses.length} transaksi pengeluaran
          </p>
        </div>

        <div className="bg-white border border-[#617891]/25 rounded-xl p-5">
          <p className="text-xs font-medium text-[#617891]">
            Saldo Bersih Bulan Ini
          </p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#25344F]">
            {formatRupiah(netBalance)}
          </p>
          <p className="mt-1 text-xs text-[#617891]">
            Pemasukan dikurangi pengeluaran
          </p>
        </div>

        <div className="bg-white border border-[#617891]/25 rounded-xl p-5">
          <p className="text-xs font-medium text-[#617891]">
            Siswa Lunas (4/4 Minggu)
          </p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#6F4D38]">
            {lunasCount} / {sortedStudents.length}
          </p>
          <p className="mt-1 text-xs text-[#617891]">
            {sortedStudents.length - lunasCount} siswa belum lunas penuh
          </p>
        </div>
      </div>

      {/* Checklist Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="inline-flex p-1 bg-[#25344F]/10 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setStatusFilter('semua')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              statusFilter === 'semua'
                ? 'bg-[#25344F] text-[#D5B893]'
                : 'text-[#25344F] hover:bg-white/60'
            }`}
          >
            Semua ({sortedStudents.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('lunas')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              statusFilter === 'lunas'
                ? 'bg-[#25344F] text-[#D5B893]'
                : 'text-[#25344F] hover:bg-white/60'
            }`}
          >
            Lunas ({lunasCount})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('belum')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              statusFilter === 'belum'
                ? 'bg-[#25344F] text-[#D5B893]'
                : 'text-[#25344F] hover:bg-white/60'
            }`}
          >
            Belum Lunas ({sortedStudents.length - lunasCount})
          </button>
        </div>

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

      {/* Main 4-Week Checklist Table */}
      <div className="bg-white border border-[#617891]/25 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#617891]/20 bg-[#25344F] text-xs font-semibold text-[#D5B893]">
                <th className="py-3 px-4 w-16">Absen</th>
                <th className="py-3 px-4 min-w-[180px]">Nama Siswa</th>
                <th className="py-3 px-3 text-center whitespace-nowrap">
                  Minggu 1<span className="block text-[11px] font-mono font-normal text-[#FAF8F4]/75">Rp 5.000</span>
                </th>
                <th className="py-3 px-3 text-center whitespace-nowrap">
                  Minggu 2<span className="block text-[11px] font-mono font-normal text-[#FAF8F4]/75">Rp 5.000</span>
                </th>
                <th className="py-3 px-3 text-center whitespace-nowrap">
                  Minggu 3<span className="block text-[11px] font-mono font-normal text-[#FAF8F4]/75">Rp 5.000</span>
                </th>
                <th className="py-3 px-3 text-center whitespace-nowrap">
                  Minggu 4<span className="block text-[11px] font-mono font-normal text-[#FAF8F4]/75">Rp 5.000</span>
                </th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Total Bayar</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
                <th className="py-3 px-4 min-w-[180px]">Keterangan Bendahara</th>
                {canEditKas && (
                  <th className="py-3 px-4 text-right whitespace-nowrap">Aksi Cepat</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#617891]/15 text-sm">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td
                    colSpan={canEditKas ? 10 : 9}
                    className="py-10 text-center text-sm text-[#617891]"
                  >
                    Belum ada data siswa yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((st) => {
                  const rec = recordByStudentId.get(st.id);
                  const weeks: WeekKey[] = ['week1', 'week2', 'week3', 'week4'];
                  const paidCount = rec ? weeks.filter((w) => rec[w]).length : 0;
                  const paidTotal = paidCount * WEEKLY_FEE;
                  const isMe = st.nis === session.nis;

                  return (
                    <tr
                      key={st.id}
                      className={`hover:bg-[#FAF8F4] transition-colors ${
                        isMe ? 'bg-[#D5B893]/15' : ''
                      }`}
                    >
                      <td className="py-3 px-4 font-mono tabular-nums text-xs font-bold text-[#25344F]">
                        {String(st.absen).padStart(2, '0')}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#25344F]">
                          {st.name}
                          {isMe && (
                            <span className="ml-2 text-xs font-bold text-[#632024]">
                              (Anda)
                            </span>
                          )}
                        </p>
                        <p className="text-xs font-mono tabular-nums text-[#617891]">
                          NIS {st.nis}
                        </p>
                      </td>

                      {weeks.map((wk, idx) => {
                        const checked = Boolean(rec?.[wk]);
                        const isBusy = busyCell === `${st.id}_${wk}`;
                        return (
                          <td key={wk} className="py-2 px-3 text-center">
                            <button
                              type="button"
                              disabled={!canEditKas || isBusy}
                              onClick={() => handleToggleWeek(st, wk)}
                              aria-label={`${st.name} Minggu ${idx + 1}: ${
                                checked ? 'Sudah bayar' : 'Belum bayar'
                              }`}
                              className={`w-10 h-10 inline-flex items-center justify-center rounded-lg border transition-colors ${
                                checked
                                  ? 'bg-[#25344F] border-[#25344F] text-[#D5B893]'
                                  : 'bg-white border-[#617891]/35 text-[#617891]/40'
                              } ${
                                canEditKas
                                  ? 'cursor-pointer hover:border-[#632024]'
                                  : 'cursor-default opacity-90'
                              }`}
                            >
                              <Check className="w-4 h-4 stroke-[2.5]" />
                            </button>
                          </td>
                        );
                      })}

                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#25344F] whitespace-nowrap">
                        {formatRupiah(paidTotal)}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        {paidCount === 4 ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            Lunas
                          </span>
                        ) : paidCount > 0 ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6F4D38]">
                            <Clock className="w-4 h-4 shrink-0" />
                            Kurang {4 - paidCount} Minggu
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#632024]">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            Belum Bayar
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-xs text-[#617891]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate max-w-[160px]">
                            {rec?.note || '-'}
                          </span>
                          {canEditKas && (
                            <button
                              type="button"
                              onClick={() => {
                                setNoteStudent(st);
                                setNoteText(rec?.note || '');
                              }}
                              aria-label={`Edit keterangan ${st.name}`}
                              className="p-1 text-[#617891] hover:text-[#25344F] rounded cursor-pointer shrink-0"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>

                      {canEditKas && (
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {paidCount < 4 ? (
                            <button
                              type="button"
                              disabled={busyCell === `${st.id}_all`}
                              onClick={() => handleMarkAllWeeks(st, true)}
                              className="px-2.5 py-1.5 text-xs font-semibold text-[#25344F] hover:bg-[#D5B893]/25 rounded-md transition-colors cursor-pointer"
                            >
                              Ceklis Semua
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busyCell === `${st.id}_all`}
                              onClick={() => handleMarkAllWeeks(st, false)}
                              className="px-2.5 py-1.5 text-xs font-medium text-[#617891] hover:bg-[#FAF8F4] rounded-md transition-colors cursor-pointer"
                            >
                              Reset
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pengeluaran Kas Section */}
      <section className="bg-white border border-[#617891]/25 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#617891]/20 bg-[#FAF8F4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#25344F]">
              Catatan Pengeluaran Kas · {formatMonthLabel(monthKey)}
            </h2>
            <p className="text-xs text-[#617891]">
              Laporan penggunaan dana kas kelas untuk transparansi siswa.
            </p>
          </div>
          {canEditKas && (
            <button
              type="button"
              onClick={() => setShowExpenseModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#25344F] text-[#D5B893] text-xs font-semibold rounded-lg hover:bg-[#1B273B] whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Catat Pengeluaran
            </button>
          )}
        </div>

        {monthExpenses.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#617891]">
            Belum ada pengeluaran kas yang dicatat untuk bulan {formatMonthLabel(monthKey)}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#617891]/20 bg-white text-xs font-semibold text-[#617891]">
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Keperluan</th>
                  <th className="py-3 px-4">Keterangan</th>
                  <th className="py-3 px-4">Dicatat Oleh</th>
                  <th className="py-3 px-4 text-right">Nominal</th>
                  {canEditKas && <th className="py-3 px-4 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#617891]/15 text-sm">
                {monthExpenses.map((ex) => (
                  <tr key={ex.id} className="hover:bg-[#FAF8F4]">
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#617891] whitespace-nowrap">
                      {formatIndoDate(ex.expenseDate)}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#25344F]">
                      {ex.title}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#617891]">
                      {ex.note || '-'}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#6F4D38]">
                      {ex.recordedByName}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#632024] whitespace-nowrap">
                      -{formatRupiah(ex.amount)}
                    </td>
                    {canEditKas && (
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteExpense(ex.id)}
                          aria-label={`Hapus pengeluaran ${ex.title}`}
                          className="p-1.5 text-[#617891] hover:text-[#632024] rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modal: Note */}
      {noteStudent && (
        <div className="fixed inset-0 z-50 bg-[#25344F]/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#D5B893] rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#25344F]">
                Keterangan Kas · {noteStudent.name}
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
              <div>
                <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                  Catatan Pembayaran ({formatMonthLabel(monthKey)})
                </label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.cashNoteMax}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Contoh: Lunas cash / Transfer QRIS / Titip lewat Andi"
                  className="w-full px-3 py-2 text-sm border border-[#617891]/40 rounded-lg"
                />
              </div>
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
                  disabled={savingNote}
                  className="px-4 py-2 text-xs font-semibold text-[#FAF8F4] bg-[#25344F] rounded-lg hover:bg-[#1B273B] cursor-pointer"
                >
                  {savingNote ? 'Menyimpan...' : 'Simpan Catatan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Student */}
      {showStudentModal && (
        <div className="fixed inset-0 z-50 bg-[#25344F]/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#D5B893] rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#25344F]">
                Tambah Siswa ke Daftar Kas
              </h3>
              <button
                type="button"
                onClick={() => setShowStudentModal(false)}
                className="p-1 text-[#617891] hover:text-[#25344F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddStudent} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                    No. Absen
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    required
                    value={newAbsen}
                    onChange={(e) => setNewAbsen(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#617891]/40 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                    NIS / NISN
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={SCHEMA_LIMITS.nisMax}
                    value={newNis}
                    onChange={(e) => setNewNis(e.target.value)}
                    placeholder="20251113"
                    className="w-full px-3 py-2 text-sm font-mono border border-[#617891]/40 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                  Nama Lengkap Siswa
                </label>
                <input
                  type="text"
                  required
                  maxLength={SCHEMA_LIMITS.displayNameMax}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Contoh: Nadia Safitri"
                  className="w-full px-3 py-2 text-sm border border-[#617891]/40 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowStudentModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#25344F] bg-[#FAF8F4] rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingStudent}
                  className="px-4 py-2 text-xs font-semibold text-[#FAF8F4] bg-[#25344F] rounded-lg hover:bg-[#1B273B] cursor-pointer"
                >
                  {savingStudent ? 'Menyimpan...' : 'Tambah Siswa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Expense */}
      {showExpenseModal && (
        <div className="fixed inset-0 z-50 bg-[#25344F]/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#D5B893] rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#25344F]">
                Catat Pengeluaran Kas
              </h3>
              <button
                type="button"
                onClick={() => setShowExpenseModal(false)}
                className="p-1 text-[#617891] hover:text-[#25344F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddExpense} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                  Keperluan
                </label>
                <input
                  type="text"
                  required
                  maxLength={SCHEMA_LIMITS.expenseTitleMax}
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  placeholder="Contoh: Beli Sapu & Pel Kelas"
                  className="w-full px-3 py-2 text-sm border border-[#617891]/40 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                    Nominal (Rp)
                  </label>
                  <input
                    type="number"
                    min={100}
                    required
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    placeholder="25000"
                    className="w-full px-3 py-2 text-sm font-mono border border-[#617891]/40 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    required
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#617891]/40 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                  Keterangan Tambahan
                </label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.cashNoteMax}
                  value={expNote}
                  onChange={(e) => setExpNote(e.target.value)}
                  placeholder="Nota dipegang bendahara"
                  className="w-full px-3 py-2 text-sm border border-[#617891]/40 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowExpenseModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#25344F] bg-[#FAF8F4] rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingExpense}
                  className="px-4 py-2 text-xs font-semibold text-[#FAF8F4] bg-[#25344F] rounded-lg hover:bg-[#1B273B] cursor-pointer"
                >
                  {savingExpense ? 'Menyimpan...' : 'Simpan Pengeluaran'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
