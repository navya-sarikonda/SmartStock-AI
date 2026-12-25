import { Bot, Sparkles, Trash2 } from 'lucide-react';
import { SUGGESTED_AI_PROMPTS } from '../../utils/constants';

const SuggestedPrompts = ({
  onSelect,
  onClear,
  disabled = false,
  messageCount = 0,
  openaiConfigured = false,
}) => {
  return (
    <aside className="ai-side-panel" aria-label="AI Assistant quick prompts and controls">
      <div className="ai-side-brand">
        <div className="ai-side-icon">
          <Bot size={20} />
        </div>
        <div>
          <strong>SmartStock AI</strong>
          <span>{openaiConfigured ? 'OpenAI Connected' : 'Live Data Mode'}</span>
        </div>
      </div>

      <div className="ai-side-section-title">Suggested Questions</div>
      <div className="ai-prompt-list">
        {SUGGESTED_AI_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="ai-prompt-btn"
            disabled={disabled}
            onClick={() => onSelect(prompt)}
          >
            <Sparkles size={13} />
            <span>{prompt}</span>
          </button>
        ))}
      </div>

      <div className="ai-side-footer">
        <div className="ai-history-stat">
          <span>Messages in history</span>
          <strong className="mono">{messageCount}</strong>
        </div>
        <button
          type="button"
          className="ai-clear-btn"
          onClick={onClear}
          disabled={disabled || messageCount === 0}
        >
          <Trash2 size={14} />
          Clear Conversation
        </button>
      </div>
    </aside>
  );
};

export default SuggestedPrompts;
