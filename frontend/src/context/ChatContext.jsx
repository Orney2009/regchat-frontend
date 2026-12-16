import { useState } from "react";
import { ChatContext } from "./useChat";

export const ChatProvider = ({ children }) => {
  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const resetConversation = () => {
    setMessages([]);
    setConversationId(null);
    setIsLoading(false);
  };

  return (
    <ChatContext.Provider
      value={{
        messages,
        setMessages,
        conversationId,
        setConversationId,
        isLoading,
        setIsLoading,
        resetConversation,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};
