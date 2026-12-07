import { redirect } from "next/navigation";

export default function Page() {
  redirect("/trainee/messages?tab=requests");
}
