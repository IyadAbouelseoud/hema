import { FALLBACK } from "@/lib/ai/fallback";

export function downloadDemoReceipt() {
  const sample = FALLBACK["receipt-nov.png"];
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 460;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#fbfaf6";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#12372a";
  ctx.fillRect(0, 0, canvas.width, 12);
  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.font = "bold 40px Arial";
  ctx.fillText("إيصال تحويل صادر", 660, 90);
  ctx.font = "26px Arial";
  ctx.fillText("نموذج افتراضي · إنصاف", 660, 144);
  ctx.strokeStyle = "#d6d1c4";
  ctx.beginPath();
  ctx.moveTo(60, 180);
  ctx.lineTo(660, 180);
  ctx.stroke();
  ctx.font = "28px Arial";
  ctx.fillText(`المبلغ: ${sample.amount?.toLocaleString("en-US")} ريال سعودي`, 660, 240);
  ctx.fillText(`التاريخ: ${sample.date}`, 660, 294);
  ctx.fillText(`المستلم: ${sample.counterpartyLabel}`, 660, 348);
  ctx.font = "22px Arial";
  ctx.fillText("مستند معدّ للعرض التجريبي", 660, 413);
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = "receipt-nov.png";
  link.click();
}
