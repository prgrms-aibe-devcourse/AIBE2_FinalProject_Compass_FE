import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './MainPage.css';
import ChatInterface from '../components/ChatInterface';
import chatService, { ChatThread, Message } from '../services/chatService';
import tripService, { Trip } from '../services/tripService';
import authService from '../services/authService';

interface ChatOption {
  id: string;
  icon: string;
  title: string;
  description: string;
}

const MainPage: React.FC = () => {
  const navigate = useNavigate();
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [chatThreads, setChatThreads] = useState<ChatThread[]>([]);
  const [recentTrips, setRecentTrips] = useState<Trip[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<number>(1); // TODO: Get from auth context
  const [showChatInterface, setShowChatInterface] = useState(false);
  const [currentThreadId, setCurrentThreadId] = useState<string | undefined>(undefined);

  // Load user data and recent chats on component mount
  useEffect(() => {
    loadUserData();
    
    // Refresh chat threads every 30 seconds to get latest updates
    const interval = setInterval(() => {
      loadUserData();
    }, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const loadUserData = async () => {
    try {
      // Check authentication
      if (!authService.isAuthenticated()) {
        navigate('/login');
        return;
      }

      // TODO: Get actual user ID from auth context
      const userId = 1; // MOCK: Using hardcoded user ID
      setCurrentUserId(userId);

      // Load chat threads (REQ-CHAT-002: ✅ IMPLEMENTED)
      const threads = await chatService.getThreads(userId, 0, 20);
      setChatThreads(threads);

      // Load recent trips (REQ-TRIP-003: ✅ IMPLEMENTED)
      const trips = await tripService.getTripsByUserId(userId);
      setRecentTrips(trips);
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const chatOptions: ChatOption[] = [
    {
      id: 'jeju',
      icon: '🏝️',
      title: '제주도 여행',
      description: '한국의 하와이에서 힐링'
    },
    {
      id: 'busan',
      icon: '🍜',
      title: '부산 맛집',
      description: '돼지국밥부터 밀면까지'
    },
    {
      id: 'gyeongju',
      icon: '🏛️',
      title: '경주 역사',
      description: '천년 고도의 문화유산'
    },
    {
      id: 'camping',
      icon: '🚗',
      title: '당일치기',
      description: '가까운 곳에서 즐기기'
    }
  ];

  const handleChatSelect = async (id: string) => {
    setSelectedChat(id);
    setShowChatInterface(true);
    
    // Create a new chat thread with initial context
    try {
      setIsLoading(true);
      
      // REQ-CHAT-001: ❌ NOT IMPLEMENTED - Using MOCK
      const thread = await chatService.createThread({
        userId: currentUserId,
        initialMessage: `${chatOptions.find(opt => opt.id === id)?.title} 관련 문의`
      });
      
      setCurrentThreadId(thread.id);
      setChatThreads(prev => [thread, ...prev]);
    } catch (error) {
      console.error('Error creating chat thread:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;
    
    setShowChatInterface(true);
    setInputMessage('');
  };

  const [isNewChat, setIsNewChat] = useState(false);
  
  const handleNewChat = () => {
    setCurrentThreadId(undefined);
    setShowChatInterface(true);
    setIsNewChat(true);
    setTimeout(() => setIsNewChat(false), 100);
  };

  const handleThreadClick = async (threadId: string) => {
    setCurrentThreadId(threadId);
    setShowChatInterface(true);
    setIsNewChat(false);
    
    // Reload chat threads to update the list
    try {
      const threads = await chatService.getThreads(currentUserId, 0, 20);
      setChatThreads(threads);
    } catch (error) {
      console.error('Error reloading threads:', error);
    }
  };

  return (
    <div className="main-container">
      {/* Main Layout */}
      <div className="main-layout">
        {/* Sidebar */}
        <div className="sidebar">
          {/* Logo */}
          <div className="sidebar-logo">
            <button className="logo-button" onClick={() => {
              setShowChatInterface(false);
              setCurrentThreadId(undefined);
              setSelectedChat(null);
            }}>
              <span className="logo-icon">✈️</span>
              <span className="logo-text">Compass</span>
            </button>
          </div>
          
          <div className="sidebar-header">
          <button className="new-chat-btn" onClick={handleNewChat}>
            <span className="btn-icon">+</span>
            <span>새 채팅</span>
          </button>
        </div>

        <div className="sidebar-section">
          <div className="section-title">최근 대화</div>
          {chatThreads.length > 0 ? (
            <div className="recent-chats">
              {/* REQ-CHAT-002: ❌ NOT IMPLEMENTED - Using MOCK DATA */}
              {chatThreads.map((thread) => (
                <button
                  key={thread.id}
                  className={`recent-chat-item ${currentThreadId === thread.id ? 'active' : ''}`}
                  onClick={() => handleThreadClick(thread.id)}
                >
                  <div className="chat-item-title">{thread.title}</div>
                  <div className="chat-item-preview">{thread.lastMessage}</div>
                  <div className="chat-item-time">
                    {thread.lastMessageAt ? new Date(thread.lastMessageAt).toLocaleDateString() : ''}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="empty-recent">
              <span className="empty-icon">💬</span>
              <span className="empty-text">최근 대화가 없습니다</span>
            </div>
          )}
        </div>

        <div className="sidebar-section">
          <div className="section-title">바로가기</div>
          <div className="quick-links">
            <button 
              className="quick-link-item"
              onClick={() => {
                // REQ-TRIP-003: ✅ IMPLEMENTED
                console.log('Recent trips:', recentTrips);
                // navigate('/trips');
              }}
            >
              <span className="link-icon">✈️</span>
              <span>내 여정 ({recentTrips.length})</span>
            </button>
            <button className="quick-link-item">
              <span className="link-icon">📅</span>
              <span>캘린더</span>
            </button>
          </div>
        </div>

        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="user-avatar">김</div>
            <div className="user-info">
              <div className="user-name">김여행</div>
              <div className="user-email">kimtravel@example.com</div>
            </div>
            <button 
              className="logout-button"
              onClick={() => {
                authService.logout();
                navigate('/login');
              }}
              style={{
                marginTop: '10px',
                padding: '8px 16px',
                backgroundColor: '#ff4444',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              로그아웃
            </button>
          </div>
        </div>
      </div>

        {/* Main Content */}
        <div className="main-content">
          {showChatInterface ? (
            <ChatInterface 
              threadId={currentThreadId} 
              onNewChat={handleNewChat}
              isNewChat={isNewChat}
              onThreadUpdate={async () => {
                // Reload chat threads when a message is sent
                const threads = await chatService.getThreads(currentUserId, 0, 20);
                setChatThreads(threads);
              }}
            />
          ) : (
            <>
              <div className="welcome-section">
                <h1 className="welcome-title">
                  안녕하세요! 어디로 떠나볼까요? 
                  <span className="welcome-emoji">🌍</span>
                </h1>
                <p className="welcome-subtitle">
                  AI 여행 어시스턴트가 완벽한 여행을 계획해드릴게요
                </p>
              </div>

              <div className="chat-options-grid">
                {chatOptions.map((option) => (
                  <button
                    key={option.id}
                    className={`chat-option-card ${selectedChat === option.id ? 'selected' : ''}`}
                    onClick={() => handleChatSelect(option.id)}
                  >
                    <div className="option-icon">{option.icon}</div>
                    <div className="option-title">{option.title}</div>
                    <div className="option-description">{option.description}</div>
                  </button>
                ))}
              </div>

              <div className="input-section">
                <div className="input-container">
                  <button 
                    className="attach-button"
                    onClick={() => console.log('Image upload clicked')}
                    disabled={isLoading}
                    title="이미지"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                      <circle cx="8.5" cy="8.5" r="1.5"/>
                      <polyline points="21 15 16 10 5 21"/>
                    </svg>
                  </button>
                  <input
                    type="text"
                    placeholder="여행에 대해 물어보세요..."
                    className="chat-input"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    disabled={isLoading}
                  />
                  <div className="input-actions">
                    <button 
                      className={`send-button ${inputMessage.trim() ? 'ready' : ''}`}
                      onClick={handleSendMessage}
                      disabled={isLoading || !inputMessage.trim()}
                    >
                      <span>{isLoading ? '⏳' : '➤'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div> {/* End of main-layout */}
    </div>
  );
};

export default MainPage;