import { http, HttpResponse } from "msw";
import type {
  Completion,
  Habit,
  HabitMember,
  HabitStats,
  Invitation,
  User,
} from "@/types/odata";

const API = "/odata/v4/catalog";

export const mockUser: User = {
  ID: "user-bob-id",
  name: "Bob",
  email: "bob@example.com",
};

export const mockAlice: User = {
  ID: "user-alice-id",
  name: "Alice",
  email: "alice@example.com",
};

export const mockHabits: Habit[] = [
  {
    ID: "habit-1",
    name: "Morning Run",
    description: "Run every morning for 30 minutes",
    archived: false,
    owner_ID: "user-bob-id",
  },
  {
    ID: "habit-2",
    name: "Read Books",
    description: "Read for at least 20 minutes daily",
    archived: false,
    owner_ID: "user-bob-id",
  },
  {
    ID: "habit-archived",
    name: "Old Habit",
    description: null,
    archived: true,
    owner_ID: "user-bob-id",
  },
];

export const mockMembers: HabitMember[] = [
  { ID: "member-1", habit_ID: "habit-1", user_ID: "user-bob-id", joinedAt: null },
  { ID: "member-2", habit_ID: "habit-1", user_ID: "user-alice-id", joinedAt: null },
  { ID: "member-3", habit_ID: "habit-2", user_ID: "user-bob-id", joinedAt: null },
];

export const mockCompletions: Completion[] = [
  { ID: "comp-1", habit_ID: "habit-1", user_ID: "user-bob-id", date: "2026-12-01" },
];

export const mockStats: HabitStats = {
  completionPercentage: 75,
  currentStreak: 3,
  longestStreak: 7,
  totalCompletions: 15,
};

export const mockInvitations: Invitation[] = [
  {
    ID: "inv-1",
    habit_ID: "habit-2",
    token: "test-token-123",
    status: "PENDING",
    createdAt: "2026-11-30T10:00:00Z",
  },
];

export const handlers = [
  http.get(`${API}/Users`, () =>
    HttpResponse.json({ value: [mockUser, mockAlice] }),
  ),

  http.get(`${API}/Habits`, () =>
    HttpResponse.json({ value: mockHabits }),
  ),

  http.post(`${API}/Habits`, async ({ request }) => {
    const body = (await request.json()) as Partial<Habit>;
    const habit: Habit = {
      ID: "habit-new",
      name: body.name ?? "",
      description: body.description ?? null,
      archived: false,
      owner_ID: "user-bob-id",
    };
    return HttpResponse.json(habit);
  }),

  http.patch(`${API}/Habits\\(:id\\)`, async ({ params, request }) => {
    const id = params.id as string;
    const body = (await request.json()) as Partial<Habit>;
    const existing = mockHabits.find((h) => h.ID === id);
    if (!existing) return new HttpResponse(null, { status: 404 });
    return HttpResponse.json({ ...existing, ...body });
  }),

  http.delete(`${API}/Habits\\(:id\\)`, () =>
    new HttpResponse(null, { status: 204 }),
  ),

  http.get(`${API}/Completions`, () =>
    HttpResponse.json({ value: mockCompletions }),
  ),

  http.get(`${API}/HabitMembers`, () =>
    HttpResponse.json({ value: mockMembers }),
  ),

  http.post(`${API}/HabitMembers`, async ({ request }) => {
    const body = (await request.json()) as Partial<HabitMember>;
    return HttpResponse.json({
      ID: "member-new",
      habit_ID: body.habit_ID,
      user_ID: body.user_ID,
      joinedAt: null,
    });
  }),

  http.get(`${API}/Invitations`, () =>
    HttpResponse.json({ value: mockInvitations }),
  ),

  http.post(`${API}/Invitations`, async ({ request }) => {
    const body = (await request.json()) as Partial<Invitation>;
    return HttpResponse.json({
      ID: "inv-new",
      habit_ID: body.habit_ID,
      token: "new-invite-token-456",
      status: "PENDING",
      createdAt: new Date().toISOString(),
    });
  }),

  http.post(`${API}/getHabitStats`, () =>
    HttpResponse.json(mockStats),
  ),

  http.post(`${API}/habitCompletion`, () =>
    HttpResponse.json({ value: "Completion toggled" }),
  ),

  http.post(`${API}/acceptInvitation`, () =>
    HttpResponse.json({ value: "Invitation accepted" }),
  ),
];
