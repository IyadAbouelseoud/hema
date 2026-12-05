import { Icon, Sheet } from "@/components/ui";
import { LEGAL_DISCLAIMER_AR } from "@/lib/legal/refs";
import { NO_PROTECTION_NOTE_AR, ROUTES } from "@/lib/routing";
import type { RouteId } from "@/lib/types";

export function RoutingChooser({ routes, selected, markedFraud, onMarkFraud, onSelect }: {
  routes: RouteId[];
  selected: RouteId[];
  markedFraud: boolean;
  onMarkFraud: (value: boolean) => void;
  onSelect: (route: RouteId, value: boolean) => void;
}) {
  return (
    <Sheet aria-labelledby="routing-title" className="no-print">
      <h2 id="routing-title" className="text-xl font-semibold">جهة الإحالة</h2>
      <p className="mt-1 text-ink-2">اختر ما تريد طباعته في الملف. لن يُرسل شيء لأي جهة دون قرارك.</p>
      <label className="my-3 flex min-h-11 cursor-pointer items-center gap-3 rounded-control border border-rule px-3">
        <input className="size-5 shrink-0" type="checkbox" checked={markedFraud} onChange={(event) => onMarkFraud(event.target.checked)} />
        أودّ الإشارة إلى اشتباه بتزوير أو احتيال
      </label>
      <fieldset className="grid gap-1">
        <legend className="mb-2 font-semibold">الجهات المقترحة</legend>
        {!routes.length && <p className="text-ink-2">لا توجد جهة مقترحة بحسب الوقائع الحالية.</p>}
        {routes.map((route) => (
          <label key={route} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-control px-2 py-2 hover:bg-paper">
            <input className="mt-1 size-5 shrink-0" type="checkbox" checked={selected.includes(route)} onChange={(event) => onSelect(route, event.target.checked)} />
            <span>{ROUTES[route].nameAr}<small className="block text-sm text-ink-2">{ROUTES[route].whenAr}{route === "LABOR_CLAIM" && <> · {LEGAL_DISCLAIMER_AR}</>}</small></span>
          </label>
        ))}
      </fieldset>
      <p className="mt-3 flex items-start gap-2 border-t border-rule pt-3 text-sm text-ink-2"><Icon name="info" />{NO_PROTECTION_NOTE_AR} · {LEGAL_DISCLAIMER_AR}</p>
    </Sheet>
  );
}
