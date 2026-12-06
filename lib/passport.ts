// Builds the licence passport from the store, the connected sources and the two-year coverage rule.
import type { LicenceApplication, MonthlyReport, Placement, Task, Trainee } from "@/lib/domain/types";
import { OFFICES, PLANS } from "@/lib/data/seed";
import { coverageSummary, licencePassport } from "@/lib/domain/rules";
import { passportContext } from "@/lib/integrations";

export function passportFor(t: Trainee, s: { reports: MonthlyReport[]; tasks: Task[]; placements: Placement[]; licenceApps?: LicenceApplication[] }, now: Date) {
  const plan = PLANS.find((p) => p.id === t.planId);
  const office = OFFICES.find((o) => o.id === t.officeId);
  const reports = s.reports.filter((r) => r.traineeId === t.id);
  const coverage = plan && office ? coverageSummary(t, plan, office, s.placements, s.tasks.filter((k) => k.traineeId === t.id), reports) : undefined;
  return licencePassport(t, { reports, now, ...passportContext(t, s.licenceApps), coverage });
}
