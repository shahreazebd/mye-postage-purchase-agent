"use client";

import type { Interaction } from "eve/react";
import { ExternalLinkIcon, GaugeIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  getSelectedOptionLabel,
  getSettledOutcomeLabel,
  type AgentAnswer,
} from "./hitl-types";

/**
 * Renders `budget` (runtime-limit continuation) prompts as well as any unknown future
 * `InteractionKind` using common InteractionRequest fields.
 */
export function BudgetOrGenericCard({
  answer,
  canRespond,
  interaction,
  onAnswers,
}: {
  readonly answer?: AgentAnswer;
  readonly canRespond: boolean;
  readonly interaction: Interaction;
  readonly onAnswers: (answers: readonly AgentAnswer[]) => void | Promise<void>;
}) {
  const [freeform, setFreeform] = useState("");
  const { request } = interaction;
  const settledLabel = getSettledOutcomeLabel(interaction);
  const selectedLabel = getSelectedOptionLabel(interaction, answer);
  const isSettled = Boolean(answer || settledLabel);
  const options = request.options ?? [];

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4 shadow-xs">
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <GaugeIcon className="size-4" />
        </span>
        <div className="space-y-1">
          <p className="text-sm font-semibold">
            {request.title ?? (request.kind === "budget" ? "Limit reached" : "Action needed")}
          </p>
          <p className="text-sm text-muted-foreground">{request.prompt}</p>
        </div>
      </div>

      {request.link ? (
        <a
          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary underline underline-offset-4"
          href={request.link.url}
          rel="noreferrer"
          target="_blank"
        >
          {request.link.label ?? "Open link"}
          <ExternalLinkIcon className="size-3.5" />
        </a>
      ) : null}

      {isSettled ? (
        <p className="text-sm font-medium">Responded: {selectedLabel ?? settledLabel}</p>
      ) : (
        <div className="space-y-2.5">
          {options.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {options.map((option, index) => (
                <Button
                  disabled={!canRespond}
                  key={option.id}
                  onClick={() => {
                    void onAnswers([
                      {
                        optionId: option.id,
                        interactionId: interaction.interactionId,
                      },
                    ]);
                  }}
                  size="sm"
                  type="button"
                  variant={
                    option.style === "danger"
                      ? "destructive"
                      : option.style === "primary" || index === 0
                        ? "default"
                        : "outline"
                  }
                >
                  {option.label}
                </Button>
              ))}
            </div>
          ) : null}

          {request.allowFreeform || options.length === 0 ? (
            <form
              className="flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const trimmed = freeform.trim();
                if (!trimmed || !canRespond) return;
                void onAnswers([
                  { interactionId: interaction.interactionId, text: trimmed },
                ]);
              }}
            >
              <Input
                disabled={!canRespond}
                onChange={(event) => setFreeform(event.target.value)}
                placeholder="Type your response…"
                value={freeform}
              />
              <Button disabled={!canRespond || freeform.trim().length === 0} size="sm" type="submit">
                Submit
              </Button>
            </form>
          ) : null}
        </div>
      )}
    </div>
  );
}
