import { describe, it, expect } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import AnalyticsPage from "./analytics";
import { renderWithProviders, loginAs } from "@/test/helpers";
import { server } from "@/test/mocks/server";
import { http, HttpResponse } from "msw";

describe("AnalyticsPage", () => {
  it("shows summary tiles, the chart and per-habit stats", async () => {
    loginAs("bob");
    renderWithProviders(<AnalyticsPage />);

    expect(screen.getByRole("heading", { level: 1, name: /analytics/i })).toBeInTheDocument();
    expect(await screen.findByText("Active habits")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /check-ins per day/i })).toBeInTheDocument();
    expect(await screen.findByText("Morning Run")).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByText(/longest streak 7/i).length).toBeGreaterThan(0));
  });

  it("explains the empty state when there are no habits", async () => {
    server.use(http.get("/odata/v4/catalog/Habits", () => HttpResponse.json({ value: [] })));
    loginAs("bob");
    renderWithProviders(<AnalyticsPage />);

    expect(await screen.findByText(/nothing to show yet/i)).toBeInTheDocument();
  });
});
