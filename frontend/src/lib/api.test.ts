import { describe, it, expect, vi, beforeEach } from "vitest";
import { createApi, ApiError, getCollection } from "./api";

describe("createApi", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("sends Basic auth header with username", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ value: [] }), { status: 200 }),
    );

    const api = createApi("bob");
    await api.get("/Habits");

    const [url, init] = spy.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/odata/v4/catalog/Habits");
    expect(init.headers).toEqual(
      expect.objectContaining({
        Authorization: `Basic ${btoa("bob:")}`,
      }),
    );
  });

  it("sends a Bearer token when the session has one", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ value: [] }), { status: 200 }),
    );
    await createApi("bob", "tok123").get("/Habits");
    const [, init] = spy.mock.calls[0] as [string, RequestInit];
    expect(init.headers).toEqual(
      expect.objectContaining({ Authorization: "Bearer tok123" }),
    );
  });

  it("signs out when a tokened request gets 401", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({}), { status: 401 }),
    );
    const onUnauthorized = vi.fn();
    await expect(
      createApi("bob", "tok123", onUnauthorized).get("/Habits"),
    ).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it("throws ApiError on non-ok response", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: { message: "Not found" } }), {
        status: 404,
      }),
    );

    const api = createApi("bob");
    try {
      await api.get("/missing");
      expect.unreachable("should have thrown");
    } catch (e) {
      expect(e).toBeInstanceOf(ApiError);
      expect((e as ApiError).message).toBe("Not found");
    }
  });

  it("parses OData error message from body", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({ error: { message: "Habit not found" } }),
        { status: 404 },
      ),
    );

    const api = createApi("bob");
    try {
      await api.get("/test");
    } catch (e) {
      expect(e).toBeInstanceOf(ApiError);
      expect((e as ApiError).status).toBe(404);
      expect((e as ApiError).message).toBe("Habit not found");
    }
  });

  it("falls back to plain text body when not JSON", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("Server Error", { status: 500 }),
    );

    const api = createApi("bob");
    await expect(api.get("/test")).rejects.toThrow("Server Error");
  });

  it("POST sends JSON body", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ ID: "1" }), { status: 200 }),
    );

    const api = createApi("bob");
    await api.post("/Habits", { name: "Test" });

    const [, init] = spy.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ name: "Test" }));
  });

  it("PATCH sends JSON body", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ ID: "1" }), { status: 200 }),
    );

    const api = createApi("bob");
    await api.patch("/Habits(1)", { name: "Updated" });

    const [, init] = spy.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe("PATCH");
    expect(init.body).toBe(JSON.stringify({ name: "Updated" }));
  });

  it("DELETE does not throw on 204", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(null, { status: 204 }),
    );

    const api = createApi("bob");
    await expect(api.delete("/Habits(1)")).resolves.toBeUndefined();
  });
});

describe("getCollection", () => {
  it("extracts value array from OData response", () => {
    const result = getCollection({ value: [{ id: 1 }, { id: 2 }] });
    expect(result).toEqual([{ id: 1 }, { id: 2 }]);
  });

  it("returns empty array for empty response", () => {
    const result = getCollection({ value: [] });
    expect(result).toEqual([]);
  });
});
