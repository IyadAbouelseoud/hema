import { redirect } from "next/navigation";

export default function Page() {
  redirect("/office/messages?tab=requests");
}
