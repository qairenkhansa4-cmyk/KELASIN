import React, { useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  LogIn,
  Megaphone,
  Shuffle,
  Wallet,
} from 'lucide-react';
import { ROLE_OPTIONS, UserRole } from '../types/classPortal';

interface LoginScreenProps {
  onLogin: (role: UserRole, name: string, nis: string) => Promise<void>;
  isLoading: boolean;
  authError: string | null;
}

const FEATURES = [
  { label: 'Absensi Murid', icon: ClipboardCheck },
  { label: 'Uang Kas', icon: Wallet },
  { label: 'Jadwal Pelajaran', icon: CalendarDays },
  { label: 'Mata Pelajaran', icon: BookOpen },
  { label: 'Info & Kegiatan', icon: Megaphone },
  { label: 'Bagi Kelompok', icon: Shuffle },
];

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLogin,
  isLoading,
  authError,
}) => {
  const [crestError, setCrestError] = useState(false);
  const [role, setRole] = useState<UserRole>('anggota');
  const [name, setName] = useState('');
  const [nis, setNis] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const cleanName = name.trim();
    const cleanNis = nis.trim();
    if (cleanName.length < 2) {
      setLocalError('Masukkan nama lengkap Anda (minimal 2 karakter).');
      return;
    }
    if (cleanNis.length < 3) {
      setLocalError('Masukkan NIS atau NISN yang valid.');
      return;
    }

    await onLogin(role, cleanName, cleanNis);
  };

  const displayError = localError || authError;

  return (
    <div className="min-h-screen bg-[#25344F] text-[#25344F] flex flex-col items-center justify-center p-4 sm:p-8 relative overflow-hidden">
      {/* Subtle geometric palette accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -right-28 w-80 h-80 rounded-full bg-[#617891]/25"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -left-24 w-96 h-96 rounded-full bg-[#D5B893]/15"
      />

      <div className="relative z-10 w-full max-w-2xl bg-[#FAF8F4] border border-[#D5B893]/50 rounded-2xl p-6 sm:p-10 shadow-xl flex flex-col items-center gap-7">
        {/* 1. Logo Aplikasi KelasKu di Tengah Atas */}
        <div className="flex flex-col items-center gap-2.5 text-center">
          {!crestError ? (
            <img
              src="/src/assets/images/school_crest_1795482352358.jpg"
              alt="Logo KelasKu"
              referrerPolicy="no-referrer"
              onError={() => setCrestError(true)}
              className="w-16 h-16 rounded-xl border-2 border-[#D5B893] object-cover bg-white"
            />
          ) : (
            <div className="w-16 h-16 rounded-xl border-2 border-[#D5B893] bg-[#25344F] flex items-center justify-center text-[#D5B893] font-bold text-xl">
              KK
            </div>
          )}
          <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-[#25344F]">
            KelasKu
          </h1>
        </div>

        {/* 2. Logo Fitur-Fitur dan Namanya (Tanpa Penjelasan) */}
        <div className="w-full grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.label}
                className="border border-[#617891]/25 bg-white rounded-xl p-3 flex items-center gap-3"
              >
                <div className="w-9 h-9 rounded-lg bg-[#25344F] text-[#D5B893] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold text-[#25344F] whitespace-nowrap truncate">
                  {feat.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* 3. Form Masuk Tanpa Akun Google (Masuk Sebagai + Nama + NIS/NISN + Tombol Login) */}
        <form onSubmit={handleSubmit} className="w-full space-y-4 pt-2 border-t border-[#617891]/20">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#25344F]">
              Masuk Sebagai
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {ROLE_OPTIONS.map((opt) => {
                const active = role === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setRole(opt.value)}
                    className={`px-3 py-2.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#25344F] text-[#D5B893] border-[#25344F]'
                        : 'bg-white text-[#25344F] border-[#617891]/35 hover:border-[#6F4D38]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="login-name"
                className="block text-xs font-bold text-[#25344F] mb-1.5"
              >
                Nama Lengkap
              </label>
              <input
                id="login-name"
                type="text"
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Masukkan nama Anda"
                className="w-full px-3.5 py-2.5 text-sm bg-white text-[#25344F] placeholder:text-[#617891] border border-[#617891]/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#25344F]"
              />
            </div>

            <div>
              <label
                htmlFor="login-nis"
                className="block text-xs font-bold text-[#25344F] mb-1.5"
              >
                NIS / NISN
              </label>
              <input
                id="login-nis"
                type="text"
                required
                maxLength={30}
                value={nis}
                onChange={(e) => setNis(e.target.value)}
                placeholder="Contoh: 20251101"
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white text-[#25344F] placeholder:text-[#617891] border border-[#617891]/40 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#25344F]"
              />
            </div>
          </div>

          {displayError && (
            <div
              role="alert"
              className="p-3 rounded-lg border border-[#632024]/30 bg-[#632024]/10 text-xs font-medium text-[#632024] text-center"
            >
              {displayError}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 bg-[#632024] text-[#FAF8F4] text-sm font-semibold rounded-xl hover:bg-[#6F4D38] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25344F] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogIn className="w-4 h-4 text-[#D5B893]" />
            {isLoading ? 'Memasuki Portal...' : 'Masuk ke Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
};
