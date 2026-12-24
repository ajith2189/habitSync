import type { ReactNode } from "react";
import { useNavigate } from "react-router";
import Sidebar, { MobileNav, type NavItem } from "@/components/sidebar";

const ROUTES: Record<NavItem, string> = {
  dashboard: "/",
  share: "/",
  analytics: "/analytics",
  settings: "/settings",
};

/** Sidebar, mobile nav and content area shared by the secondary pages. */
export default function AppShell({
  active,
  title,
  subtitle,
  children,
}: {
  active: NavItem;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const go = (item: NavItem) =>
    navigate(ROUTES[item], item === "share" ? { state: { openShare: true } } : undefined);

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar active={active} onNavigate={go} />
      <main className="flex-1 lg:ml-[250px]">
        <header className="px-6 py-6 lg:px-10 lg:py-8">
          <h1 className="text-2xl font-bold tracking-tight text-foreground lg:text-[32px]">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-sm text-muted-foreground lg:text-base">
              {subtitle}
            </p>
          )}
        </header>
        <div className="px-6 pb-28 lg:px-10">{children}</div>
      </main>
      <MobileNav active={active} onNavigate={go} />
    </div>
  );
}
