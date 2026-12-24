import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { LogOut } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import {
  useAllMembers,
  useAllTodayCompletions,
  useCurrentUser,
  useArchivedHabits,
  useHabits,
  useUsers,
  useWeeklyUserCompletions,
} from "@/hooks/use-habits";
import Sidebar, { MobileNav, type NavItem } from "@/components/sidebar";
import OverallProgressCard from "@/components/overall-progress-card";
import HabitCard from "@/components/habit-card";
import CreateHabitDialog from "@/components/create-habit-dialog";
import HabitDetailDialog from "@/components/habit-detail-dialog";
import ShareHabitModal from "@/components/share-habit-modal";
import ArchivedHabits from "@/components/archived-habits";
import FloatingActionButton from "@/components/floating-action-button";
import Avatar from "@/components/avatar";
import { getWeekProgress } from "@/lib/dates";
import type { User } from "@/types/odata";

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function DashboardPage() {
  const { username, setUsername } = useAuth();
  const queryClient = useQueryClient();

  const { data: currentUser } = useCurrentUser();
  const { data: habits, isLoading, error } = useHabits();
  const { data: archivedHabits } = useArchivedHabits();
  const { data: allMembers } = useAllMembers();
  const { data: allTodayCompletions } = useAllTodayCompletions();
  const { data: users } = useUsers();
  const { data: weeklyCompletions } = useWeeklyUserCompletions();

  const [showCreate, setShowCreate] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [detailHabitId, setDetailHabitId] = useState<string | null>(null);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const detailHabit = habits?.find((h) => h.ID === detailHabitId) ?? null;
  const userMap = useMemo(
    () => new Map(users?.map((u) => [u.ID, u]) ?? []),
    [users],
  );
  const completedHabitIds = useMemo(() => {
    if (!allTodayCompletions || !currentUser) return new Set<string>();
    const set = new Set<string>();
    for (const c of allTodayCompletions) {
      if (c.user_ID === currentUser.ID) set.add(c.habit_ID);
    }
    return set;
  }, [allTodayCompletions, currentUser]);

  const completionsByHabit = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const c of allTodayCompletions ?? []) {
      let set = map.get(c.habit_ID);
      if (!set) {
        set = new Set();
        map.set(c.habit_ID, set);
      }
      set.add(c.user_ID);
    }
    return map;
  }, [allTodayCompletions]);

  const membersByHabit = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const m of allMembers ?? []) {
      let arr = map.get(m.habit_ID);
      if (!arr) {
        arr = [];
        map.set(m.habit_ID, arr);
      }
      arr.push(m.user_ID);
    }
    return map;
  }, [allMembers]);

  const networkUsers = useMemo<User[]>(() => {
    if (!allMembers || !currentUser) return [];
    const uniqueIds = new Set<string>();
    for (const m of allMembers) {
      if (m.user_ID !== currentUser.ID) uniqueIds.add(m.user_ID);
    }
    return Array.from(uniqueIds)
      .map((id) => userMap.get(id))
      .filter((u): u is User => !!u);
  }, [allMembers, currentUser, userMap]);

  const weeklyPercentage = useMemo(() => {
    if (!weeklyCompletions || !habits || habits.length === 0) return 0;
    const { daysElapsed } = getWeekProgress();
    const maxCompletions = habits.length * daysElapsed;
    if (maxCompletions === 0) return 0;
    return Math.min((weeklyCompletions.length / maxCompletions) * 100, 100);
  }, [weeklyCompletions, habits]);

  const handleLogout = () => {
    queryClient.clear();
    setUsername("");
  };

  const navigate = useNavigate();
  const openShareRequested = (
    useLocation().state as { openShare?: boolean } | null
  )?.openShare;

  // "Share Habit" in the sidebar of another page lands here and opens the modal.
  useEffect(() => {
    if (openShareRequested && habits && habits.length > 0) {
      setShowShare(true);
      navigate("/", { replace: true, state: null });
    }
  }, [openShareRequested, habits, navigate]);

  const handleNav = (item: NavItem) => {
    if (item === "share" && habits && habits.length > 0) setShowShare(true);
    if (item === "analytics") navigate("/analytics");
    if (item === "settings") navigate("/settings");
  };

  const firstName = currentUser?.name?.split(" ")[0] ?? username;

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar active="dashboard" onNavigate={handleNav} />

      <main className="flex-1 lg:ml-[250px]">
        {/* Header */}
        <header className="sticky top-0 z-20 bg-background/80 backdrop-blur-md">
          <div className="flex items-center justify-between px-6 py-5 lg:px-10 lg:py-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground lg:text-[32px]">
                {getGreeting()}, {firstName}!
              </h1>
              <p className="mt-1 text-sm text-muted-foreground lg:text-base">
                Keep going. You're doing great! 💪
              </p>
            </div>
            <div className="relative">
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-2.5 rounded-2xl p-1.5 transition-colors hover:bg-accent"
              >
                <Avatar
                  name={currentUser?.name ?? username}
                  size="md"
                />
                <span className="hidden text-sm font-medium text-foreground sm:block">
                  {currentUser?.name ?? username}
                </span>
              </button>
              {showProfileMenu && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowProfileMenu(false)}
                  />
                  <div className="absolute right-0 top-full z-20 mt-2 w-48 rounded-2xl bg-card p-2 shadow-lg ring-1 ring-border">
                    <div className="px-3 py-2 text-sm text-muted-foreground border-b border-border mb-1">
                      {currentUser?.email ?? `${username}@example.com`}
                    </div>
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-destructive hover:bg-destructive/5 transition-colors"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="px-6 pb-28 lg:px-10 lg:pb-28">
          {/* Overall Progress */}
          {habits && habits.length > 0 && (
            <OverallProgressCard
              weeklyPercentage={weeklyPercentage}
              networkUsers={networkUsers}
              onShareClick={() => setShowShare(true)}
            />
          )}

          {/* Shared Habits Section */}
          <section>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-semibold tracking-tight text-foreground lg:text-2xl">
                Your Shared Habits
              </h2>
            </div>

            {isLoading && (
              <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-28 animate-pulse rounded-3xl bg-card"
                  />
                ))}
              </div>
            )}

            {error && (
              <div className="rounded-3xl bg-destructive/5 p-6 text-center text-sm text-destructive ring-1 ring-destructive/20">
                {error.message}
              </div>
            )}

            {!isLoading && !error && (!habits || habits.length === 0) && (
              <div className="rounded-3xl bg-card p-10 text-center ring-1 ring-dashed ring-border">
                <p className="text-muted-foreground mb-4">
                  No habits yet. Create one to get started.
                </p>
                <button
                  onClick={() => setShowCreate(true)}
                  className="inline-flex items-center gap-2 rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:bg-primary/90 transition-colors"
                >
                  Create your first habit
                </button>
              </div>
            )}

            {habits && habits.length > 0 && (
              <div className="space-y-4">
                {habits.map((habit) => {
                  const memberUserIds = membersByHabit.get(habit.ID) ?? [];
                  const habitCompletions = completionsByHabit.get(habit.ID);
                  const participants = memberUserIds.map((uid) => ({
                    user: userMap.get(uid) ?? {
                      ID: uid,
                      name: "Unknown",
                      email: "",
                    },
                    completedToday: habitCompletions?.has(uid) ?? false,
                    isCurrentUser: uid === currentUser?.ID,
                  }));
                  // Put current user first
                  participants.sort((a, b) =>
                    a.isCurrentUser ? -1 : b.isCurrentUser ? 1 : 0,
                  );

                  return (
                    <HabitCard
                      key={habit.ID}
                      habit={habit}
                      participants={participants}
                      currentUserCompleted={completedHabitIds.has(habit.ID)}
                      onOpenDetail={() => setDetailHabitId(habit.ID)}
                    />
                  );
                })}
              </div>
            )}

            <ArchivedHabits
              habits={archivedHabits ?? []}
              currentUserId={currentUser?.ID}
            />
          </section>
        </div>
      </main>

      <FloatingActionButton onClick={() => setShowCreate(true)} />
      <MobileNav active="dashboard" onNavigate={handleNav} />

      <CreateHabitDialog
        open={showCreate}
        onClose={() => setShowCreate(false)}
      />

      {showShare && habits && (
        <ShareHabitModal
          habits={habits}
          onClose={() => setShowShare(false)}
        />
      )}

      {detailHabit && (
        <HabitDetailDialog
          habit={detailHabit}
          onClose={() => setDetailHabitId(null)}
        />
      )}
    </div>
  );
}
