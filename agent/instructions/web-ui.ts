import { isChannel } from "eve/channels";
import { defineDynamic, defineInstructions } from "eve/instructions";
import eveChannel from "../channels/eve";
import { uiCatalogPrompt } from "../lib/ui-catalog";

/**
 * Injects the json-render component catalog prompt only on the web chat
 * channel (`channel:eve`), keeping Slack and text-only channels concise.
 */
export default defineDynamic((ctx) => {
  if (!isChannel(ctx.channel, eveChannel)) {
    return null;
  }

  return defineInstructions({
    content: uiCatalogPrompt,
  });
});
