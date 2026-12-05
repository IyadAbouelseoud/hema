"use client";
import { DualDate, NumberValue } from "@/components/ui";
import { ComplaintsTable } from "@/components/console/complaints-table";
import { useNow } from "@/components/console/data";
import { ConsoleTitle } from "@/components/console/shell";
import { usePlatformStore } from "@/lib/platform-store";

// Owner: M5-console. Full complaints register, including decided and closed.
export default function ComplaintsRegister() {
  const now = useNow();
  const complaints = usePlatformStore((s) => s.complaints);
  return (
    <>
      <ConsoleTitle
        docket={[{ label: "القائمة", value: "سجل الشكاوى" }, { label: "التاريخ", value: <DualDate date={now} /> }, { label: "العدد", value: <NumberValue value={complaints.length} /> }]}
        title="سجل الشكاوى"
        lede="كل شكوى تبقى في السجل بتاريخها وقراراتها. لا تُحذف شكوى، ولا تُرفض إلا بمراجِعَين مختلفَين." />
      <ComplaintsTable complaints={complaints} now={now} caption="كل الشكاوى" />
    </>
  );
}
