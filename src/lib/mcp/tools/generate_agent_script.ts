import { createClient } from "@supabase/supabase-js";
import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { generateScript } from "@/lib/generateScript";
import { rawIsPremium } from "@/lib/tier";

export default defineTool({
  name: "generate_agent_script",
  title: "Generate Gmail agent script",
  description:
    "Generate a ready-to-paste Google Apps Script for the Heruso AI Gmail agent, customized with the caller's Gemini API key and preferences. Needs an active Heruso AI subscription.",
  inputSchema: {
    geminiApiKey: z
      .string()
      .trim()
      .optional()
      .describe("Gemini API key starting with AIzaSy... If omitted, a placeholder is left in the script."),
    trustedSenders: z
      .array(z.string().trim().min(1))
      .max(200)
      .optional()
      .describe("Email addresses or substrings whose messages should always be starred."),
    trustedDomains: z
      .array(z.string().trim().min(1))
      .max(100)
      .optional()
      .describe("Email domain suffixes (e.g. @mycompany.com) whose messages should always be starred."),
    leaveAlone: z
      .array(z.string().trim().min(1))
      .max(100)
      .optional()
      .describe("Email addresses or domains whose messages stay in the inbox untouched: never starred, never deleted."),
    unsubscribeAfterDays: z
      .number()
      .int()
      .min(1)
      .max(365)
      .optional()
      .describe("Auto-unsubscribe from newsletters unread for this many days (default 30)."),
    deleteSpam: z.boolean().optional().describe("If true, spam threads at least a day old are moved to trash once a day."),
    notificationFrequency: z
      .enum(["action-only", "daily", "every-run"])
      .optional()
      .describe("How often to email a summary (default action-only)."),
    notificationEmail: z
      .string()
      .trim()
      .optional()
      .describe("Email address to send summaries to. Defaults to the Google account running the script."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (input, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    // Same rule as the website: only subscribers get a script, and it carries their license key
    const fail = (text: string) => ({ content: [{ type: "text" as const, text }], isError: true });
    const email = ctx.getUserEmail()?.toLowerCase();
    if (!email) return fail("Your sign-in has no email address, so your subscription can't be checked.");
    const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${ctx.getToken()}` } },
    });
    const { data: purchase, error } = await supabase.from("purchases").select("raw").eq("email", email).maybeSingle();
    if (error) {
      console.error("generate_agent_script purchase check failed", error);
      return fail("Your subscription couldn't be checked right now. Please try again in a minute.");
    }
    if (!purchase) return fail(`No active subscription found for ${email}. Subscribe at https://www.herusoai.com/#pricing`);
    const { licenseKeyFor } = await import("@/lib/license.server");
    const key = licenseKeyFor(email);

    const script = generateScript({
      geminiApiKey: input.geminiApiKey,
      trustedSenders: input.trustedSenders ?? [],
      trustedDomains: input.trustedDomains ?? [],
      leaveAlone: input.leaveAlone ?? [],
      unsubscribeAfterDays: input.unsubscribeAfterDays ?? 30,
      deleteSpam: input.deleteSpam ?? true,
      notificationFrequency: input.notificationFrequency ?? "action-only",
      notificationEmail: input.notificationEmail,
    }, { premium: rawIsPremium(purchase.raw), license: key ? { email, key } : null });

    return {
      content: [{ type: "text", text: script }],
      structuredContent: { script },
    };
  },
});
