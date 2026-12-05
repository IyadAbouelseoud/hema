import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { parseStatementCsv } from "@/lib/ai/csv";

it("imports the fictional statement as distinct unconfirmed drafts", () => {
  const csv = readFileSync(new URL("../public/demo-docs/statement.csv", import.meta.url), "utf8");
  const events = parseStatementCsv(csv, "example-statement");
  expect(events.map(({ kind, date, amount }) => [kind, date, amount])).toEqual([
    ["salary_deposit", "2026-10-27", 4000],
    ["atm_withdrawal", "2026-10-28", 3000],
    ["salary_deposit", "2026-11-27", 4000],
  ]);
  expect(new Set(events.map((event) => event.id)).size).toBe(3);
  for (const event of events) {
    expect(event.confirmedByUser).toBe(false);
    expect(event.source.attachmentIds).toEqual(["example-statement"]);
  }
});

it("rejects an impossible date instead of normalizing it", () => {
  expect(() => parseStatementCsv("date,kind,amount\n2026-02-30,salary_deposit,4000")).toThrow("Invalid statement row 2");
});
