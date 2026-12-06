// One adapter per connected source. Each has the shape a real API client would have; today they read seed data.
// Pages never import seed records for these facts directly: they ask the adapter, so a live API can replace it here.
import type { Trainee } from "@/lib/domain/types";
import type { NajizSessionRecord } from "@/lib/domain/rules";
import { NAJIZ_SESSIONS } from "@/lib/data/seed";

/** Najiz: court session records (minimum fields: reference, date, court, registered attendees). */
export const najiz = {
  records: (): NajizSessionRecord[] => NAJIZ_SESSIONS,
  find: (ref: string) => NAJIZ_SESSIONS.find((r) => r.ref === ref.trim().toUpperCase()),
  /** Sessions where the trainee is registered by name in a given month ("YYYY-MM"). */
  sessionsFor: (traineeId: string, month: string) =>
    NAJIZ_SESSIONS.filter((r) => r.date.startsWith(month) && r.attendees.some((a) => a.traineeId === traineeId)),
};

/** Qiwa: a documented employment contract between the trainee and the office. */
export const qiwa = { contractActive: (t: Trainee) => Boolean(t.officeId && t.startDate) };

/** GOSI: an active social insurance subscription. */
export const gosi = { active: (t: Trainee) => Boolean(t.officeId && t.startDate) };

/** Ministry of Justice: criminal record certificate requested at licensing. */
export const moj = { criminalRecordIssued: (t: Trainee) => t.stage !== "graduate" };

/** Everything the licence passport needs from external sources, in one call. */
export const passportContext = (t: Trainee) => ({
  contractInQiwa: qiwa.contractActive(t),
  gosiActive: gosi.active(t),
  criminalRecordDone: moj.criminalRecordIssued(t),
});
