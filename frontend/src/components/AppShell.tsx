import { Building2, Handshake, LayoutDashboard, Moon, SquareKanban, Sun, Users } from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet, ScrollRestoration } from "react-router";
import { Toaster } from "@/components/ui/sonner";
import { currentMode, switchMode } from "@/lib/mode";
import { cn } from "@/lib/utils";

const SECTIONS = [
  { to: "/", label: "Dashboard", Icon: LayoutDashboard },
  { to: "/organizations", label: "Organizations", Icon: Building2 },
  { to: "/contacts", label: "Contacts", Icon: Users },
  { to: "/deals", label: "Deals", Icon: Handshake },
  { to: "/pipeline", label: "Pipeline", Icon: SquareKanban },
];

/** The style the sections and the mode's button share. */
const SIDEBAR_ITEM =
  "grid justify-items-center gap-[5px] rounded-[12px] pt-2.5 pb-[9px] text-[11.5px] font-medium transition-colors hover:text-white";

/** The sidebar, the space each page appears in, and the short messages after a save. */
export function AppShell() {
  return (
    <div className="grid min-h-screen grid-cols-[96px_minmax(0,1fr)]">
      <header className="sticky top-0 flex h-screen flex-col gap-[22px] bg-midnight px-[9px] py-[18px] text-mist">
        <p className="pt-2 pb-0.5 text-center text-[13px] font-bold tracking-[-0.02em] text-white">Accountable</p>
        <nav aria-label="Sections" className="grid gap-1.5">
          {SECTIONS.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={cn(
                SIDEBAR_ITEM,
                "aria-[current=page]:bg-green aria-[current=page]:font-semibold aria-[current=page]:text-midnight",
              )}
            >
              <Icon aria-hidden className="size-5" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <ModeButton />
      </header>
      <Outlet />
      <Toaster />
      <ScrollRestoration />
    </div>
  );
}

/** Switches between light and dark mode (A10). It names the mode it switches to. */
function ModeButton() {
  const [mode, setMode] = useState(currentMode);
  const [Icon, label] = mode === "dark" ? [Sun, "Light mode"] : [Moon, "Dark mode"];
  return (
    <button type="button" onClick={() => setMode(switchMode())} className={cn(SIDEBAR_ITEM, "mt-auto")}>
      <Icon aria-hidden className="size-5" />
      <span>{label}</span>
    </button>
  );
}
