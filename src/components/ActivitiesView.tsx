import React, { useState } from 'react';
import { Edit3, MapPin, Pin, Plus, Search, Trash2, X } from 'lucide-react';
import {
  ACTIVITY_CATEGORIES,
  ActivityCategory,
  ClassActivity,
  formatIndoDate,
  getTodayIso,
  ROLE_LABELS,
  SCHEMA_LIMITS,
  UserSession,
} from '../types/classPortal';
import {
  createActivity,
  deleteActivity,
  updateActivity,
} from '../services/apiClient';

interface ActivitiesViewProps {
  session: UserSession;
  activities: ClassActivity[];
  onRefresh: () => Promise<void>;
}

export const ActivitiesView: React.FC<ActivitiesViewProps> = ({
  session,
  activities,
  onRefresh,
}) => {
  // Semua peran (termasuk Anggota) bisa mengakses, menambahkan, dan mengganti Info & Kegiatan
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | ActivityCategory>(
    'Semua'
  );
  const [searchTerm, setSearchTerm] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<ClassActivity | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ActivityCategory>('Pengumuman');
  const [eventDate, setEventDate] = useState(getTodayIso());
  const [location, setLocation] = useState('Ruang 11-A');
  const [description, setDescription] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [saving, setSaving] = useState(false);

  const filtered = activities
    .filter((a) =>
      categoryFilter === 'Semua' ? true : a.category === categoryFilter
    )
    .filter((a) => {
      const q = searchTerm.trim().toLowerCase();
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.location.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return b.eventDate.localeCompare(a.eventDate);
    });

  const openCreate = () => {
    setEditingItem(null);
    setTitle('');
    setCategory('Pengumuman');
    setEventDate(getTodayIso());
    setLocation('Ruang 11-A');
    setDescription('');
    setIsPinned(false);
    setShowModal(true);
  };

  const openEdit = (act: ClassActivity) => {
    setEditingItem(act);
    setTitle(act.title);
    setCategory(act.category);
    setEventDate(act.eventDate);
    setLocation(act.location);
    setDescription(act.description);
    setIsPinned(act.isPinned);
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title: title.trim().slice(0, SCHEMA_LIMITS.activityTitleMax),
      category,
      eventDate,
      location: location.trim().slice(0, SCHEMA_LIMITS.activityLocationMax),
      description: description.trim().slice(0, SCHEMA_LIMITS.activityDescMax),
      isPinned,
    };
    if (!payload.title || !payload.description) return;

    setSaving(true);
    try {
      if (editingItem) {
        await updateActivity(session, editingItem.id, payload);
      } else {
        await createActivity(session, payload);
      }
      await onRefresh();
      setShowModal(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteActivity(session, id);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#617891]/25">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#25344F]">
            Informasi &amp; Kegiatan Kelas
          </h1>
          <p className="text-sm text-[#617891]">
            Semua anggota kelas dapat mengakses, menambahkan, dan memperbarui info kegiatan.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#632024] text-[#FAF8F4] text-xs font-semibold rounded-lg hover:bg-[#6F4D38] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#D5B893]" />
          Buat Info / Kegiatan
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#25344F]/10 rounded-lg">
          <button
            type="button"
            onClick={() => setCategoryFilter('Semua')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              categoryFilter === 'Semua'
                ? 'bg-[#25344F] text-[#D5B893]'
                : 'text-[#25344F] hover:bg-white/60'
            }`}
          >
            Semua
          </button>
          {ACTIVITY_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[#25344F] text-[#D5B893]'
                  : 'text-[#25344F] hover:bg-white/60'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#617891] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari pengumuman atau agenda..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#617891]/35 rounded-lg text-[#25344F] focus:outline-none focus:ring-2 focus:ring-[#25344F]"
          />
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#617891]/25 rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-[#25344F]">
            Belum ada informasi atau kegiatan yang cocok.
          </p>
          <p className="text-xs text-[#617891]">
            Klik tombol Buat Info / Kegiatan di atas untuk menambahkan agenda baru.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((act) => (
            <article
              key={act.id}
              className={`bg-white border rounded-xl p-5 space-y-3 flex flex-col justify-between ${
                act.isPinned ? 'border-[#632024]' : 'border-[#617891]/25'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#617891]">
                    {act.isPinned && (
                      <span className="inline-flex items-center gap-1 font-bold text-[#632024]">
                        <Pin className="w-3.5 h-3.5" />
                        Disematkan
                      </span>
                    )}
                    {act.isPinned && <span aria-hidden="true">·</span>}
                    <span className="font-bold text-[#6F4D38]">
                      {act.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatIndoDate(act.eventDate)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(act)}
                      aria-label={`Edit ${act.title}`}
                      className="p-1.5 text-[#617891] hover:text-[#25344F] rounded-md cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(act.id)}
                      aria-label={`Hapus ${act.title}`}
                      className="p-1.5 text-[#617891] hover:text-[#632024] rounded-md cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <h2 className="text-base font-bold text-[#25344F]">
                  {act.title}
                </h2>
                <p className="text-sm text-[#617891] leading-relaxed whitespace-pre-line">
                  {act.description}
                </p>
              </div>

              <div className="pt-3 border-t border-[#617891]/15 flex flex-wrap items-center justify-between gap-2 text-xs text-[#617891]">
                <span>
                  Oleh {act.authorName} ({ROLE_LABELS[act.authorRole]})
                </span>
                {act.location && (
                  <span className="inline-flex items-center gap-1 text-[#6F4D38] font-medium">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    {act.location}
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-[#25344F]/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#D5B893] rounded-xl max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#25344F]">
                {editingItem ? 'Edit Info / Kegiatan' : 'Buat Info / Kegiatan Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 text-[#617891] hover:text-[#25344F] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                  Judul Informasi / Kegiatan
                </label>
                <input
                  type="text"
                  required
                  maxLength={SCHEMA_LIMITS.activityTitleMax}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Persiapan Lomba Kebersihan Kelas"
                  className="w-full px-3 py-2 text-sm border border-[#617891]/40 rounded-lg text-[#25344F]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                    Kategori
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ActivityCategory)}
                    className="w-full px-3 py-2 text-sm border border-[#617891]/40 rounded-lg bg-white text-[#25344F]"
                  >
                    {ACTIVITY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#617891]/40 rounded-lg text-[#25344F]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                  Lokasi / Ruang
                </label>
                <input
                  type="text"
                  maxLength={SCHEMA_LIMITS.activityLocationMax}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Ruang 11-A / Lapangan Sekolah"
                  className="w-full px-3 py-2 text-sm border border-[#617891]/40 rounded-lg text-[#25344F]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#25344F] mb-1.5">
                  Isi Informasi / Detail Kegiatan
                </label>
                <textarea
                  rows={4}
                  required
                  maxLength={SCHEMA_LIMITS.activityDescMax}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#617891]/40 rounded-lg text-[#25344F]"
                />
              </div>

              <label className="flex items-center gap-2.5 text-sm text-[#25344F] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="w-4 h-4 rounded border-[#617891]/40"
                />
                Sematkan pengumuman ini di urutan teratas
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#25344F] bg-[#FAF8F4] rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-[#FAF8F4] bg-[#25344F] rounded-lg hover:bg-[#1B273B] disabled:opacity-60 cursor-pointer"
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
