import React, { useState, useEffect, useRef } from 'react';
import './ChatInterface.css';
import chatService, { Message, ChatThread } from '../services/chatService';
import authService from '../services/authService';

interface ChatInterfaceProps {
  threadId?: string;
  onNewChat?: () => void;
  isNewChat?: boolean;
  onThreadUpdate?: () => void;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ threadId, onNewChat, isNewChat, onThreadUpdate }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentThread, setCurrentThread] = useState<ChatThread | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const suggestions = [
    { icon: '🏝️', title: '제주도 여행', text: '제주도 3박 4일 여행 계획 짜줘' },
    { icon: '🍜', title: '부산 맛집', text: '부산 맛집 투어 추천해줘' },
    { icon: '🏛️', title: '경주 역사', text: '경주 역사 탐방 일정 짜줘' },
    { icon: '🚗', title: '당일치기', text: '당일치기 가평 드라이브 코스 추천' },
  ];

  useEffect(() => {
    if (threadId) {
      loadMessages(threadId);
      setShowSuggestions(false);
    } else if (isNewChat) {
      setMessages([]);
      setCurrentThread(null);
      setShowSuggestions(false);
    }
  }, [threadId, isNewChat]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadMessages = async (threadId: string) => {
    try {
      const messages = await chatService.getMessages(threadId, 50);
      setMessages(messages);
      setShowSuggestions(false);
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const userMessage = inputMessage.trim();
    setInputMessage('');
    setShowSuggestions(false);
    setIsLoading(true);

    // 사용자 메시지 추가
    const newUserMessage: Message = {
      id: `msg_${Date.now()}`,
      threadId: currentThread?.id || '',
      role: 'user',
      content: userMessage,
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, newUserMessage]);

    try {
      // 스레드가 없으면 새로 생성
      let activeThreadId = currentThread?.id;
      if (!activeThreadId) {
        const userId = 1; // TODO: Get from auth context
        const thread = await chatService.createThread({
          userId,
          initialMessage: userMessage
        });
        setCurrentThread(thread);
        activeThreadId = thread.id;
      }

      // AI 응답 받기
      const response = await chatService.sendMessage(activeThreadId, {
        message: userMessage,
        model: 'gemini'
      });

      setMessages(prev => [...prev, response]);
      
      // Update thread list after sending message
      if (onThreadUpdate) {
        onThreadUpdate();
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      // 에러 메시지 표시
      const errorMessage: Message = {
        id: `msg_error_${Date.now()}`,
        threadId: currentThread?.id || '',
        role: 'assistant',
        content: '죄송합니다. 메시지 전송 중 오류가 발생했습니다. 다시 시도해주세요.',
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSuggestionClick = (text: string) => {
    setInputMessage(text);
    setTimeout(() => {
      handleSendMessage();
    }, 100);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const adjustTextareaHeight = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 150)}px`;
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return '방금 전';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}분 전`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}시간 전`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}일 전`;
    
    return date.toLocaleDateString('ko-KR', { 
      month: 'numeric', 
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric'
    });
  };

  const formatMessageContent = (content: string) => {
    // Simple formatting for better readability
    // Convert **text** to bold
    let formatted = content.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    // Convert numbered lists (1. 2. 3.) to formatted lists
    formatted = formatted.replace(/(\d+)\.\s/g, '<br/>$1. ');
    
    // Convert bullet points (- or •) to formatted lists
    formatted = formatted.replace(/^[-•]\s/gm, '<br/>• ');
    
    // Add line breaks for better readability
    formatted = formatted.replace(/\n\n/g, '<br/><br/>');
    formatted = formatted.replace(/\n/g, '<br/>');
    
    return formatted;
  };

  const copyToClipboard = async (text: string, messageId: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMessageId(messageId);
      setTimeout(() => setCopiedMessageId(null), 2000);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  return (
    <div className="chat-interface">
      {/* 메시지 영역 */}
      <div className="chat-messages">
        {messages.length === 0 && !showSuggestions ? (
          <div className="empty-chat-state">
            <div className="empty-chat-icon">💬</div>
            <h3>무엇이든 물어보세요!</h3>
            <p>여행 계획, 맛집 추천, 관광지 정보 등 여행에 관한 모든 것을 도와드릴게요.</p>
          </div>
        ) : showSuggestions && messages.length === 0 ? (
          <div className="chat-suggestions">
            <h2>안녕하세요! 어디로 떠나볼까요?</h2>
            <p>AI 여행 어시스턴트가 완벽한 여행을 계획해드릴게요</p>
            <div className="suggestion-cards">
              {suggestions.map((suggestion, index) => (
                <div
                  key={index}
                  className="suggestion-card"
                  onClick={() => handleSuggestionClick(suggestion.text)}
                >
                  <div className="suggestion-icon">{suggestion.icon}</div>
                  <div className="suggestion-title">{suggestion.title}</div>
                  <div className="suggestion-text">{suggestion.text}</div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="messages-list">
            {messages.map((message) => (
              <div key={message.id} className={`message ${message.role}`}>
                <div className="message-avatar">
                  {message.role === 'user' ? '나' : 'AI'}
                </div>
                <div className="message-content">
                  <div className="message-header">
                    <span className="message-author">
                      {message.role === 'user' ? '나' : 'Compass AI'}
                    </span>
                    <span className="message-time">
                      {formatTimestamp(message.timestamp)}
                    </span>
                    {message.role === 'assistant' && (
                      <button
                        className={`copy-button ${copiedMessageId === message.id ? 'copied' : ''}`}
                        onClick={() => copyToClipboard(message.content, message.id)}
                        title="복사"
                      >
                        {copiedMessageId === message.id ? (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M20 6L9 17l-5-5"/>
                          </svg>
                        ) : (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
                          </svg>
                        )}
                      </button>
                    )}
                  </div>
                  <div 
                    className="message-text" 
                    dangerouslySetInnerHTML={{ __html: formatMessageContent(message.content) }}
                  />
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="message assistant">
                <div className="message-avatar">AI</div>
                <div className="message-content">
                  <div className="message-author">Compass AI</div>
                  <div className="message-text">
                    <div className="typing-indicator">
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* 입력 영역 */}
      <div className="chat-input-container">
        <div className="chat-input-wrapper">
          <textarea
            ref={textareaRef}
            className="chat-input"
            placeholder="여행에 대해 물어보세요..."
            value={inputMessage}
            onChange={(e) => {
              setInputMessage(e.target.value);
              adjustTextareaHeight();
            }}
            onKeyDown={handleKeyPress}
            disabled={isLoading}
            rows={1}
          />
          <button
            className="chat-send-button"
            onClick={handleSendMessage}
            disabled={isLoading || !inputMessage.trim()}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 2L11 13M22 2L15 22L11 13L2 9L22 2Z"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;