import type { Interaction } from "eve/react";

export type AgentAnswer = {
  readonly optionId?: string;
  readonly interactionId: string;
  readonly text?: string;
};

export function getSettledOutcomeLabel(interaction: Interaction): string | undefined {
  if (interaction.status !== "settled" || interaction.outcome === undefined) {
    return undefined;
  }

  switch (interaction.outcome) {
    case "accepted":
      return "Approved";
    case "declined":
      return "Denied";
    case "withdrawn":
      return "Withdrawn";
    case "interrupted":
      return "Cancelled";
    case "expired":
      return "Expired";
    default:
      return interaction.outcome;
  }
}

export function getSelectedOptionLabel(
  interaction: Interaction,
  answer: AgentAnswer | undefined,
): string | undefined {
  if (!answer) return undefined;
  const matched = interaction.request.options?.find((opt) => opt.id === answer.optionId);
  return matched?.label ?? answer.text ?? answer.optionId;
}
