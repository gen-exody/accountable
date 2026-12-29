import { Building2, Handshake, LayoutDashboard, SquareKanban, Users } from "lucide-react";
import { NavLink, Outlet, ScrollRestoration } from "react-router";
import { Toaster } from "@/components/ui/sonner";

const SECTIONS = [
  { to: "/", label: "Dashboard", Icon: LayoutDashboard },
  { to: "/organizations", label: "Organizations", Icon: Building2 },
  { to: "/contacts", label: "Contacts", Icon: Users },
  { to: "/deals", label: "Deals", Icon: Handshake },
  { to: "/pipeline", label: "Pipeline", Icon: SquareKanban },
];

/** The sidebar, the space each page appears in, and the short messages after a save. */
export function AppShell() {
  return (
    <div className="grid min-h-screen grid-cols-[96px_minmax(0,1fr)]">
      <header className="sticky top-0 flex h-screen flex-col gap-[22px] bg-ink px-[9px] py-[18px] text-mist">
        <p className="pt-2 pb-0.5 text-center text-[13px] font-bold tracking-[-0.02em] text-white">Accountable</p>
        <nav aria-label="Sections" className="grid gap-1.5">
          {SECTIONS.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className="grid justify-items-center gap-[5px] rounded-[12px] pt-2.5 pb-[9px] text-[11.5px] font-medium transition-colors hover:text-white aria-[current=page]:bg-green aria-[current=page]:font-semibold aria-[current=page]:text-ink"
            >
              <Icon aria-hidden className="size-5" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </header>
      <Outlet />
      <Toaster />
      <ScrollRestoration />
    </div>
  );
}
