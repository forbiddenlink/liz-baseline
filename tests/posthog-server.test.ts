import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ph = vi.hoisted(() => ({ construct: vi.fn(), captureImmediate: vi.fn() }));
vi.mock("posthog-node", () => ({
  PostHog: class {
    captureImmediate = ph.captureImmediate;
    constructor(key: string, options: { host?: string }) {
      ph.construct(key, options);
    }
  },
}));

const event = { distinctId: "user-1", event: "signup_started" };

beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
  vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "synthetic-fixture-only");
  vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "");
});
afterEach(() => vi.unstubAllEnvs());

describe("trackServerEvent", () => {
  it("does nothing without a key", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "");
    const { trackServerEvent } = await import("../src/lib/posthog-server");
    await trackServerEvent(event);
    expect(ph.construct).not.toHaveBeenCalled();
  });

  it("waits for delivery and tags the event with the app name", async () => {
    let delivered = false;
    ph.captureImmediate.mockImplementation(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      delivered = true;
    });
    const { trackServerEvent } = await import("../src/lib/posthog-server");
    const { APP_NAME } = await import("../src/lib/site");
    await trackServerEvent({ ...event, properties: { plan: "pro" } });
    expect(delivered).toBe(true);
    expect(ph.captureImmediate).toHaveBeenCalledWith({
      ...event,
      properties: { plan: "pro", app: APP_NAME },
    });
  });

  it("ignores a relative proxy host, which posthog-node cannot resolve", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "/ingest");
    const { trackServerEvent } = await import("../src/lib/posthog-server");
    await trackServerEvent(event);
    expect(ph.construct).toHaveBeenCalledWith("synthetic-fixture-only", {
      host: "https://us.i.posthog.com",
    });
  });

  it("never throws into the caller when delivery fails", async () => {
    ph.captureImmediate.mockRejectedValue(new Error("network"));
    const { trackServerEvent } = await import("../src/lib/posthog-server");
    await expect(trackServerEvent(event)).resolves.toBeUndefined();
  });
});
