// Who owes the next move on a thread. Pure: no React, no clock.
import type { Message, Role, Thread } from "@/lib/domain/types";

export const threadMessages = (t: Thread, all: Message[]) => all.filter((m) => m.threadId === t.id).sort((a, b) => a.at.localeCompare(b.at));

/** The trainee or the office owes a reply: the thread is open and they have not written since the authority last wrote. */
export function awaitingParty(t: Thread, all: Message[], role: "trainee" | "office") {
  if (t.status === "closed" || !t.parties.includes(role)) return false;
  const msgs = threadMessages(t, all);
  const lastAuth = msgs.filter((m) => m.role === "authority").at(-1);
  if (!lastAuth) return false;
  return !msgs.some((m) => m.role === role && m.at > lastAuth.at);
}

/** The authority owes a decision: someone answered after its last message and no decision closes the thread. */
export function awaitingAuthority(t: Thread, all: Message[]) {
  if (t.status === "closed") return false;
  const msgs = threadMessages(t, all);
  const lastAuth = msgs.filter((m) => m.role === "authority").at(-1);
  return msgs.some((m) => m.role !== "authority" && (!lastAuth || m.at > lastAuth.at));
}

export const awaiting = (t: Thread, all: Message[], role: Role) =>
  role === "authority" ? awaitingAuthority(t, all) : role === "inspector" ? false : awaitingParty(t, all, role);
