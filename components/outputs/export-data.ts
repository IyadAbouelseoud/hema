import { fileBundle } from "@/lib/crypto/canonical";
import { appendEntry } from "@/lib/crypto/chain";
import { fingerprint } from "@/lib/crypto/hash";
import type { Analysis, AuditEntry, CaseFile, RouteId } from "@/lib/types";

export async function makeFileSnapshot(caseFile: CaseFile, analysis: Analysis) {
  const confirmed = caseFile.events.filter((event) => event.confirmedByUser);
  const bundle = fileBundle({ ...caseFile, events: confirmed }, analysis);
  let entries: AuditEntry[] = [];
  // The trainee store has no audit history yet. Hash the present facts at export time.
  for (const event of confirmed) {
    entries = await appendEntry(entries, {
      at: analysis.generatedAt,
      actor: caseFile.traineeAlias,
      role: "trainee",
      action: "snapshot_confirmed_fact",
      refId: event.id,
      payload: event,
    });
  }
  const head = entries.at(-1)?.hash;
  return { bundle, entries, head };
}

export async function makeFileExport(snapshot: Awaited<ReturnType<typeof makeFileSnapshot>>, routes: RouteId[]) {
  const payload = { ...snapshot.bundle, routes, auditHead: snapshot.head ?? null };
  return { fingerprint: await fingerprint(payload), payload };
}

export function downloadJson(name: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
