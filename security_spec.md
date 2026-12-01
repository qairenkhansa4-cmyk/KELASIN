# Security Specification — Portal Kelas & Kas Bendahara

## 1. Data Invariants
1. **Self-Assigned Role Prevention**: Regular students signing up via Google Auth can ONLY create `/users/{uid}` with `role == 'siswa'` (unless their verified email matches the bootstrapped admin `keyoy238@gmail.com`). Users cannot escalate their own `role` to `'bendahara'` or `'admin'` during update.
2. **PII Isolation**: User email addresses are stored exclusively in `/users/{uid}/private/info` and are readable only by the profile owner or an admin.
3. **Bendahara-Only Treasury Writes**: Only users with `role == 'bendahara'` or `role == 'admin'` (or bootstrapped admin) can create, update, or delete `/cash_records`, `/cash_expenses`, and `/students`. Regular `siswa` accounts have read-only access to class treasury transparency.
4. **Relational Integrity**: Every `/schedules` slot must reference an existing `/subjects/{subjectId}` document on create and update; every `/cash_records` entry must reference an existing `/students/{studentId}` document.
5. **Temporal Integrity & Immutability**: `createdAt` and `updatedAt` must match `request.time` on creation; `createdAt`, `uid`, and creator IDs are immutable after creation.
6. **Strict Schema Boundaries**: Every write enforces `keys().hasAll(...)` and `keys().hasOnly(...)` on create, `diff(existing()).affectedKeys().hasOnly(...)` on update, and strict `.size()` / regex bounds on all string and ID fields.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Role Self-Escalation on Create**: Student creates `/users/{uid}` with `role: 'bendahara'`.
2. **Role Self-Escalation on Update**: Student updates `/users/{uid}` changing `role` from `'siswa'` to `'admin'`.
3. **PII Cross-Read**: Student A reads `/users/{studentB}/private/info`.
4. **Shadow Field Injection**: Bendahara creates `/cash_records/{id}` with extra ghost field `isVerified: true`.
5. **Client Timestamp Forgery**: Admin creates `/activities/{id}` with backdated `createdAt: Timestamp(2020-01-01)`.
6. **Orphaned Cash Record**: Bendahara creates `/cash_records/{id}` pointing to nonexistent `studentId: 'ghost-999'`.
7. **Orphaned Schedule Slot**: Admin creates `/schedules/{id}` pointing to nonexistent `subjectId: 'fake-subj'`.
8. **Unauthorized Kas Checklist Toggle**: Regular student updates `/cash_records/{id}` setting `week1: true`.
9. **Unauthorized Expense Creation**: Regular student creates `/cash_expenses/{id}`.
10. **ID Poisoning**: User attempts to write document with 500-character ID or invalid characters `../admin`.
11. **Unverified Email Bypass**: Token with `email: 'keyoy238@gmail.com'` and `email_verified: false` attempts admin write.
12. **Blanket User List Scraping**: Regular student attempts `list` on `/users`.
