"use client";

import type { EveInteractionPart, Interaction } from "eve/react";
import { ApprovalCard } from "./approval-card";
import { BudgetOrGenericCard } from "./budget-card";
import type { AgentAnswer } from "./hitl-types";
import { QuestionCard } from "./question-card";
import { SignInCard } from "./sign-in-card";

export function InteractionPartCard({
  canRespond,
  onAnswers,
  part,
}: {
  readonly canRespond: (interactionId: string) => boolean;
  readonly onAnswers: (answers: readonly AgentAnswer[]) => void | Promise<void>;
  readonly part: EveInteractionPart;
}) {
  if (part.request.signIn !== undefined || part.request.kind === "sign-in") {
    return <SignInCard part={part} />;
  }

  return (
    <InteractionCard
      answer={part.answer}
      canRespond={canRespond(part.interactionId)}
      interaction={part}
      onAnswers={onAnswers}
    />
  );
}

export function InteractionCard({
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
  switch (interaction.request.kind) {
    case "question":
      return (
        <QuestionCard
          answer={answer}
          canRespond={canRespond}
          interaction={interaction}
          onAnswers={onAnswers}
        />
      );
    case "approval":
      return (
        <ApprovalCard
          answer={answer}
          canRespond={canRespond}
          interaction={interaction}
          onAnswers={onAnswers}
          toolInput={toolInput}
          toolName={toolName}
        />
      );
    default:
      return (
        <BudgetOrGenericCard
          answer={answer}
          canRespond={canRespond}
          interaction={interaction}
          onAnswers={onAnswers}
        />
      );
  }
}
