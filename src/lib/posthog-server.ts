// PostHog server-side client for tracking events from API routes / server actions.
import { PostHog } from "posthog-node";
import { APP_NAME } from "./site";

let posthog: PostHog | null = null;

export function getPostHogServer(): PostHog | null {
  if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) return null;
  if (!posthog) {
    // posthog-node cannot resolve a relative proxy path such as "/ingest".
    const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
    posthog = new PostHog(process.env.NEXT_PUBLIC_POSTHOG_KEY, {
      host: host?.startsWith("http") ? host : "https://us.i.posthog.com",
    });
  }
  return posthog;
}

/**
 * Sends the event before resolving, because a serverless function can freeze
 * as soon as it responds. Delivery errors never reach the caller.
 */
export async function trackServerEvent({
  distinctId,
  event,
  properties,
}: {
  distinctId: string;
  event: string;
  properties?: Record<string, unknown>;
}): Promise<void> {
  try {
    await getPostHogServer()?.captureImmediate({
      distinctId,
      event,
      properties: { ...properties, app: APP_NAME },
    });
  } catch (error) {
    console.warn("[PostHog] Event not sent:", event, error);
  }
}
