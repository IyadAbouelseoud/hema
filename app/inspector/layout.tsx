import { PortalShell } from "@/components/shell/portal-shell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <PortalShell role="inspector">{children}</PortalShell>;
}
