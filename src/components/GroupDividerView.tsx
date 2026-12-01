import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  Save,
  Shuffle,
  Trash2,
  Users,
} from 'lucide-react';
import {
  formatIndoDate,
  GroupItem,
  GroupSet,
  ROLE_LABELS,
  StudentRoster,
  UserSession,
} from '../types/classPortal';
import { deleteGroupSet, saveGroupSet } from '../services/apiClient';

interface GroupDividerViewProps {
  session: UserSession;
  students: StudentRoster[];
  groupSets: GroupSet[];
  onRefresh: () => Promise<void>;
}

function fisherYatesShuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const GroupDividerView: React.FC<GroupDividerViewProps> = ({
  session,
  students,
  groupSets,
  onRefresh,
}) => {
  const sortedStudents = useMemo(
    () => [...students].sort((a, b) => a.absen - b.absen),
    [students]
  );

  const studentById = useMemo(
    () => new Map(sortedStudents.map((s) => [s.id, s])),
    [sortedStudents]
  );

  const [title, setTitle] = useState('Kelompok Tugas Kelas');
  const [mode, setMode] = useState<'count' | 'size'>('count');
  const [valueInput, setValueInput] = useState('4');
  const [strategy, setStrategy] = useState<'random' | 'zigzag'>('random');
  const [excludedIds, setExcludedIds] = useState<string[]>([]);

  const [previewGroups, setPreviewGroups] = useState<GroupItem[]>(() => {
    // Generate initial preview automatically on open
    const pool = [...students].sort((a, b) => a.absen - b.absen);
    if (pool.length === 0) return [];
    const numGroups = Math.min(4, pool.length);
    const buckets: GroupItem[] = Array.from({ length: numGroups }, (_, idx) => ({
      groupNumber: idx + 1,
      leaderId: '',
      memberIds: [],
    }));
    pool.forEach((st, idx) => {
      const b = idx % numGroups;
      buckets[b].memberIds.push(st.id);
    });
    buckets.forEach((b) => {
      b.leaderId = b.memberIds[0] || '';
    });
    return buckets;
  });

  const [saving, setSaving] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const includedStudents = sortedStudents.filter(
    (s) => !excludedIds.includes(s.id)
  );

  const toggleIncludeStudent = (id: string) => {
    setExcludedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleGenerate = () => {
    setStatusMsg(null);
    const pool =
      strategy === 'random'
        ? fisherYatesShuffle(includedStudents)
        : [...includedStudents];

    if (pool.length === 0) {
      setPreviewGroups([]);
      return;
    }

    const numericVal = Math.max(1, parseInt(valueInput, 10) || 2);
    const numGroups =
      mode === 'count'
        ? Math.min(pool.length, Math.max(1, numericVal))
        : Math.max(1, Math.ceil(pool.length / Math.max(1, numericVal)));

    const buckets: GroupItem[] = Array.from({ length: numGroups }, (_, idx) => ({
      groupNumber: idx + 1,
      leaderId: '',
      memberIds: [],
    }));

    if (strategy === 'zigzag') {
      // Snake draft distribution for balanced absen spread
      pool.forEach((st, idx) => {
        const round = Math.floor(idx / numGroups);
        const pos = idx % numGroups;
        const targetIdx = round % 2 === 0 ? pos : numGroups - 1 - pos;
        buckets[targetIdx].memberIds.push(st.id);
      });
    } else {
      pool.forEach((st, idx) => {
        buckets[idx % numGroups].memberIds.push(st.id);
      });
    }

    buckets.forEach((b) => {
      b.leaderId = b.memberIds[0] || '';
    });

    setPreviewGroups(buckets);
  };

  const handleSetLeader = (groupNumber: number, studentId: string) => {
    setPreviewGroups((prev) =>
      prev.map((g) =>
        g.groupNumber === groupNumber ? { ...g, leaderId: studentId } : g
      )
    );
  };

  const handleSaveToClass = async () => {
    if (previewGroups.length === 0) return;
    setSaving(true);
    setStatusMsg(null);
    try {
      await saveGroupSet(session, {
        title: title.trim() || 'Pembagian Kelompok Kelas',
        mode,
        strategy,
        groups: previewGroups,
      });
      await onRefresh();
      setStatusMsg('Hasil pembagian kelompok berhasil disimpan ke daftar kelas.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyGroupText = async (
    groupTitle: string,
    groups: GroupItem[],
    copyKey: string
  ) => {
    const lines = [
      `*${groupTitle.toUpperCase()}*`,
      '',
      ...groups.map((g) => {
        const membersText = g.memberIds
          .map((id, i) => {
            const st = studentById.get(id);
            if (!st) return '';
            const leaderTag = id === g.leaderId ? ' (Ketua)' : '';
            return `  ${i + 1}. ${st.name}${leaderTag}`;
          })
          .filter(Boolean)
          .join('\n');
        return `Kelompok ${g.groupNumber}:\n${membersText}`;
      }),
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedId(copyKey);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore
    }
  };

  const handleDeleteSaved = async (id: string) => {
    await deleteGroupSet(session, id);
    await onRefresh();
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#617891]/25">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#25344F]">
            Pembagian Kelompok Otomatis
          </h1>
          <p className="text-sm text-[#617891]">
            Acak dan bentuk kelompok belajar secara otomatis, adil, dan langsung dibagikan ke kelas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleGenerate}
            disabled={includedStudents.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#25344F] text-[#D5B893] text-xs font-bold rounded-lg hover:bg-[#1B273B] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Shuffle className="w-4 h-4" />
            Acak Kelompok Sekarang
          </button>

          <button
            type="button"
            onClick={handleSaveToClass}
            disabled={saving || previewGroups.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#632024] text-[#FAF8F4] text-xs font-semibold rounded-lg hover:bg-[#6F4D38] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Menyimpan...' : 'Simpan ke Kelas'}
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900">
          {statusMsg}
        </div>
      )}

      {/* Generator Configuration */}
      <section className="bg-white border border-[#617891]/25 rounded-xl p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-[#25344F] mb-1.5">
              Nama Tugas / Agenda Kelompok
            </label>
            <input
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Kelompok Presentasi PPKn"
              className="w-full px-3.5 py-2 text-sm border border-[#617891]/35 rounded-lg text-[#25344F]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#25344F] mb-1.5">
              Metode Pembagian
            </label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as 'count' | 'size')}
              className="w-full px-3 py-2 text-sm border border-[#617891]/35 rounded-lg bg-white text-[#25344F]"
            >
              <option value="count">Berdasarkan Jumlah Kelompok</option>
              <option value="size">Berdasarkan Orang per Kelompok</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                {mode === 'count' ? 'Jml Kelompok' : 'Orang / Klp'}
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={valueInput}
                onChange={(e) => setValueInput(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#617891]/35 rounded-lg text-[#25344F]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                Pola Acak
              </label>
              <select
                value={strategy}
                onChange={(e) => setStrategy(e.target.value as 'random' | 'zigzag')}
                className="w-full px-2.5 py-2 text-xs border border-[#617891]/35 rounded-lg bg-white text-[#25344F]"
              >
                <option value="random">Acak Penuh</option>
                <option value="zigzag">Zig-Zag Absen</option>
              </select>
            </div>
          </div>
        </div>

        {/* Participant Filter */}
        <div className="pt-4 border-t border-[#617891]/20 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#25344F]">
              Siswa yang Diikutsertakan ({includedStudents.length} dari {sortedStudents.length})
            </span>
            <div className="flex items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => setExcludedIds([])}
                className="font-semibold text-[#25344F] hover:underline cursor-pointer"
              >
                Pilih Semua
              </button>
              <button
                type="button"
                onClick={() => setExcludedIds(sortedStudents.map((s) => s.id))}
                className="font-semibold text-[#632024] hover:underline cursor-pointer"
              >
                Kosongkan
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {sortedStudents.map((st) => {
              const included = !excludedIds.includes(st.id);
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => toggleIncludeStudent(st.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    included
                      ? 'bg-[#25344F] text-[#FAF8F4] border-[#25344F]'
                      : 'bg-[#FAF8F4] text-[#617891] border-[#617891]/30 line-through'
                  }`}
                >
                  <span className="font-mono mr-1.5">
                    {String(st.absen).padStart(2, '0')}
                  </span>
                  {st.name}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Live Preview Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#25344F]">
              Pratinjau Hasil Kelompok ({previewGroups.length} Kelompok)
            </h2>
            <p className="text-xs text-[#617891]">
              Klik ikon mahkota pada nama siswa jika ingin mengganti ketua kelompok.
            </p>
          </div>
          {previewGroups.length > 0 && (
            <button
              type="button"
              onClick={() =>
                handleCopyGroupText(
                  title || 'Kelompok Kelas',
                  previewGroups,
                  'preview'
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#617891]/35 text-[#25344F] text-xs font-semibold rounded-lg hover:bg-[#FAF8F4] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedId === 'preview' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  Tersalin
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Salin ke WA
                </>
              )}
            </button>
          )}
        </div>

        {previewGroups.length === 0 ? (
          <div className="bg-white border border-[#617891]/25 rounded-xl p-8 text-center text-sm text-[#617891]">
            Pilih minimal 1 siswa lalu klik <strong>Acak Kelompok Sekarang</strong>.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {previewGroups.map((grp) => (
              <div
                key={grp.groupNumber}
                className="bg-white border border-[#617891]/25 rounded-xl overflow-hidden"
              >
                <div className="px-4 py-3 bg-[#25344F] text-[#D5B893] flex items-center justify-between">
                  <span className="text-sm font-bold">
                    Kelompok {grp.groupNumber}
                  </span>
                  <span className="text-xs font-mono tabular-nums text-[#FAF8F4]/80">
                    {grp.memberIds.length} siswa
                  </span>
                </div>
                <div className="divide-y divide-[#617891]/15">
                  {grp.memberIds.map((id) => {
                    const st = studentById.get(id);
                    if (!st) return null;
                    const isLeader = grp.leaderId === id;
                    return (
                      <div
                        key={id}
                        className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-mono tabular-nums text-[#617891] mr-2">
                            {String(st.absen).padStart(2, '0')}
                          </span>
                          <span
                            className={`font-semibold ${
                              isLeader ? 'text-[#632024]' : 'text-[#25344F]'
                            }`}
                          >
                            {st.name}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSetLeader(grp.groupNumber, id)}
                          title={isLeader ? 'Ketua Kelompok' : 'Jadikan Ketua'}
                          className={`p-1 rounded cursor-pointer ${
                            isLeader
                              ? 'text-[#6F4D38] bg-[#D5B893]/35'
                              : 'text-[#617891]/50 hover:text-[#25344F]'
                          }`}
                        >
                          <Crown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Saved Group Sets */}
      <section className="space-y-4 pt-4 border-t border-[#617891]/25">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-[#25344F]" />
          <h2 className="text-lg font-bold text-[#25344F]">
            Daftar Kelompok Tersimpan ({groupSets.length})
          </h2>
        </div>

        {groupSets.length === 0 ? (
          <div className="bg-white border border-[#617891]/25 rounded-xl p-8 text-center text-xs text-[#617891]">
            Belum ada pembagian kelompok yang disimpan.
          </div>
        ) : (
          <div className="space-y-4">
            {groupSets.map((set) => (
              <div
                key={set.id}
                className="bg-white border border-[#617891]/25 rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#617891]/15">
                  <div>
                    <h3 className="text-base font-bold text-[#25344F]">
                      {set.title}
                    </h3>
                    <p className="text-xs text-[#617891]">
                      Dibuat oleh {set.createdByName} ({ROLE_LABELS[set.createdByRole]}) ·{' '}
                      <span className="font-mono tabular-nums">
                        {formatIndoDate(set.createdAt.slice(0, 10))}
                      </span>{' '}
                      · {set.groups.length} kelompok
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyGroupText(set.title, set.groups, set.id)
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FAF8F4] border border-[#617891]/35 text-[#25344F] text-xs font-semibold rounded-lg hover:bg-[#D5B893]/25 cursor-pointer"
                    >
                      {copiedId === set.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                          Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Salin WA
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSaved(set.id)}
                      aria-label={`Hapus ${set.title}`}
                      className="p-1.5 text-[#617891] hover:text-[#632024] rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {set.groups.map((g) => (
                    <div
                      key={g.groupNumber}
                      className="p-3 rounded-lg bg-[#FAF8F4] border border-[#617891]/20 space-y-1.5"
                    >
                      <p className="text-xs font-bold text-[#6F4D38]">
                        Kelompok {g.groupNumber}
                      </p>
                      <ul className="space-y-1 text-xs text-[#25344F]">
                        {g.memberIds.map((mid) => {
                          const st = studentById.get(mid);
                          if (!st) return null;
                          return (
                            <li key={mid} className="flex items-center justify-between gap-2">
                              <span className="truncate">
                                {st.absen}. {st.name}
                              </span>
                              {mid === g.leaderId && (
                                <span className="text-[11px] font-bold text-[#632024] shrink-0">
                                  Ketua
                                </span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
