import React, { useState } from 'react';
import { Check, Copy, Plus, Trash2, X } from 'lucide-react';
import {
  canEditClassConfigRole,
  canManageRosterRole,
  ClassConfig,
  ROLE_LABELS,
  SCHEMA_LIMITS,
  StudentRoster,
  UserSession,
} from '../types/classPortal';
import {
  createStudent,
  deleteStudent,
  updateClassConfig,
} from '../services/apiClient';

interface ClassRosterViewProps {
  session: UserSession;
  classConfig: ClassConfig;
  students: StudentRoster[];
  onRefresh: () => Promise<void>;
}

export const ClassRosterView: React.FC<ClassRosterViewProps> = ({
  session,
  classConfig,
  students,
  onRefresh,
}) => {
  const canEditConfig = canEditClassConfigRole(session.role);
  const canEditStudents = canManageRosterRole(session.role);

  const [copied, setCopied] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [absen, setAbsen] = useState('');
  const [name, setName] = useState('');
  const [nis, setNis] = useState('');
  const [saving, setSaving] = useState(false);

  const [editingConfig, setEditingConfig] = useState(false);
  const [cfgClass, setCfgClass] = useState(classConfig.className);
  const [cfgSchool, setCfgSchool] = useState(classConfig.schoolName);
  const [cfgTeacher, setCfgTeacher] = useState(classConfig.homeroomTeacher);
  const [cfgYear, setCfgYear] = useState(classConfig.academicYear);

  const portalUrl =
    typeof window !== 'undefined' ? window.location.origin : '';

  const sortedStudents = [...students].sort((a, b) => a.absen - b.absen);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(portalUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore
    }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditStudents) return;
    const cleanName = name.trim().slice(0, SCHEMA_LIMITS.displayNameMax);
    const cleanNis = nis.trim().slice(0, SCHEMA_LIMITS.nisMax);
    const absenInt = Math.min(60, Math.max(1, parseInt(absen, 10) || 1));
    if (!cleanName || !cleanNis) return;

    setSaving(true);
    try {
      await createStudent(session, {
        absen: absenInt,
        name: cleanName,
        nis: cleanNis,
      });
      await onRefresh();
      setShowAddModal(false);
      setAbsen('');
      setName('');
      setNis('');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStudent = async (id: string) => {
    if (!canEditStudents) return;
    await deleteStudent(session, id);
    await onRefresh();
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditConfig) return;
    setSaving(true);
    try {
      await updateClassConfig(session, {
        className: cfgClass.trim().slice(0, 50),
        schoolName: cfgSchool.trim().slice(0, 80),
        homeroomTeacher: cfgTeacher.trim().slice(0, 80),
        academicYear: cfgYear.trim().slice(0, 20),
      });
      await onRefresh();
      setEditingConfig(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#617891]/25">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#25344F]">
            Daftar Siswa &amp; Identitas Kelas
          </h1>
          <p className="text-sm text-[#617891]">
            Informasi kelas, tautan akses siswa, daftar absen resmi, dan ringkasan hak akses peran.
          </p>
        </div>

        {canEditStudents && (
          <button
            type="button"
            onClick={() => {
              setAbsen(String(sortedStudents.length + 1));
              setShowAddModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#632024] text-[#FAF8F4] text-xs font-semibold rounded-lg hover:bg-[#6F4D38] whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#D5B893]" />
            Tambah Siswa
          </button>
        )}
      </div>

      {/* Share Link & Class Info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-white border border-[#617891]/25 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#25344F]">
              Identitas Kelas
            </h2>
            {canEditConfig && (
              <button
                type="button"
                onClick={() => {
                  setCfgClass(classConfig.className);
                  setCfgSchool(classConfig.schoolName);
                  setCfgTeacher(classConfig.homeroomTeacher);
                  setCfgYear(classConfig.academicYear);
                  setEditingConfig(true);
                }}
                className="text-xs font-bold text-[#632024] hover:underline cursor-pointer"
              >
                Ubah Info Kelas
              </button>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-[#617891]">Sekolah</dt>
              <dd className="font-semibold text-[#25344F] mt-0.5">
                {classConfig.schoolName}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#617891]">Rombel / Kelas</dt>
              <dd className="font-semibold text-[#25344F] mt-0.5">
                {classConfig.className}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#617891]">Wali Kelas</dt>
              <dd className="font-semibold text-[#25344F] mt-0.5">
                {classConfig.homeroomTeacher}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#617891]">Guru Wali</dt>
              <dd className="font-semibold text-[#25344F] mt-0.5">
                {classConfig.guruWali || '-'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#617891]">Semester / Tahun Ajaran</dt>
              <dd className="font-mono tabular-nums font-semibold text-[#25344F] mt-0.5">
                {classConfig.semester ? `${classConfig.semester} · ` : ''}
                {classConfig.academicYear}
              </dd>
            </div>
          </dl>
        </section>

        <section className="lg:col-span-6 bg-white border border-[#617891]/25 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#25344F]">
            Link Portal &amp; Hak Akses Anda ({ROLE_LABELS[session.role]})
          </h2>
          <p className="text-xs text-[#617891] leading-relaxed">
            Bagikan tautan berikut kepada seluruh siswa kelas. Siswa cukup memilih peran, memasukkan nama, dan NIS/NISN tanpa perlu akun Google.
          </p>
          <div className="flex items-center gap-2 p-2.5 bg-[#FAF8F4] border border-[#617891]/30 rounded-lg">
            <span className="font-mono text-xs text-[#25344F] truncate flex-1">
              {portalUrl}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#25344F] text-[#D5B893] text-xs font-semibold rounded-md hover:bg-[#1B273B] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Tersalin
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Salin Link
                </>
              )}
            </button>
          </div>
        </section>
      </div>

      {/* Struktur Kelas & Jadwal Piket */}
      {(classConfig.strukturKelas || classConfig.jadwalPiket) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {classConfig.strukturKelas && (
            <section className="lg:col-span-5 bg-white border border-[#617891]/25 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-bold text-[#25344F]">
                Struktur Pengurus Kelas {classConfig.className}
              </h2>
              <dl className="space-y-2.5 text-sm">
                <div className="flex justify-between gap-4 border-b border-[#617891]/15 pb-2">
                  <dt className="text-xs text-[#617891]">Ketua Murid</dt>
                  <dd className="font-semibold text-[#25344F] text-right">
                    {classConfig.strukturKelas.ketuaMurid}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-[#617891]/15 pb-2">
                  <dt className="text-xs text-[#617891]">Wakil Ketua Murid</dt>
                  <dd className="font-semibold text-[#25344F] text-right">
                    {classConfig.strukturKelas.wakilKetuaMurid}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-[#617891]/15 pb-2">
                  <dt className="text-xs text-[#617891]">Sekretaris I</dt>
                  <dd className="font-semibold text-[#25344F] text-right">
                    {classConfig.strukturKelas.sekretaris1}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-[#617891]/15 pb-2">
                  <dt className="text-xs text-[#617891]">Sekretaris II</dt>
                  <dd className="font-semibold text-[#25344F] text-right">
                    {classConfig.strukturKelas.sekretaris2}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-[#617891]/15 pb-2">
                  <dt className="text-xs text-[#617891]">Bendahara I</dt>
                  <dd className="font-semibold text-[#25344F] text-right">
                    {classConfig.strukturKelas.bendahara1}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-xs text-[#617891]">Bendahara II</dt>
                  <dd className="font-semibold text-[#25344F] text-right">
                    {classConfig.strukturKelas.bendahara2}
                  </dd>
                </div>
              </dl>
            </section>
          )}

          {classConfig.jadwalPiket && (
            <section className="lg:col-span-7 bg-white border border-[#617891]/25 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-bold text-[#25344F]">
                Jadwal Piket Harian {classConfig.className}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {classConfig.jadwalPiket.map((p) => (
                  <div
                    key={p.day}
                    className="p-3 rounded-lg bg-[#FAF8F4] border border-[#617891]/20 space-y-1.5"
                  >
                    <p className="text-xs font-bold text-[#632024]">{p.day}</p>
                    <ol className="text-xs text-[#25344F] space-y-0.5">
                      {p.members.map((m, idx) => (
                        <li key={m}>
                          {idx + 1}. {m}
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Student Roster Table */}
      <section className="bg-white border border-[#617891]/25 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#617891]/20 bg-[#FAF8F4]">
          <h2 className="text-base font-bold text-[#25344F]">
            Daftar Siswa Kelas ({sortedStudents.length} Siswa)
          </h2>
          <p className="text-xs text-[#617891]">
            Digunakan untuk Absensi Kelas, Ceklis Uang Kas, dan Pembagian Kelompok Otomatis.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#617891]/20 bg-[#25344F] text-xs font-semibold text-[#D5B893]">
                <th className="py-3 px-4 w-20">Absen</th>
                <th className="py-3 px-4">Nama Lengkap</th>
                <th className="py-3 px-4">NIS / NISN</th>
                {canEditStudents && <th className="py-3 px-4 text-right">Hapus</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#617891]/15 text-sm">
              {sortedStudents.map((st) => (
                <tr key={st.id} className="hover:bg-[#FAF8F4]">
                  <td className="py-3 px-4 font-mono tabular-nums text-xs font-bold text-[#25344F]">
                    {String(st.absen).padStart(2, '0')}
                  </td>
                  <td className="py-3 px-4 font-semibold text-[#25344F]">
                    {st.name}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#617891]">
                    {st.nis}
                  </td>
                  {canEditStudents && (
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteStudent(st.id)}
                        aria-label={`Hapus siswa ${st.name}`}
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
      </section>

      {/* Modal: Add Student */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-[#25344F]/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#D5B893] rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#25344F]">
                Tambah Siswa Baru
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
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
                    value={absen}
                    onChange={(e) => setAbsen(e.target.value)}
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
                    value={nis}
                    onChange={(e) => setNis(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#617891]/40 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  maxLength={SCHEMA_LIMITS.displayNameMax}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#617891]/40 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#25344F] bg-[#FAF8F4] rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-[#FAF8F4] bg-[#25344F] rounded-lg hover:bg-[#1B273B] cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Class Config */}
      {editingConfig && (
        <div className="fixed inset-0 z-50 bg-[#25344F]/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#D5B893] rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#25344F]">
                Ubah Identitas Kelas
              </h3>
              <button
                type="button"
                onClick={() => setEditingConfig(false)}
                className="p-1 text-[#617891] hover:text-[#25344F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveConfig} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                  Nama Sekolah
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={cfgSchool}
                  onChange={(e) => setCfgSchool(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#617891]/40 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                    Kelas
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={50}
                    value={cfgClass}
                    onChange={(e) => setCfgClass(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#617891]/40 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                    Tahun Ajaran
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={20}
                    value={cfgYear}
                    onChange={(e) => setCfgYear(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#617891]/40 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                  Wali Kelas
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={cfgTeacher}
                  onChange={(e) => setCfgTeacher(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#617891]/40 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingConfig(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#25344F] bg-[#FAF8F4] rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-[#FAF8F4] bg-[#25344F] rounded-lg hover:bg-[#1B273B] cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
