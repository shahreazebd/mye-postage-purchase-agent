"use client";

import { getByPath } from "@json-render/core";
import { createStateStore, JSONUIProvider, Renderer } from "@json-render/react";
import { useEffect, useMemo, useRef } from "react";
import type { CustomRendererProps } from "streamdown";
import { useChatActions } from "./chat-actions-context";
import { JsonRenderFallback } from "./custom-components";
import { parseJsonRenderSpec } from "./parse-spec";
import { uiRegistry } from "./registry";

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function formatFormReply(
  summary: string | null | undefined,
  values: unknown,
): string {
  const header = summary?.trim() || "Submitted form details";
  if (typeof values !== "object" || values === null || Array.isArray(values)) {
    return header;
  }

  const entries = Object.entries(values).filter(([, v]) => v !== undefined && v !== "");
  if (entries.length === 0) {
    return header;
  }

  const details = entries
    .map(([key, val]) => `- ${key}: ${typeof val === "object" ? JSON.stringify(val) : String(val)}`)
    .join("\n");

  return `${header}:\n${details}`;
}

export function SpecStreamdownRenderer({ code, isIncomplete }: CustomRendererProps) {
  const { sendMessage } = useChatActions();
  const { spec, error } = useMemo(
    () => parseJsonRenderSpec(code, isIncomplete),
    [code, isIncomplete],
  );

  const store = useMemo(() => createStateStore({}), []);
  const seededKeysRef = useRef<Set<string>>(new Set());

  // Sync incoming spec.state patches into the store without overwriting user edits.
  useEffect(() => {
    const incoming = spec?.state;
    if (!incoming || typeof incoming !== "object") return;

    const updates: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(incoming)) {
      const pointer = `/${key}`;
      if (!seededKeysRef.current.has(key) || store.get(pointer) === undefined) {
        updates[pointer] = value;
        seededKeysRef.current.add(key);
      }
    }

    if (Object.keys(updates).length > 0) {
      store.update(updates);
    }
  }, [spec?.state, store]);

  const handlers = useMemo(
    () => ({
      sendMessage: async (params: Record<string, unknown>) => {
        const message = typeof params.message === "string" ? params.message.trim() : "";
        if (message && sendMessage) {
          await sendMessage(message);
        }
      },
      submitForm: async (params: Record<string, unknown>) => {
        if (!sendMessage) return;
        const summary = typeof params.summary === "string" ? params.summary : null;
        const statePath = typeof params.statePath === "string" ? params.statePath : null;
        const snapshot = store.getSnapshot();
        const formValues =
          params.values ?? (statePath ? getByPath(snapshot, statePath) : snapshot);
        await sendMessage(formatFormReply(summary, formValues));
      },
      openUrl: async (params: Record<string, unknown>) => {
        const url = typeof params.url === "string" ? params.url : "";
        if (!isSafeHttpUrl(url)) return;
        const target = params.newTab === false ? "_self" : "_blank";
        window.open(url, target, "noopener,noreferrer");
      },
    }),
    [sendMessage, store],
  );

  if (!spec || !spec.root || !spec.elements?.[spec.root]) {
    if (isIncomplete) {
      return (
        <div className="my-2 space-y-2 rounded-xl border bg-card p-4">
          <div className="h-4 w-36 animate-pulse rounded bg-muted" />
          <div className="h-40 w-full animate-pulse rounded-lg bg-muted/60" />
        </div>
      );
    }

    return (
      <div className="my-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
        Unable to render UI spec{error ? `: ${error}` : "."}
      </div>
    );
  }

  return (
    <div className="my-2 w-full">
      <JSONUIProvider handlers={handlers} registry={uiRegistry} store={store}>
        <Renderer
          fallback={JsonRenderFallback}
          loading={isIncomplete}
          registry={uiRegistry}
          spec={spec}
        />
      </JSONUIProvider>
    </div>
  );
}
