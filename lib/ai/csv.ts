import Papa from "papaparse";
import type { FactEvent } from "@/lib/types";

type StatementRow = { date?: string; kind?: string; amount?: string };

export function parseStatementCsv(csv: string, attachmentId?: string): FactEvent[] {
  const parsed = Papa.parse<StatementRow>(csv, { header: true, skipEmptyLines: "greedy" });
  if (parsed.errors.length) throw new Error("Invalid statement CSV");

  return parsed.data.map((row, index) => {
    const { kind } = row;
    const date = row.date?.trim() ?? "";
    const amount = Number(row.amount);
    if (
      (kind !== "salary_deposit" && kind !== "atm_withdrawal") ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      new Date(date).toJSON()?.slice(0, 10) !== date ||
      !Number.isFinite(amount) || amount <= 0
    ) throw new Error(`Invalid statement row ${index + 2}`);

    return {
      id: globalThis.crypto.randomUUID(), kind, date, month: date.slice(0, 7), amount,
      method: kind === "salary_deposit" ? "transfer" : "cash",
      source: { type: "bank_statement", evidence: "documented", attachmentIds: attachmentId ? [attachmentId] : [] },
      confirmedByUser: false,
    };
  });
}
