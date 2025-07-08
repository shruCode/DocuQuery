import React from 'react';
import LoadingIndicator from './LoadingIndicator';

const ChatMessage = ({ message, isBot, timestamp, isLoading }) => {
  return (
    <div className={`message-container ${isBot ? 'bot-message' : 'user-message'}`}>
      {isBot && (
        <div className="bot-avatar">
          <div className="avatar-circle">
            <span className="bot-icon">🤖</span>
          </div>
        </div>
      )}
      <div className="message-content">
        {isLoading ? (
          <LoadingIndicator />
        ) : (
          <>
            <div className="message-text">{message}</div>
            {timestamp && <div className="message-time">{timestamp}</div>}
          </>
        )}
      </div>
    </div>
  );
};

export default ChatMessage;