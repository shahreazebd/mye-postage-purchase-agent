"use client";

import type { EveMessage, EveMessagePart, EveToolPart, Interaction } from "eve/react";
import { ExternalLinkIcon, FileIcon, ImageIcon } from "lucide-react";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { Reasoning, ReasoningContent, ReasoningTrigger } from "@/components/ai-elements/reasoning";
import {
  BashToolContent,
  Tool,
  ToolContent,
  ToolHeader,
  ToolInput,
  ToolOutput,
  type ToolPart,
} from "@/components/ai-elements/tool";
import {
  InteractionCard,
  InteractionPartCard,
  QuestionCard,
  type AgentAnswer,
} from "@/components/hitl";

export type { AgentAnswer };

type EveFilePart = Extract<EveMessagePart, { type: "file" }>;

export function AgentMessage({
  canRespond,
  isStreaming,
  message,
  onAnswers,
  questionsFor,
}: {
  readonly canRespond: (interactionId: string) => boolean;
  readonly isStreaming: boolean;
  readonly message: EveMessage;
  readonly onAnswers: (answers: readonly AgentAnswer[]) => void | Promise<void>;
  readonly questionsFor: (callId: string) => readonly Interaction[];
}) {
  const lastTextIndex = message.parts.reduce(
    (last, part, index) => (part.type === "text" ? index : last),
    -1,
  );
  const hasAssistantText =
    message.role === "assistant" &&
    message.parts.some((part) => part.type === "text" && part.text.length > 0);

  return (
    <Message
      data-optimistic={message.metadata?.optimistic ? "true" : undefined}
      from={message.role}
    >
      <MessageContent>
        {message.parts.map((part, index) =>
          hasAssistantText && part.type === "reasoning" ? null : (
            <AgentMessagePart
              canRespond={canRespond}
              key={partKey(part, index)}
              onAnswers={onAnswers}
              part={part}
              questionsFor={questionsFor}
              showCaret={isStreaming && message.role === "assistant" && index === lastTextIndex}
            />
          ),
        )}
      </MessageContent>
    </Message>
  );
}

function AgentMessagePart({
  canRespond,
  onAnswers,
  part,
  questionsFor,
  showCaret,
}: {
  readonly canRespond: (interactionId: string) => boolean;
  readonly onAnswers: (answers: readonly AgentAnswer[]) => void | Promise<void>;
  readonly part: EveMessagePart;
  readonly questionsFor: (callId: string) => readonly Interaction[];
  readonly showCaret: boolean;
}) {
  switch (part.type) {
    case "text":
      return (
        <MessageResponse caret="block" isAnimating={showCaret}>
          {part.text}
        </MessageResponse>
      );
    case "reasoning":
      return (
        <Reasoning defaultOpen isStreaming={part.state === "streaming"}>
          <ReasoningTrigger />
          <ReasoningContent>{part.text}</ReasoningContent>
        </Reasoning>
      );
    case "file":
      return <AttachmentPart part={part} />;
    case "interaction":
      return (
        <InteractionPartCard
          canRespond={canRespond}
          onAnswers={onAnswers}
          part={part}
        />
      );
    case "tool": {
      if (part.kind === "control") return null;

      const questions = questionsFor(part.callId);
      if (questions.length > 0) {
        return (
          <div className="space-y-4">
            {questions.map((question) => {
              const { answer, ...request } =
                part.interaction?.interactionId === question.interactionId
                  ? part.interaction
                  : question;
              return (
                <QuestionCard
                  answer={answer}
                  canRespond={canRespond(request.interactionId)}
                  interaction={request}
                  key={request.interactionId}
                  onAnswers={onAnswers}
                />
              );
            })}
          </div>
        );
      }

      return (
        <>
          <Tool>
            <ToolHeader
              state={toToolHeaderState(part)}
              title={part.label}
              toolName={part.name}
              type="dynamic-tool"
            />
            <ToolContent>
              {part.name === "bash" ? (
                <BashToolContent
                  errorText={part.error?.message}
                  input={part.input}
                  output={part.output}
                />
              ) : (
                <>
                  <ToolInput input={part.input} />
                  <ToolOutput errorText={part.error?.message} output={part.output} />
                </>
              )}
            </ToolContent>
          </Tool>
          {/* Kept outside the collapsed card so a pending approval or prompt is always visible. */}
          {part.interaction ? (
            <InteractionCard
              answer={part.interaction.answer}
              canRespond={canRespond(part.interaction.interactionId)}
              interaction={part.interaction}
              onAnswers={onAnswers}
              toolInput={part.input}
              toolName={part.label ?? part.name}
            />
          ) : null}
        </>
      );
    }
  }
}

function toToolHeaderState(part: EveToolPart): ToolPart["state"] {
  switch (part.state) {
    case "streaming":
      return "input-streaming";
    case "approval":
      return part.interaction?.answer !== undefined
        ? "approval-responded"
        : "approval-requested";
    case "completed":
      return "output-available";
    case "rejected":
      return "output-denied";
    case "failed":
    case "cancelled":
      return "output-error";
    case "requested":
    case "running":
    case "blocked":
      return "input-available";
  }
}

function AttachmentPart({ part }: { readonly part: EveFilePart }) {
  const label = part.filename ?? "Attachment";
  const detail = [part.mediaType, formatBytes(part.size)].filter(Boolean).join(" - ");
  const isImage = part.mediaType.startsWith("image/") && part.url !== undefined;
  const Icon = isImage ? ImageIcon : FileIcon;
  const body = (
    <span className="flex max-w-sm items-center gap-3 rounded-md border bg-background/60 p-2 text-sm">
      {isImage ? (
        <img alt={label} className="size-12 shrink-0 rounded-sm object-cover" src={part.url} />
      ) : (
        <span className="flex size-10 shrink-0 items-center justify-center rounded-sm bg-muted text-muted-foreground">
          <Icon className="size-4" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{label}</span>
        {detail ? <span className="block truncate text-muted-foreground">{detail}</span> : null}
      </span>
      {part.url ? <ExternalLinkIcon className="size-4 shrink-0 text-muted-foreground" /> : null}
    </span>
  );

  return part.url ? (
    <a href={part.url} rel="noreferrer" target="_blank">
      {body}
    </a>
  ) : (
    body
  );
}

function formatBytes(size: number | undefined): string | undefined {
  if (size === undefined) {
    return undefined;
  }
  if (size < 1024) {
    return `${size} B`;
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function partKey(part: EveMessagePart, index: number): string {
  switch (part.type) {
    case "interaction":
      return `interaction:${part.interactionId}`;
    case "tool":
      return part.callId;
    case "reasoning":
    case "text":
      return `${part.type}:${part.id ?? index}`;
    default:
      return `${part.type}:${index}`;
  }
}
