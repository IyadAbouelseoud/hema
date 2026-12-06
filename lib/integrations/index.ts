// One adapter per connected source. Each has the shape a real API client would have; today they read seed data.
// Pages never import seed records for these facts directly: they ask the adapter, so a live API can replace it here.
import type { LicenceApplication, Trainee } from "@/lib/domain/types";
import type { NajizSessionRecord } from "@/lib/domain/rules";
import { NAJIZ_SESSIONS, NAJIZ_UPCOMING } from "@/lib/data/seed";

/** Najiz: court session records (minimum fields: reference, date, court, registered attendees). */
export const najiz = {
  records: (): NajizSessionRecord[] => NAJIZ_SESSIONS,
  find: (ref: string) => NAJIZ_SESSIONS.find((r) => r.ref === ref.trim().toUpperCase()),
  /** Sessions where the trainee is registered by name in a given month ("YYYY-MM"). */
  sessionsFor: (traineeId: string, month: string) =>
    NAJIZ_SESSIONS.filter((r) => r.date.startsWith(month) && r.attendees.some((a) => a.traineeId === traineeId)),
  /** Hearings scheduled from `today` on, where the trainee is registered to attend with the office. */
  upcoming: (traineeId: string, today: string) =>
    NAJIZ_UPCOMING.filter((h) => h.traineeId === traineeId && h.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
};

/** Qiwa: a documented employment contract between the trainee and the office. */
export const qiwa = {
  contractActive: (t: Trainee) => Boolean(t.officeId && t.startDate),
  contractRef: (t: Trainee) => `QW-${(t.startDate ?? "").replace(/-/g, "").slice(0, 6)}-${t.id.slice(1).padStart(4, "0")}`,
};

/** GOSI: an active social insurance subscription. */
export const gosi = { active: (t: Trainee) => Boolean(t.officeId && t.startDate) };

/** Ministry of Justice: criminal record certificate, issued on request at licensing. */
export const moj = {
  criminalRecordIssued: (t: Trainee, apps: LicenceApplication[] = []) => apps.some((a) => a.traineeId === t.id && !!a.criminalRecordRef),
};

/** Everything the licence passport needs from external sources, in one call. */
export const passportContext = (t: Trainee, apps: LicenceApplication[] = []) => ({
  contractInQiwa: qiwa.contractActive(t),
  gosiActive: gosi.active(t),
  criminalRecordDone: moj.criminalRecordIssued(t, apps),
});

/** Request log lines shown when the platform checks a source live. Latency is what the adapter measured. */
export interface SourceCall { source: string; request: string; result: string; ok: boolean; ms: number }
