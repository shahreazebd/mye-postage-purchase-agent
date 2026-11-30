"use client";

import type { Interaction } from "eve/react";
import { CheckCircle2Icon, ExternalLinkIcon, HelpCircleIcon } from "lucide-react";
import type { FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoiceDescription,
  QuestionnaireChoices,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from "@/components/ui/questionnaire";
import { cn } from "@/lib/utils";
import {
  getSelectedOptionLabel,
  getSettledOutcomeLabel,
  type AgentAnswer,
} from "./hitl-types";

export function QuestionCard({
  answer,
  canRespond,
  interaction,
  onAnswers,
}: {
  readonly answer?: AgentAnswer;
  readonly canRespond: boolean;
  readonly interaction: Interaction;
  readonly onAnswers: (responses: readonly AgentAnswer[]) => void | Promise<void>;
}) {
  const { request } = interaction;
  const options = request.options ?? [];
  const acceptsFreeform = request.allowFreeform === true || options.length === 0;
  const disabled = !canRespond || answer !== undefined || interaction.status === "settled";
  const settledLabel = getSettledOutcomeLabel(interaction);
  const selectedLabel = getSelectedOptionLabel(interaction, answer);

  // Confirmation-style questions render direct action buttons for quick 1-click confirmation.
  if (request.display === "confirmation" && options.length > 0 && !acceptsFreeform) {
    return (
      <div className="space-y-3 rounded-xl border bg-card p-4 shadow-xs">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            {request.title ? (
              <p className="text-sm font-semibold">{request.title}</p>
            ) : null}
            <p className="text-sm text-foreground">{request.prompt}</p>
          </div>
          {settledLabel ? (
            <Badge variant={interaction.outcome === "accepted" ? "secondary" : "outline"}>
              {selectedLabel ?? settledLabel}
            </Badge>
          ) : null}
        </div>

        {request.link ? (
          <a
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary underline underline-offset-4"
            href={request.link.url}
            rel="noreferrer"
            target="_blank"
          >
            {request.link.label ?? "View details"}
            <ExternalLinkIcon className="size-3.5" />
          </a>
        ) : null}

        {answer || settledLabel ? (
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <CheckCircle2Icon className="size-3.5 text-emerald-600 dark:text-emerald-400" />
            Selected: {selectedLabel ?? settledLabel}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {options.map((option, index) => (
              <Button
                disabled={disabled}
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
        )}
      </div>
    );
  }

  const submitResponse = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get(interaction.interactionId);
    if (typeof value !== "string") {
      return;
    }

    const trimmed = value.trim();
    if (!trimmed) return;

    const option = options.find(({ id }) => id === trimmed);
    void onAnswers([
      option === undefined
        ? { interactionId: interaction.interactionId, text: trimmed }
        : { optionId: option.id, interactionId: interaction.interactionId },
    ]);
  };

  return (
    <Questionnaire
      className="gap-4 rounded-xl border bg-card p-4 shadow-xs"
      // Validation reads disabled answers as missing, so locking a submitted form in place would
      // flag it invalid. Remounting restores the answer from the response instead.
      key={disabled ? "locked" : "open"}
      onSubmit={submitResponse}
      shortcuts="numbers"
    >
      <QuestionnaireItem name={interaction.interactionId} required>
        <div className="space-y-1">
          {request.title ? (
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <HelpCircleIcon className="size-3.5" />
              <span>{request.title}</span>
            </div>
          ) : null}
          <QuestionnaireTitle className="text-sm font-medium">{request.prompt}</QuestionnaireTitle>
        </div>

        {request.link ? (
          <a
            className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-primary underline underline-offset-4"
            href={request.link.url}
            rel="noreferrer"
            target="_blank"
          >
            {request.link.label ?? "Open link"}
            <ExternalLinkIcon className="size-3.5" />
          </a>
        ) : null}

        <QuestionnaireChoices>
          {options.map((option) => (
            <QuestionnaireChoice
              className={cn(answer?.optionId === option.id && "data-disabled:opacity-100")}
              defaultChecked={
                answer?.optionId !== undefined
                  ? answer.optionId === option.id
                  : request.initialOptionId === option.id
              }
              disabled={disabled}
              key={option.id}
              value={option.id}
            >
              {option.label}
              {option.description ? (
                <QuestionnaireChoiceDescription>
                  {option.description}
                </QuestionnaireChoiceDescription>
              ) : null}
            </QuestionnaireChoice>
          ))}
          {acceptsFreeform ? (
            <QuestionnaireInput
              aria-label="Answer"
              className={cn(answer?.text !== undefined && "disabled:opacity-100")}
              defaultValue={answer?.text}
              disabled={disabled}
              placeholder="Type your answer…"
            />
          ) : null}
        </QuestionnaireChoices>
        <QuestionnaireError />
      </QuestionnaireItem>

      {disabled ? (
        settledLabel ? (
          <p className="text-xs text-muted-foreground">
            {selectedLabel ? `Answered: ${selectedLabel}` : `Status: ${settledLabel}`}
          </p>
        ) : null
      ) : (
        <QuestionnaireActions>
          <QuestionnaireSubmit size="sm">Answer</QuestionnaireSubmit>
        </QuestionnaireActions>
      )}
    </Questionnaire>
  );
}
