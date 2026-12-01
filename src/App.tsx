import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, LogOut } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginScreen } from './components/LoginScreen';
import { FeatureHub, FeatureViewId } from './components/FeatureHub';
import { ScheduleSubjectsView } from './components/ScheduleSubjectsView';
import { ActivitiesView } from './components/ActivitiesView';
import { AttendanceView } from './components/AttendanceView';
import { UangKasView } from './components/UangKasView';
import { GroupDividerView } from './components/GroupDividerView';
import { ClassRosterView } from './components/ClassRosterView';
import {
  clearSession,
  fetchPortalData,
  loadSavedSession,
  loginWithRole,
} from './services/apiClient';
import {
  PortalData,
  ROLE_LABELS,
  UserRole,
  UserSession,
} from './types/classPortal';

const VIEW_TITLES: Record<FeatureViewId, string> = {
  home: 'Menu Fitur',
  attendance: 'Absensi Murid',
  kas: 'Uang Kas',
  schedule: 'Jadwal Pelajaran',
  subjects: 'Mata Pelajaran',
  activities: 'Info & Kegiatan',
  groups: 'Bagi Kelompok',
  roster: 'Daftar Siswa & Kelas',
};

function AppShell() {
  const [session, setSession] = useState<UserSession | null>(() =>
    loadSavedSession()
  );
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [portalData, setPortalData] = useState<PortalData | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<FeatureViewId>('home');
  const [crestError, setCrestError] = useState(false);

  const refreshPortal = useCallback(async (activeSession: UserSession) => {
    setDataError(null);
    try {
      const data = await fetchPortalData(activeSession);
      setPortalData(data);
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : 'Gagal memuat data portal kelas.'
      );
    }
  }, []);

  useEffect(() => {
    if (!session) {
      setPortalData(null);
      return;
    }
    setLoadingData(true);
    void refreshPortal(session).finally(() => setLoadingData(false));
  }, [session, refreshPortal]);

  const handleLogin = async (role: UserRole, name: string, nis: string) => {
    setAuthError(null);
    setSigningIn(true);
    try {
      const nextSession = await loginWithRole(role, name, nis);
      setSession(nextSession);
      setActiveView('home');
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Gagal masuk ke portal kelas.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = () => {
    clearSession();
    setSession(null);
    setPortalData(null);
    setActiveView('home');
  };

  if (!session) {
    return (
      <LoginScreen
        onLogin={handleLogin}
        isLoading={signingIn}
        authError={authError}
      />
    );
  }

  if (loadingData || !portalData) {
    return (
      <div className="min-h-screen bg-[#FAF8F4] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#25344F] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-[#25344F]">
            Memuat data kelas...
          </p>
          {dataError && (
            <p className="text-xs text-[#632024]">{dataError}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#25344F] flex flex-col">
      {/* Focused Single-Row Top Bar */}
      <header className="bg-[#25344F] text-[#FAF8F4] border-b border-[#D5B893]/30 px-4 sm:px-8 h-16 flex items-center justify-between gap-4 sticky top-0 z-30">
        <div className="flex items-center gap-3 min-w-0">
          {activeView !== 'home' ? (
            <button
              type="button"
              onClick={() => setActiveView('home')}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#D5B893] text-[#25344F] text-xs font-bold rounded-lg hover:bg-[#e3cca9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Menu Fitur
            </button>
          ) : (
            <div className="flex items-center gap-2.5 shrink-0">
              {!crestError ? (
                <img
                  src="/src/assets/images/school_crest_1795482352358.jpg"
                  alt="Logo KelasKu"
                  referrerPolicy="no-referrer"
                  onError={() => setCrestError(true)}
                  className="w-9 h-9 rounded-lg border border-[#D5B893] object-cover bg-white"
                />
              ) : (
                <div className="w-9 h-9 rounded-lg border border-[#D5B893] bg-[#1B273B] flex items-center justify-center text-[#D5B893] font-bold text-xs">
                  KK
                </div>
              )}
              <span className="font-display font-bold text-base text-white whitespace-nowrap">
                KelasKu
              </span>
            </div>
          )}

          {activeView !== 'home' && (
            <div className="flex items-center gap-2 text-xs sm:text-sm truncate">
              <span className="hidden sm:inline text-[#D5B893] font-semibold whitespace-nowrap">
                KelasKu
              </span>
              <span className="hidden sm:inline text-[#FAF8F4]/50" aria-hidden="true">
                /
              </span>
              <span className="font-bold text-white truncate">
                {VIEW_TITLES[activeView]}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:block text-right">
            <p className="text-xs font-bold text-white whitespace-nowrap">
              {session.name}
            </p>
            <p className="text-[11px] text-[#D5B893] whitespace-nowrap">
              {ROLE_LABELS[session.role]}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#632024] text-[#FAF8F4] text-xs font-semibold rounded-lg hover:bg-[#6F4D38] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 text-[#D5B893]" />
            Keluar
          </button>
        </div>
      </header>

      {/* Isolated Single-Feature Viewport */}
      <main className="flex-1 p-4 sm:p-8 max-w-[1200px] w-full mx-auto">
        {activeView === 'home' && (
          <FeatureHub
            session={session}
            portalData={portalData}
            onSelectFeature={(view) => setActiveView(view)}
          />
        )}

        {activeView === 'attendance' && (
          <AttendanceView
            session={session}
            students={portalData.students}
            attendance={portalData.attendance}
            onRefresh={() => refreshPortal(session)}
          />
        )}

        {activeView === 'kas' && (
          <UangKasView
            session={session}
            students={portalData.students}
            cashRecords={portalData.cashRecords}
            cashExpenses={portalData.cashExpenses}
            onRefresh={() => refreshPortal(session)}
          />
        )}

        {activeView === 'schedule' && (
          <ScheduleSubjectsView
            key="view-schedule"
            session={session}
            subjects={portalData.subjects}
            schedules={portalData.schedules}
            onRefresh={() => refreshPortal(session)}
            lockedMode="jadwal"
          />
        )}

        {activeView === 'subjects' && (
          <ScheduleSubjectsView
            key="view-subjects"
            session={session}
            subjects={portalData.subjects}
            schedules={portalData.schedules}
            onRefresh={() => refreshPortal(session)}
            lockedMode="mapel"
          />
        )}

        {activeView === 'activities' && (
          <ActivitiesView
            session={session}
            activities={portalData.activities}
            onRefresh={() => refreshPortal(session)}
          />
        )}

        {activeView === 'groups' && (
          <GroupDividerView
            session={session}
            students={portalData.students}
            groupSets={portalData.groupSets}
            onRefresh={() => refreshPortal(session)}
          />
        )}

        {activeView === 'roster' && (
          <ClassRosterView
            session={session}
            classConfig={portalData.classConfig}
            students={portalData.students}
            onRefresh={() => refreshPortal(session)}
          />
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
