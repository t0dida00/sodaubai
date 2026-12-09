/**
 * Feature switches.
 *
 * AI_ENABLED: AI features are disabled until the new ingestion pipeline is built (CLAUDE.md, "Ingestion pipeline").
 * While false the UI hides the AI summary (public post page and review screen), the "AI Automation" screen and its
 * sidebar/dashboard entries, and the AI fields of the settings (their saved values are kept, not overwritten).
 */
export const AI_ENABLED: boolean = false;
