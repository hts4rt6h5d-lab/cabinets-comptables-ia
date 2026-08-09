import "server-only";
import Anthropic from "@anthropic-ai/sdk";

// Server-only singleton — the key is read from the environment and never
// reaches client bundles (the "server-only" import throws if this module is
// ever pulled into client code).
export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export const ANALYSIS_MODEL = "claude-opus-5";
