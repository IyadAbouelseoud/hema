import Link from "next/link";

// Owner: M2 (landing). Placeholder until M2 replaces it.
const NAV = [
  ["/case/sara-demo", "ابدأ ملف سارة التجريبي"],
  ["/case/new", "ملف جديد"],
  ["/verify", "التحقق من البصمة"],
  ["/tests", "لوحة التحقق"],
  ["/vision", "رؤية مستقبلية"],
];

export default function Home() {
  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-4xl font-bold">إنصاف</h1>
      <p className="mt-2 text-stone-600">ملف وقائع يملكه المتدرب: الأجر المسجّل مقابل المودَع والمُرجَع والمتبقي، مع مصدر كل رقم.</p>
      <ul className="mt-8 grid gap-3">
        {NAV.map(([href, label]) => (
          <li key={href}><Link className="block rounded-lg border bg-white p-4 hover:bg-stone-100" href={href}>{label}</Link></li>
        ))}
      </ul>
    </main>
  );
}
