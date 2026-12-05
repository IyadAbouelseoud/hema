"use client";

import { useRef, useState } from "react";
import { Button, Clause, Field, NumberValue, Sheet } from "@/components/ui";
import { attendanceMinutes } from "@/lib/engine";
import { useCaseStore } from "@/lib/store";
import type { AttendanceRecord, CaseFile, FactEvent } from "@/lib/types";
import { confirmed, geoLabels, signoffLabels, statement } from "./events";
import { dateKey } from "./shell";

// A fictional geofence centre. The browser's coordinates are used only in this callback.
const office = { latitude: 21.55, longitude: 39.17, radiusMetres: 200 };
function locate(position: GeolocationPosition): AttendanceRecord["geo"] {
  const radians = Math.PI / 180;
  const { latitude, longitude } = position.coords;
  const a = Math.sin((latitude - office.latitude) * radians / 2) ** 2
    + Math.cos(latitude * radians) * Math.cos(office.latitude * radians)
    * Math.sin((longitude - office.longitude) * radians / 2) ** 2;
  const metres = 12_742_000 * Math.asin(Math.sqrt(Math.min(1, a)));
  return metres <= office.radiusMetres ? "inside" : "outside";
}

const clock = new Intl.DateTimeFormat("ar-SA-u-nu-latn", { timeZone: "Asia/Riyadh", hour: "numeric", minute: "2-digit" });
const outOfPlan = "outside";

export function Attendance({ c, today }: { c: CaseFile; today: string }) {
  const events = confirmed(c);
  const attendance = events.find((e) => e.date === today && e.attendance)
    ?? events.findLast((e) => e.attendance && !e.attendance.checkOut);
  const report = events.find((e) => e.date === attendance?.date && e.report)?.report;
  const [locating, setLocating] = useState(false);
  const [checkout, setCheckout] = useState<string>();
  const [plan, setPlan] = useState(outOfPlan);
  const [summary, setSummary] = useState("");
  const [hours, setHours] = useState("");
  const locationRequest = useRef(0);
  const store = useCaseStore.getState;

  function saveArrival(geo: AttendanceRecord["geo"]) {
    const now = new Date();
    const date = dateKey(now);
    const current = store().cases[c.id];
    if (!current || current.events.some((e) => e.attendance && (e.date === date || !e.attendance.checkOut))) return;
    store().addEvent(c.id, {
      id: `att-${date}`, kind: "attendance", date,
      attendance: { checkIn: now.toISOString(), geo },
      source: statement("attendance_log"), confirmedByUser: true,
    });
  }

  function checkLocation() {
    if (!navigator.geolocation) { saveArrival("unavailable"); return; }
    const request = ++locationRequest.current;
    setLocating(true);
    function finish(geo: AttendanceRecord["geo"]) {
      if (request !== locationRequest.current) return;
      setLocating(false);
      saveArrival(geo);
    }
    navigator.geolocation.getCurrentPosition(
      (position) => finish(locate(position)), () => finish("unavailable"), { maximumAge: 0, timeout: 10_000 },
    );
  }

  function startReport() {
    if (!attendance?.attendance) return;
    const end = new Date().toISOString();
    setCheckout(end);
    const minutes = attendanceMinutes({ ...attendance, attendance: { ...attendance.attendance, checkOut: end } });
    setHours(String(Number((minutes / 60).toFixed(2))));
  }

  function saveReport() {
    if (!attendance?.attendance || !checkout || !summary.trim() || hours === "") return;
    const planItem = c.trainingPlan[Number(plan)];
    const updated: FactEvent = { ...attendance, attendance: { ...attendance.attendance, checkOut: checkout } };
    store().completeAttendance(c.id, updated, {
      id: `rep-${attendance.date}`, kind: "daily_report", date: attendance.date,
      report: { summaryAr: summary.trim(), hours: Number(hours), inPlan: Boolean(planItem), planItem, signoff: { status: "pending" } },
      source: statement("task_log"), confirmedByUser: true,
    });
  }

  return <Sheet className="grid gap-4 text-[17px]">
    <Clause index={1}>الحضور وتقرير اليوم</Clause>
    <div role="status" className="text-ink-2">{attendance?.attendance ? <>
      الحضور <bdi dir="ltr">{clock.format(new Date(attendance.attendance.checkIn))}</bdi> · {geoLabels[attendance.attendance.geo]} · إقرار ذاتي
    </> : "لم تسجّل حضور اليوم بعد."}</div>
    {!attendance && <>
      <p>لا نحفظ موقعك — نتحقق فقط هل أنت داخل نطاق المكتب</p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={checkLocation} disabled={locating}>{locating ? "جارٍ التحقق من النطاق" : "سجّل حضورك"}</Button>
        <Button variant="text" onClick={() => {
          locationRequest.current += 1;
          setLocating(false);
          saveArrival("manual");
        }}>تسجيل يدوي</Button>
      </div>
    </>}
    {attendance?.attendance && !attendance.attendance.checkOut && !checkout &&
      <Button className="justify-self-start" onClick={startReport}>سجّل انصرافك وتقرير اليوم</Button>}
    {attendance?.attendance && !attendance.attendance.checkOut && checkout &&
      <form className="grid max-w-xl gap-4" onSubmit={(e) => { e.preventDefault(); saveReport(); }}>
        <p>وقت الانصراف <bdi dir="ltr">{clock.format(new Date(checkout))}</bdi></p>
        <Field id="day-plan" label="بند خطة التدريب">{(attrs) => <select {...attrs} className="field-input" value={plan} onChange={(e) => setPlan(e.target.value)}>
          <option value={outOfPlan}>خارج الخطة</option>
          {c.trainingPlan.map((item, index) => <option key={item} value={index}>{item}</option>)}
        </select>}</Field>
        <Field id="day-summary" label="ما الذي عملت عليه؟" hint={<>اكتب من <NumberValue value={1} /> إلى <NumberValue value={3} /> أسطر.</>}>{(attrs) =>
          <textarea {...attrs} className="field-input" rows={3} maxLength={420} required value={summary} onChange={(e) => setSummary(e.target.value)} />}</Field>
        <Field id="day-hours" label="ساعات التقرير" hint="مصدر الرقم — وقت الحضور والانصراف. يمكنك تعديل الساعات.">{(attrs) =>
          <input {...attrs} type="number" className="field-input text-start" dir="ltr" min={0} max={24} step="0.01" required value={hours} onChange={(e) => setHours(e.target.value)} />}</Field>
        <Button type="submit" className="justify-self-start" disabled={!summary.trim()}>تأكيد الانصراف والتقرير</Button>
      </form>}
    {report && <p role="status">{signoffLabels[report.signoff.status]}</p>}
    {attendance?.attendance?.checkOut && <p>الانصراف <bdi dir="ltr">{clock.format(new Date(attendance.attendance.checkOut))}</bdi></p>}
  </Sheet>;
}
