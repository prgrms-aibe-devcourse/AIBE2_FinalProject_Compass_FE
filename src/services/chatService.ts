import axios from 'axios';

// Create a separate axios instance for chat API to avoid auth interceptors
const chatAxios = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:8080'
});

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080';

// Types based on requirements document
export interface ChatThread {
  id: string;
  userId: number;
  title: string;
  lastMessage?: string;
  lastMessageAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  threadId: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  model?: string;
}

export interface CreateThreadRequest {
  userId: number;
  initialMessage?: string;
}

export interface SendMessageRequest {
  message: string;
  model?: 'gemini' | 'openai';
}

class ChatService {
  /**
   * REQ-CHAT-001: 채팅방 생성 API
   * Status: ✅ IMPLEMENTED in backend
   * POST /api/chat/threads
   */
  async createThread(request: CreateThreadRequest): Promise<ChatThread> {
    try {
      const response = await chatAxios.post(
        `/api/chat/threads`,
        {},
        {
          headers: {
            'X-User-ID': request.userId.toString(),
            'Content-Type': 'application/json'
          }
        }
      );
      
      // Backend returns ThreadDto
      const threadData = response.data;
      return {
        id: threadData.id,
        userId: request.userId,
        title: request.initialMessage?.substring(0, 50) || '새 대화',
        lastMessage: request.initialMessage,
        lastMessageAt: threadData.createdAt,
        createdAt: threadData.createdAt,
        updatedAt: threadData.updatedAt || threadData.createdAt
      };
    } catch (error) {
      console.error('Error creating thread:', error);
      // Fallback to mock if API fails
      const mockThread: ChatThread = {
        id: `thread_${Date.now()}`,
        userId: request.userId,
        title: request.initialMessage?.substring(0, 50) || '새 대화',
        lastMessage: request.initialMessage,
        lastMessageAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      return mockThread;
    }
  }

  /**
   * REQ-CHAT-002: 채팅 목록 조회
   * Status: ✅ IMPLEMENTED in backend
   * GET /api/chat/threads
   */
  async getThreads(userId: number, skip: number = 0, limit: number = 20): Promise<ChatThread[]> {
    try {
      const response = await chatAxios.get(
        `/api/chat/threads`,
        {
          params: { skip, limit },
          headers: {
            'X-User-ID': userId.toString()
          }
        }
      );
      
      // Transform backend ThreadDto to frontend ChatThread
      return response.data.map((thread: any) => ({
        id: thread.id,
        userId: userId,
        title: thread.title || '새 대화',
        lastMessage: thread.lastMessage,
        lastMessageAt: thread.lastMessageAt || thread.updatedAt,
        createdAt: thread.createdAt,
        updatedAt: thread.updatedAt
      }));
    } catch (error) {
      console.error('Error fetching threads:', error);
      // Return empty array if API fails
      return [];
    }
  }

  /**
   * REQ-CHAT-003: 메시지 전송 API
   * Status: ✅ IMPLEMENTED in backend
   * POST /api/chat/threads/{threadId}/messages
   */
  async sendMessage(threadId: string, request: SendMessageRequest): Promise<Message> {
    try {
      // Send message to thread
      const response = await chatAxios.post(
        `/api/chat/threads/${threadId}/messages`,
        {
          content: request.message,
          role: 'user'
        },
        {
          headers: {
            'X-User-ID': '1', // TODO: Get from auth context
            'Content-Type': 'application/json'
          }
        }
      );
      
      // Response contains array of messages (user message + AI response)
      const messages = response.data;
      if (messages && messages.length > 0) {
        // Return the last message (AI response)
        const aiMessage = messages[messages.length - 1];
        return {
          id: aiMessage.id,
          threadId: threadId,
          role: aiMessage.role,
          content: aiMessage.content,
          timestamp: aiMessage.createdAt || new Date().toISOString(),
          model: aiMessage.model || 'gemini-2.0-flash'
        };
      }
      
      throw new Error('No response from AI');
    } catch (error) {
      console.error('Error sending message to thread:', error);
      
      // Fallback to direct Gemini API
      try {
        const geminiResponse = await chatAxios.post(`/api/chat/gemini`, {
          message: request.message
        });
        
        return {
          id: `msg_${Date.now()}`,
          threadId: threadId,
          role: 'assistant',
          content: geminiResponse.data.response,
          timestamp: new Date().toISOString(),
          model: geminiResponse.data.model || 'gemini-2.0-flash'
        };
      } catch (fallbackError) {
        console.error('Fallback to Gemini API also failed:', fallbackError);
        
        // Final MOCK FALLBACK
        const mockResponse: Message = {
          id: `msg_${Date.now()}`,
          threadId: threadId,
          role: 'assistant',
          content: '죄송합니다. 현재 AI 서비스에 연결할 수 없습니다. 잠시 후 다시 시도해주세요.',
          timestamp: new Date().toISOString(),
          model: 'mock'
        };
        
        return mockResponse;
      }
    }
  }

  /**
   * REQ-CHAT-004: 대화 조회 API
   * Status: ✅ IMPLEMENTED in backend
   * GET /api/chat/threads/{threadId}/messages
   */
  async getMessages(threadId: string, limit: number = 50, before?: number): Promise<Message[]> {
    try {
      const response = await chatAxios.get(
        `/api/chat/threads/${threadId}/messages`,
        {
          params: { limit, before },
          headers: {
            'X-User-ID': '1' // TODO: Get from auth context
          }
        }
      );
      
      // Transform backend MessageDto to frontend Message
      return response.data.map((msg: any) => ({
        id: msg.id,
        threadId: threadId,
        role: msg.role,
        content: msg.content,
        timestamp: msg.createdAt,
        model: msg.model
      }));
    } catch (error) {
      console.error('Error fetching messages:', error);
      // Return empty array if API fails
      return [];
    }
  }

  /**
   * REQ-CHAT-005: 채팅 삭제 API
   * Status: ❌ NOT IMPLEMENTED in backend
   * Using MOCK DATA
   */
  async deleteThread(threadId: string): Promise<void> {
    // TODO: Replace with real API when backend implements DELETE /api/chat/threads/{id}
    console.warn('[MOCK DATA] deleteThread - Backend API not implemented');
    
    // MOCK IMPLEMENTATION
    await new Promise(resolve => setTimeout(resolve, 500));
    console.log(`[MOCK] Thread ${threadId} deleted`);
  }

  /**
   * REQ-LLM-002: Gemini 연동
   * Status: ✅ IMPLEMENTED in backend
   */
  async chatWithGemini(message: string): Promise<string> {
    try {
      const response = await chatAxios.post(`/api/chat/gemini`, {
        message: message
      });
      return response.data.response;
    } catch (error) {
      console.error('Error calling Gemini API:', error);
      throw error;
    }
  }

  /**
   * REQ-LLM-003: OpenAI 연동
   * Status: ✅ IMPLEMENTED in backend
   */
  async chatWithOpenAI(message: string): Promise<string> {
    try {
      const response = await chatAxios.post(`/api/chat/openai`, {
        message: message
      });
      return response.data.response;
    } catch (error) {
      console.error('Error calling OpenAI API:', error);
      throw error;
    }
  }
}

export default new ChatService();