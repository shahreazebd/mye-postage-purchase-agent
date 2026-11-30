"use client";

import type { Interaction } from "eve/react";
import {
  CheckCircleIcon,
  ChevronRightIcon,
  MessageSquarePlusIcon,
  ShieldAlertIcon,
  XCircleIcon,
} from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  getSelectedOptionLabel,
  getSettledOutcomeLabel,
  type AgentAnswer,
} from "./hitl-types";

export function ApprovalCard({
  answer,
  canRespond,
  interaction,
  onAnswers,
  toolInput,
  toolName,
}: {
  readonly answer?: AgentAnswer;
  readonly canRespond: boolean;
  readonly interaction: Interaction;
  readonly onAnswers: (answers: readonly AgentAnswer[]) => void | Promise<void>;
  readonly toolInput?: unknown;
  readonly toolName?: string;
}) {
  const [showNote, setShowNote] = useState(false);
  const [note, setNote] = useState("");

  const { request } = interaction;
  const settledLabel = getSettledOutcomeLabel(interaction);
  const selectedLabel = getSelectedOptionLabel(interaction, answer);
  const isSettled = Boolean(answer || settledLabel);
  const isApproved = interaction.outcome === "accepted";
  const isDenied = interaction.outcome === "declined";

  const hasToolInput = toolInput !== undefined && toolInput !== null;

  return (
    <div
      className={cn(
        "space-y-3 rounded-xl border p-4 shadow-xs",
        isApproved
          ? "border-emerald-500/30 bg-emerald-500/5"
          : isDenied
            ? "border-destructive/30 bg-destructive/5"
            : "border-amber-500/35 bg-amber-500/5",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <span
            className={cn(
              "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full",
              isApproved
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                : isDenied
                  ? "bg-destructive/15 text-destructive"
                  : "bg-amber-500/15 text-amber-700 dark:text-amber-300",
            )}
          >
            {isApproved ? (
              <CheckCircleIcon className="size-4" />
            ) : isDenied ? (
              <XCircleIcon className="size-4" />
            ) : (
              <ShieldAlertIcon className="size-4" />
            )}
          </span>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold">
                {request.title ?? "Approval required"}
              </span>
              {toolName ? (
                <Badge variant="outline" className="font-mono text-[11px]">
                  {toolName}
                </Badge>
              ) : null}
            </div>
            <p className="text-sm text-muted-foreground">{request.prompt}</p>
          </div>
        </div>
      </div>

      {hasToolInput ? (
        <Collapsible>
          <CollapsibleTrigger className="group flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground">
            <ChevronRightIcon className="size-3.5 transition-transform group-data-[state=open]:rotate-90" />
            Inspect parameters
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-2">
            <pre className="max-h-48 overflow-auto rounded-lg border bg-background/80 p-2.5 font-mono text-xs text-foreground">
              {typeof toolInput === "string" ? toolInput : JSON.stringify(toolInput, null, 2)}
            </pre>
          </CollapsibleContent>
        </Collapsible>
      ) : null}

      {isSettled ? (
        <div className="space-y-1 text-sm">
          <p className="font-medium">
            Responded: {selectedLabel ?? settledLabel}
          </p>
          {answer?.text ? (
            <p className="text-xs text-muted-foreground">Note: {answer.text}</p>
          ) : null}
        </div>
      ) : (
        <div className="space-y-2.5">
          {showNote ? (
            <Input
              aria-label="Optional note or reason"
              disabled={!canRespond}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Optional note or reason (sent with your decision)…"
              value={note}
            />
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            {request.options?.map((option, index) => (
              <Button
                disabled={!canRespond}
                key={option.id}
                onClick={() => {
                  const trimmedNote = note.trim();
                  void onAnswers([
                    {
                      optionId: option.id,
                      interactionId: interaction.interactionId,
                      ...(trimmedNote ? { text: trimmedNote } : {}),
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

            {!showNote ? (
              <Button
                disabled={!canRespond}
                onClick={() => setShowNote(true)}
                size="sm"
                type="button"
                variant="ghost"
                className="text-muted-foreground"
              >
                <MessageSquarePlusIcon className="size-3.5" />
                Add note
              </Button>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
