import { describe, it, expect } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { AuthProvider } from "@/lib/auth-context";
import { loginAs } from "@/test/helpers";
import {
  PARTNER_REFRESH_MS,
  useAllMembers,
  useAllTodayCompletions,
  useHabits,
  useUsers,
} from "./use-habits";

function setup() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
  return { queryClient, wrapper };
}

describe("partner activity polling", () => {
  it.each([
    ["useHabits", useHabits, "habits"],
    ["useAllTodayCompletions", useAllTodayCompletions, "allCompletions"],
    ["useAllMembers", useAllMembers, "allMembers"],
    ["useUsers", useUsers, "users"],
  ])("%s refetches on an interval", async (_name, hook, key) => {
    loginAs("bob");
    const { queryClient, wrapper } = setup();
    const { result } = renderHook(() => hook(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const query = queryClient
      .getQueryCache()
      .findAll({ queryKey: [key] })[0];
    expect(query.observers[0].options.refetchInterval).toBe(PARTNER_REFRESH_MS);
  });
});
