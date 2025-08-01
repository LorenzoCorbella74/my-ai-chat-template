export interface Conversation {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: number;
  conversationId: number;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  stats?: {
    finishReason?: string;
    usage?: {
      promptTokens: number;
      completionTokens: number;
    };
  };
}