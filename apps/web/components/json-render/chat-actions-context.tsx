"use client";

import type { SendTurnOptions } from "eve/client";
import { createContext, useContext, type ReactNode } from "react";

export type SendMessageOptions = {
  readonly clientContext?: SendTurnOptions["clientContext"];
};

export type ChatActionsContextValue = {
  readonly sendMessage?: (
    text: string,
    options?: SendMessageOptions,
  ) => void | Promise<void>;
};

const ChatActionsContext = createContext<ChatActionsContextValue>({});

export function ChatActionsProvider({
  children,
  sendMessage,
}: {
  readonly children: ReactNode;
  readonly sendMessage?: (
    text: string,
    options?: SendMessageOptions,
  ) => void | Promise<void>;
}) {
  return (
    <ChatActionsContext.Provider value={{ sendMessage }}>
      {children}
    </ChatActionsContext.Provider>
  );
}

export function useChatActions(): ChatActionsContextValue {
  return useContext(ChatActionsContext);
}
