import {
  ActivityCategory,
  AttendanceStatus,
  ClassConfig,
  DayName,
  GroupItem,
  PortalData,
  UserRole,
  UserSession,
} from '../types/classPortal';

const SESSION_STORAGE_KEY = 'kelasku_session_v2';

export function loadSavedSession(): UserSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserSession;
    if (!parsed?.role || !parsed?.name || !parsed?.nis) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveSession(session: UserSession): void {
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_STORAGE_KEY);
}

async function apiFetch<T>(
  path: string,
  session: UserSession | null,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (session) {
    headers['x-user-role'] = session.role;
    headers['x-user-name'] = encodeURIComponent(session.name);
    headers['x-user-nis'] = encodeURIComponent(session.nis);
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let msg = `Permintaan gagal (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body?.error) msg = body.error;
    } catch {
      // keep default
    }
    throw new Error(msg);
  }

  return (await res.json()) as T;
}

export async function loginWithRole(
  role: UserRole,
  name: string,
  nis: string
): Promise<UserSession> {
  const data = await apiFetch<{ session: UserSession }>('/api/login', null, {
    method: 'POST',
    body: JSON.stringify({ role, name, nis }),
  });
  saveSession(data.session);
  return data.session;
}

export async function fetchPortalData(session: UserSession): Promise<PortalData> {
  return apiFetch<PortalData>('/api/portal', session);
}

export async function updateClassConfig(
  session: UserSession,
  payload: Omit<ClassConfig, 'weeklyFee'>
): Promise<ClassConfig> {
  return apiFetch<ClassConfig>('/api/class-config', session, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function createSubject(
  session: UserSession,
  payload: {
    code: string;
    name: string;
    teacher: string;
    room: string;
    hoursPerWeek: number;
    description: string;
  }
) {
  return apiFetch('/api/subjects', session, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateSubject(
  session: UserSession,
  id: string,
  payload: {
    code: string;
    name: string;
    teacher: string;
    room: string;
    hoursPerWeek: number;
    description: string;
  }
) {
  return apiFetch(`/api/subjects/${id}`, session, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteSubject(session: UserSession, id: string) {
  return apiFetch(`/api/subjects/${id}`, session, { method: 'DELETE' });
}

export async function createSchedule(
  session: UserSession,
  payload: {
    day: DayName;
    startTime: string;
    endTime: string;
    subjectId: string;
  }
) {
  return apiFetch('/api/schedules', session, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateSchedule(
  session: UserSession,
  id: string,
  payload: {
    day: DayName;
    startTime: string;
    endTime: string;
    subjectId: string;
  }
) {
  return apiFetch(`/api/schedules/${id}`, session, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteSchedule(session: UserSession, id: string) {
  return apiFetch(`/api/schedules/${id}`, session, { method: 'DELETE' });
}

export async function createActivity(
  session: UserSession,
  payload: {
    title: string;
    category: ActivityCategory;
    eventDate: string;
    location: string;
    description: string;
    isPinned: boolean;
  }
) {
  return apiFetch('/api/activities', session, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateActivity(
  session: UserSession,
  id: string,
  payload: {
    title: string;
    category: ActivityCategory;
    eventDate: string;
    location: string;
    description: string;
    isPinned: boolean;
  }
) {
  return apiFetch(`/api/activities/${id}`, session, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteActivity(session: UserSession, id: string) {
  return apiFetch(`/api/activities/${id}`, session, { method: 'DELETE' });
}

export async function createStudent(
  session: UserSession,
  payload: { absen: number; name: string; nis: string }
) {
  return apiFetch('/api/students', session, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteStudent(session: UserSession, id: string) {
  return apiFetch(`/api/students/${id}`, session, { method: 'DELETE' });
}

export async function upsertAttendance(
  session: UserSession,
  payload: {
    date: string;
    studentId: string;
    status: AttendanceStatus;
    note?: string;
  }
) {
  return apiFetch('/api/attendance', session, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function markAllAttendance(
  session: UserSession,
  payload: { date: string; status: AttendanceStatus }
) {
  return apiFetch('/api/attendance/mark-all', session, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function upsertCashRecord(
  session: UserSession,
  payload: {
    monthKey: string;
    studentId: string;
    week1?: boolean;
    week2?: boolean;
    week3?: boolean;
    week4?: boolean;
    note?: string;
  }
) {
  return apiFetch('/api/cash-records', session, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function createCashExpense(
  session: UserSession,
  payload: {
    monthKey: string;
    title: string;
    amount: number;
    expenseDate: string;
    note: string;
  }
) {
  return apiFetch('/api/cash-expenses', session, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteCashExpense(session: UserSession, id: string) {
  return apiFetch(`/api/cash-expenses/${id}`, session, { method: 'DELETE' });
}

export async function saveGroupSet(
  session: UserSession,
  payload: {
    title: string;
    mode: 'count' | 'size';
    strategy: 'random' | 'zigzag';
    groups: GroupItem[];
  }
) {
  return apiFetch('/api/groups', session, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteGroupSet(session: UserSession, id: string) {
  return apiFetch(`/api/groups/${id}`, session, { method: 'DELETE' });
}
