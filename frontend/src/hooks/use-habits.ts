import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import { getTodayDate, getWeekProgress } from "@/lib/dates";
import type {
  Completion,
  Habit,
  HabitMember,
  HabitStats,
  Invitation,
  ODataResponse,
  User,
} from "@/types/odata";

export const PARTNER_REFRESH_MS = 15_000;

export function useCurrentUser() {
  const { api, username } = useAuth();
  return useQuery({
    queryKey: ["currentUser", username],
    queryFn: () =>
      api.get<ODataResponse<User>>(
        `/Users?$filter=email eq '${username}@example.com'`,
      ),
    enabled: !!username,
    select: (data) => data.value[0] ?? null,
  });
}

export function useHabits() {
  const { api, username } = useAuth();
  return useQuery({
    queryKey: ["habits", username],
    queryFn: () => api.get<ODataResponse<Habit>>("/Habits"),
    enabled: !!username,
    refetchInterval: PARTNER_REFRESH_MS,
    select: (data) => data.value.filter((h) => !h.archived),
  });
}

export function useArchivedHabits() {
  const { api, username } = useAuth();
  return useQuery({
    queryKey: ["habits", username],
    queryFn: () => api.get<ODataResponse<Habit>>("/Habits"),
    enabled: !!username,
    refetchInterval: PARTNER_REFRESH_MS,
    select: (data) => data.value.filter((h) => h.archived),
  });
}

export function useHabitStats(habitId: string) {
  const { api, username } = useAuth();
  return useQuery({
    queryKey: ["habitStats", habitId, username],
    queryFn: () => api.post<HabitStats>("/getHabitStats", { habit_ID: habitId }),
    enabled: !!username && !!habitId,
  });
}

export function useTodayCompletions() {
  const { api, username } = useAuth();
  const { data: user } = useCurrentUser();
  const today = getTodayDate();

  return useQuery({
    queryKey: ["completions", "today", username],
    queryFn: () =>
      api.get<ODataResponse<Completion>>(
        `/Completions?$filter=date eq ${today} and user_ID eq ${user!.ID}`,
      ),
    enabled: !!username && !!user,
    select: (data) => {
      const set = new Set<string>();
      for (const c of data.value) set.add(c.habit_ID);
      return set;
    },
  });
}

export function useAllTodayCompletions() {
  const { api, username } = useAuth();
  const today = getTodayDate();

  return useQuery({
    queryKey: ["allCompletions", "today", username],
    queryFn: () =>
      api.get<ODataResponse<Completion>>(
        `/Completions?$filter=date eq ${today}`,
      ),
    enabled: !!username,
    refetchInterval: PARTNER_REFRESH_MS,
    select: (data) => data.value,
  });
}

export function useCompletionHistory() {
  const { api, username } = useAuth();
  return useQuery({
    queryKey: ["completionHistory", username],
    queryFn: () =>
      api.get<ODataResponse<Completion>>(
        "/Completions?$select=habit_ID,user_ID,date",
      ),
    enabled: !!username,
    refetchInterval: PARTNER_REFRESH_MS,
    select: (data) => data.value,
  });
}

export function useAllMembers() {
  const { api, username } = useAuth();
  return useQuery({
    queryKey: ["allMembers", username],
    queryFn: () => api.get<ODataResponse<HabitMember>>("/HabitMembers"),
    enabled: !!username,
    refetchInterval: PARTNER_REFRESH_MS,
    select: (data) => data.value,
  });
}

export function useWeeklyUserCompletions() {
  const { api, username } = useAuth();
  const { data: user } = useCurrentUser();

  const { startDate, endDate } = getWeekProgress();

  return useQuery({
    queryKey: ["weekCompletions", username, startDate],
    queryFn: () =>
      api.get<ODataResponse<Completion>>(
        `/Completions?$filter=user_ID eq ${user!.ID} and date ge ${startDate} and date le ${endDate}`,
      ),
    enabled: !!username && !!user,
    select: (data) => data.value,
  });
}

export function useToggleCompletion() {
  const { api } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (habitId: string) =>
      api.post<{ value: string }>("/habitCompletion", { habit_ID: habitId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["habits"] });
      queryClient.invalidateQueries({ queryKey: ["habitStats"] });
      queryClient.invalidateQueries({ queryKey: ["completions"] });
      queryClient.invalidateQueries({ queryKey: ["allCompletions"] });
      queryClient.invalidateQueries({ queryKey: ["completionHistory"] });
      queryClient.invalidateQueries({ queryKey: ["weekCompletions"] });
    },
  });
}

export function useCreateHabit() {
  const { api } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      name: string;
      description?: string;
      targetDays?: number;
    }) =>
      api.post<Habit>("/Habits", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["habits"] });
    },
  });
}

export function useUpdateHabit() {
  const { api } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Partial<
        Pick<Habit, "name" | "description" | "archived" | "targetDays">
      >;
    }) => api.patch<Habit>(`/Habits(${id})`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["habits"] });
    },
  });
}

export function useDeleteHabit() {
  const { api } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete(`/Habits(${id})`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["habits"] });
      queryClient.invalidateQueries({ queryKey: ["habitStats"] });
      queryClient.invalidateQueries({ queryKey: ["completions"] });
      queryClient.invalidateQueries({ queryKey: ["completionHistory"] });
      queryClient.invalidateQueries({ queryKey: ["allCompletions"] });
      queryClient.invalidateQueries({ queryKey: ["allMembers"] });
    },
  });
}

export function useRemoveMember() {
  const { api } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (membershipId: string) =>
      api.delete(`/HabitMembers(${membershipId})`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["habits"] });
      queryClient.invalidateQueries({ queryKey: ["habitMembers"] });
      queryClient.invalidateQueries({ queryKey: ["allMembers"] });
      queryClient.invalidateQueries({ queryKey: ["habitStats"] });
      queryClient.invalidateQueries({ queryKey: ["completionHistory"] });
      queryClient.invalidateQueries({ queryKey: ["allCompletions"] });
    },
  });
}

export function useHabitMembers(habitId: string | undefined) {
  const { api, username } = useAuth();
  return useQuery({
    queryKey: ["habitMembers", habitId, username],
    queryFn: () =>
      api.get<ODataResponse<HabitMember>>(
        `/HabitMembers?$filter=habit_ID eq ${habitId}`,
      ),
    enabled: !!username && !!habitId,
    select: (data) => data.value,
  });
}

export function useCreateInvitation() {
  const { api } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (habitId: string) =>
      api.post<Invitation>("/Invitations", { habit_ID: habitId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invitations"] });
    },
  });
}

export function useRevokeInvitation() {
  const { api } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invitationId: string) =>
      api.patch(`/Invitations(${invitationId})`, { status: "REVOKED" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invitations"] });
    },
  });
}

export function useHabitInvitations(habitId: string | undefined) {
  const { api, username } = useAuth();
  return useQuery({
    queryKey: ["invitations", habitId, username],
    queryFn: () =>
      api.get<ODataResponse<Invitation>>(
        `/Invitations?$filter=habit_ID eq ${habitId}`,
      ),
    enabled: !!username && !!habitId,
    select: (data) => data.value,
  });
}

export function useAcceptInvitation() {
  const { api } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (token: string) =>
      api.post<{ value: string }>("/acceptInvitation", { token }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["habits"] });
      queryClient.invalidateQueries({ queryKey: ["habitMembers"] });
      queryClient.invalidateQueries({ queryKey: ["allMembers"] });
    },
  });
}

export function usePartnerCompletions(habitId: string | undefined) {
  const { api, username } = useAuth();
  const today = getTodayDate();

  return useQuery({
    queryKey: ["partnerCompletions", habitId, today, username],
    queryFn: () =>
      api.get<ODataResponse<Completion>>(
        `/Completions?$filter=habit_ID eq ${habitId} and date eq ${today}`,
      ),
    enabled: !!username && !!habitId,
    select: (data) => data.value,
  });
}

export function useUsers() {
  const { api, username } = useAuth();
  return useQuery({
    queryKey: ["users", username],
    queryFn: () => api.get<ODataResponse<User>>("/Users"),
    enabled: !!username,
    refetchInterval: PARTNER_REFRESH_MS,
    select: (data) => data.value,
  });
}

export function useAddMember() {
  const { api } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { habit_ID: string; user_ID: string }) =>
      api.post<HabitMember>("/HabitMembers", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["habitMembers"] });
      queryClient.invalidateQueries({ queryKey: ["habits"] });
      queryClient.invalidateQueries({ queryKey: ["allMembers"] });
    },
  });
}
