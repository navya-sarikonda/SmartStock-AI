import { useState } from 'react';
import { Bot, User, Copy, Check } from 'lucide-react';
import { formatDateTime } from '../../utils/formatters';

const renderInline = (text) => {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|_[^_]+_)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**')) {
      return <strong key={idx}>{token.slice(2, -2)}</strong>;
    }
    if (token.startsWith('`') && token.endsWith('`')) {
      return <code key={idx}>{token.slice(1, -1)}</code>;
    }
    if (token.startsWith('_') && token.endsWith('_')) {
      return (
        <em key={idx} style={{ color: '#64748b', fontSize: '0.82em' }}>
          {token.slice(1, -1)}
        </em>
      );
    }
    return token;
  });
};

const FormattedContent = ({ content = '' }) => {
  const blocks = content.split(/\n\n+/);
  return blocks.map((block, bIdx) => {
    const lines = block.split('\n');
    const isList = lines.every((line) => line.trim().startsWith('- '));
    if (isList) {
      return (
        <ul key={bIdx}>
          {lines.map((line, lIdx) => (
            <li key={lIdx}>{renderInline(line.trim().slice(2))}</li>
          ))}
        </ul>
      );
    }
    return (
      <p key={bIdx}>
        {lines.map((line, lIdx) => (
          <span key={lIdx}>
            {renderInline(line)}
            {lIdx < lines.length - 1 && <br />}
          </span>
        ))}
      </p>
    );
  });
};

const ChatMessageItem = ({ message }) => {
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div className={`ai-msg-row ${isUser ? 'user' : 'assistant'}`}>
      <div className={`ai-msg-avatar ${isUser ? 'user' : 'assistant'}`} aria-hidden="true">
        {isUser ? <User size={16} /> : <Bot size={17} />}
      </div>

      <div className="ai-msg-content-wrap">
        <div className={`ai-msg-bubble ${isUser ? 'user' : 'assistant'}`}>
          <FormattedContent content={message.content} />
        </div>

        <div className="ai-msg-footer">
          <span>
            {isUser
              ? 'You'
              : message.metadata?.source === 'openai'
              ? `SmartStock AI · ${message.metadata.model}`
              : 'SmartStock AI · Live Data'}{' '}
            · {formatDateTime(message.createdAt)}
          </span>
          {!isUser && (
            <button
              type="button"
              className="ai-copy-btn"
              onClick={handleCopy}
              aria-label="Copy AI reply"
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatMessageItem;
