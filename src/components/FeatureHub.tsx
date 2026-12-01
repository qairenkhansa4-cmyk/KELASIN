import React, { useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Check,
  ClipboardCheck,
  Copy,
  Megaphone,
  Shuffle,
  Users,
  Wallet,
} from 'lucide-react';
import { PortalData, ROLE_LABELS, UserSession } from '../types/classPortal';

export type FeatureViewId =
  | 'home'
  | 'attendance'
  | 'kas'
  | 'schedule'
  | 'subjects'
  | 'activities'
  | 'groups'
  | 'roster';

interface FeatureHubProps {
  session: UserSession;
  portalData: PortalData;
  onSelectFeature: (view: Exclude<FeatureViewId, 'home'>) => void;
}

const FEATURE_CARDS: Array<{
  id: Exclude<FeatureViewId, 'home'>;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  accentBg: string;
  accentText: string;
}> = [
  {
    id: 'attendance',
    label: 'Absensi Murid',
    icon: ClipboardCheck,
    accentBg: 'bg-[#25344F]',
    accentText: 'text-[#D5B893]',
  },
  {
    id: 'kas',
    label: 'Uang Kas',
    icon: Wallet,
    accentBg: 'bg-[#632024]',
    accentText: 'text-[#D5B893]',
  },
  {
    id: 'schedule',
    label: 'Jadwal Pelajaran',
    icon: CalendarDays,
    accentBg: 'bg-[#6F4D38]',
    accentText: 'text-[#FAF8F4]',
  },
  {
    id: 'subjects',
    label: 'Mata Pelajaran',
    icon: BookOpen,
    accentBg: 'bg-[#25344F]',
    accentText: 'text-[#D5B893]',
  },
  {
    id: 'activities',
    label: 'Info & Kegiatan',
    icon: Megaphone,
    accentBg: 'bg-[#632024]',
    accentText: 'text-[#D5B893]',
  },
  {
    id: 'groups',
    label: 'Bagi Kelompok',
    icon: Shuffle,
    accentBg: 'bg-[#6F4D38]',
    accentText: 'text-[#FAF8F4]',
  },
  {
    id: 'roster',
    label: 'Daftar Siswa & Kelas',
    icon: Users,
    accentBg: 'bg-[#617891]',
    accentText: 'text-white',
  },
];

export const FeatureHub: React.FC<FeatureHubProps> = ({
  session,
  portalData,
  onSelectFeature,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyPortalLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard restriction
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex flex-col items-center justify-center py-8">
      <div className="w-full max-w-4xl space-y-8">
        {/* Welcome Header Card */}
        <div className="bg-[#25344F] text-[#FAF8F4] rounded-2xl p-6 sm:p-8 border border-[#D5B893]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#D5B893]">
              {portalData.classConfig.schoolName} · {portalData.classConfig.className}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Halo, {session.name}
            </h1>
            <p className="text-xs sm:text-sm text-[#FAF8F4]/80">
              Masuk sebagai{' '}
              <span className="font-semibold text-[#D5B893]">
                {ROLE_LABELS[session.role]}
              </span>{' '}
              · NIS/NISN{' '}
              <span className="font-mono tabular-nums text-white">
                {session.nis}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopyPortalLink}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#D5B893] text-[#25344F] text-xs font-bold rounded-xl hover:bg-[#e3cca9] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
          >
            {copiedLink ? (
              <>
                <Check className="w-4 h-4" />
                Link Portal Tersalin
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Salin Link Portal
              </>
            )}
          </button>
        </div>

        {/* Select Feature Icon Grid */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-bold text-[#25344F]">
              Pilih Fitur Kelas
            </h2>
            <span className="text-xs font-medium text-[#617891]">
              Klik ikon untuk membuka halaman fitur
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {FEATURE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onSelectFeature(card.id)}
                  className="group bg-white border border-[#617891]/30 rounded-2xl p-6 flex flex-col items-center justify-center gap-3.5 text-center hover:border-[#25344F] hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer"
                >
                  <div
                    className={`w-14 h-14 rounded-2xl ${card.accentBg} ${card.accentText} flex items-center justify-center group-hover:scale-105 transition-transform`}
                  >
                    <Icon className="w-7 h-7" />
                  </div>
                  <span className="text-sm font-bold text-[#25344F] whitespace-nowrap">
                    {card.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
