export interface ODataResponse<T> {
  value: T[];
}

export interface User {
  ID: string;
  name: string;
  email: string;
  createdAt?: string;
  modifiedAt?: string;
}

export interface Habit {
  ID: string;
  name: string;
  description: string | null;
  archived: boolean;
  targetDays?: number;
  startDate?: string | null;
  owner_ID: string;
  createdAt?: string;
  modifiedAt?: string;
}

export interface HabitMember {
  ID: string;
  habit_ID: string;
  user_ID: string;
  joinedAt: string | null;
}

export type InvitationStatus = "PENDING" | "ACCEPTED" | "EXPIRED" | "REVOKED";

export interface Invitation {
  ID: string;
  habit_ID: string;
  token: string;
  status: InvitationStatus;
  createdAt: string;
}

export interface Completion {
  ID: string;
  habit_ID: string;
  user_ID: string;
  date: string;
}

export interface HabitStats {
  completionPercentage: number;
  currentStreak: number;
  longestStreak: number;
  totalCompletions: number;
}
