import React, { useState, useRef, useEffect } from 'react';
import { Send } from 'lucide-react';
import ChatMessage from './ChatMessage';
import LoadingIndicator from './LoadingIndicator';
import { sendQuery, checkStatus } from '../services/api'; // Import your existing API functions

const ChatInterface = () => {
  const [messages, setMessages] = useState([
    {
      id: 1,
      text: "Hi there! I'm RAGBOT, your knowledge assistant. Ask me anything about the documents I've been trained on.",
      isBot: true,
      timestamp: "07:37 PM"
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Optional: Check API status on component mount
  useEffect(() => {
    const initializeChat = async () => {
      try {
        const status = await checkStatus();
        console.log('Chatbot status:', status);
      } catch (error) {
        console.error('Failed to check chatbot status:', error);
      }
    };
    
    initializeChat();
  }, []);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage = {
      id: Date.now(),
      text: inputValue,
      isBot: false,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMessage]);
    const currentQuery = inputValue;
    setInputValue('');
    setIsLoading(true);

    // Add loading message
    const loadingMessage = {
      id: Date.now() + 1,
      text: '',
      isBot: true,
      isLoading: true
    };
    setMessages(prev => [...prev, loadingMessage]);

    // Use your existing API
    try {
      const response = await sendQuery(currentQuery, false); // You can set showSources to true if needed
      
      const botResponse = {
        id: Date.now() + 2,
        text: response.answer || response.message || response.response || 'Sorry, I could not process your request.',
        isBot: true,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => prev.filter(msg => !msg.isLoading).concat(botResponse));
      setIsLoading(false);
      
    } catch (error) {
      console.error('Error sending message:', error);
      
      const errorResponse = {
        id: Date.now() + 2,
        text: 'Sorry, I encountered an error while processing your request. Please try again.',
        isBot: true,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      
      setMessages(prev => prev.filter(msg => !msg.isLoading).concat(errorResponse));
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="chat-interface">
      {/* Header */}
      <div className="chat-header">
        <div className="header-left">
          <div className="bot-avatar-header">
            <span className="bot-icon">🤖</span>
          </div>
          <span className="bot-name">RAGBOT</span>
        </div>
        <div className="header-right">
          <span className="assistant-label">Knowledge-powered assistant</span>
        </div>
      </div>

      {/* Messages Container */}
      <div className="messages-container">
        <div className="messages-wrapper">
          {messages.map((message) => (
            <ChatMessage
              key={message.id}
              message={message.text}
              isBot={message.isBot}
              timestamp={message.timestamp}
              isLoading={message.isLoading}
            />
          ))}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="input-container">
        <div className="input-wrapper">
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask me anything..."
            className="chat-input"
            disabled={isLoading}
          />
          <button
            onClick={handleSendMessage}
            disabled={!inputValue.trim() || isLoading}
            className="send-button"
          >
            <Send size={20} />
          </button>
        </div>
        <div className="powered-by">
          Powered by RAG technology
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;