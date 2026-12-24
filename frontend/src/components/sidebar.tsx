import { Home, Link2, BarChart3, Settings, CalendarCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export type NavItem = "dashboard" | "share" | "analytics" | "settings";

interface SidebarProps {
  active?: NavItem;
  onNavigate?: (item: NavItem) => void;
}

const NAV_ITEMS: { id: NavItem; label: string; icon: typeof Home; enabled: boolean }[] = [
  { id: "dashboard", label: "Dashboard", icon: Home, enabled: true },
  { id: "share", label: "Share Habit", icon: Link2, enabled: true },
  { id: "analytics", label: "Analytics", icon: BarChart3, enabled: true },
  { id: "settings", label: "Settings", icon: Settings, enabled: true },
];

export default function Sidebar({ active = "dashboard", onNavigate }: SidebarProps) {
  return (
    <aside className="fixed left-0 top-0 bottom-0 w-[250px] flex flex-col py-8 px-5 bg-background/60 backdrop-blur-sm z-30 max-lg:hidden">
      <div className="flex items-center gap-2.5 px-3 mb-10">
        <div className="flex items-center justify-center h-9 w-9 rounded-xl bg-primary">
          <CalendarCheck className="h-5 w-5 text-white" />
        </div>
        <span className="text-[22px] font-bold tracking-tight text-foreground">
          Habit<span className="text-primary">Sync</span>
        </span>
      </div>

      <nav className="flex-1 space-y-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === active;
          return (
            <button
              key={item.id}
              onClick={() => item.enabled && onNavigate?.(item.id)}
              disabled={!item.enabled}
              className={cn(
                "flex items-center gap-3 w-full px-4 py-2.5 rounded-xl text-[15px] font-medium transition-all",
                isActive
                  ? "bg-primary text-white shadow-md shadow-primary/25"
                  : item.enabled
                    ? "text-muted-foreground hover:bg-accent hover:text-foreground"
                    : "text-pending cursor-default",
              )}
            >
              <Icon className="h-[18px] w-[18px]" />
              {item.label}
              {!item.enabled && (
                <span className="ml-auto text-[11px] text-pending">Soon</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="mx-3 rounded-2xl bg-secondary/60 px-4 py-5 text-center">
        <p className="text-[13px] font-medium text-muted-foreground leading-relaxed">
          Share. Track.<br />Stay Accountable.
        </p>
      </div>
    </aside>
  );
}

export function MobileNav({
  active = "dashboard",
  onNavigate,
}: SidebarProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-card/90 backdrop-blur-md lg:hidden safe-bottom">
      <div className="flex justify-around px-2 py-2">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === active;
          return (
            <button
              key={item.id}
              onClick={() => item.enabled && onNavigate?.(item.id)}
              disabled={!item.enabled}
              className={cn(
                "flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl transition-colors min-w-[60px]",
                isActive
                  ? "text-primary"
                  : item.enabled
                    ? "text-text-muted"
                    : "text-pending",
              )}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[11px] font-medium">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
