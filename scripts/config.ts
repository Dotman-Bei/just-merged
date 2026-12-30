/** Everything about the two Sprites that isn't secret or tied to one account. */
export const CHAPEL = { name: "chapel", label: "chapel", idle: "30s", dollars: "3" } as const;
export const REGISTRY = { name: "registry", label: "registry", idle: "15s", dollars: "1" } as const;
/** Both Sprites carry this one as well. */
export const SHARED_LABEL = "just-merged";
/** The one label a connector lists. Fly admits only Sprites that carry every label listed, so never list two. */
export const connectorLabel = (service: string): string => (service === "box" ? REGISTRY.label : SHARED_LABEL);
export const GRANT = "chapel-to-clerk";
export const DAILY = "daily-wedding";

/** Where the app lives on each Sprite. */
export const HOME = "/home/sprite/app";
export const CLERK_URL = "http://clerk--registry.sprite.internal";
export const OWNER_URL = "http://http--registry.sprite.internal";

/** Daily limits, from section 5.2 of the spec. */
export const LIMITS = {
  registry: { FRESH_PER_DAY: "40" },
  chapel: {
    REGISTRY_WAKES: "150",
    FILINGS: "200",
    FILINGS_PER_VISITOR: "10",
    ANSWERS: "400",
    ANSWERS_PER_VISITOR: "20",
    DRIVE_THRUS: "40",
    DRIVE_THRUS_PER_VISITOR: "3",
  },
} as const;
