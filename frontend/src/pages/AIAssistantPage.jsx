import { useEffect, useRef, useState } from 'react';
import { Bot, Send, Sparkles } from 'lucide-react';
import { aiService } from '../services/aiService';
import { useToast } from '../context/ToastContext';
import Badge from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ConfirmDeleteModal from '../components/common/ConfirmDeleteModal';
import ChatMessageItem from '../components/ai/ChatMessageItem';
import SuggestedPrompts from '../components/ai/SuggestedPrompts';
import { SUGGESTED_AI_PROMPTS } from '../utils/constants';

const AIAssistantPage = () => {
  const { showToast } = useToast();
  const [messages, setMessages] = useState([]);
  const [openaiConfigured, setOpenaiConfigured] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [prompt, setPrompt] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const res = await aiService.getHistory();
        setMessages(res.data?.messages || []);
        setOpenaiConfigured(Boolean(res.data?.openaiConfigured));
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    };
    loadHistory();
  }, [showToast]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleSend = async (textToSend) => {
    const content = (textToSend ?? prompt).trim();
    if (!content || sending) return;

    const optimisticId = `temp-${Date.now()}`;
    const optimisticMsg = {
      _id: optimisticId,
      role: 'user',
      content,
      createdAt: new Date().toISOString(),
    };

    setPrompt('');
    setSending(true);
    setMessages((prev) => [...prev, optimisticMsg]);

    try {
      const res = await aiService.sendMessage(content);
      setMessages((prev) => [
        ...prev.filter((m) => m._id !== optimisticId),
        res.data.userMessage,
        res.data.assistantMessage,
      ]);
      setOpenaiConfigured(Boolean(res.data.openaiConfigured));
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m._id !== optimisticId));
      setPrompt(content);
      showToast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  const handleClearConfirmed = async () => {
    try {
      await aiService.clearHistory();
      setMessages([]);
      setClearModalOpen(false);
      showToast('Conversation cleared.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      <div className="ai-workspace">
        <SuggestedPrompts
          onSelect={handleSend}
          onClear={() => setClearModalOpen(true)}
          disabled={sending}
          messageCount={messages.length}
          openaiConfigured={Boolean(openaiConfigured)}
        />

        <section className="ai-chat-main" aria-label="SmartStock AI Assistant chat">
          <header className="ai-chat-header">
            <div className="ai-chat-header-title">
              <div className="ai-header-avatar">
                <Bot size={18} />
              </div>
              <div>
                <h2>SmartStock AI Assistant</h2>
                <p>Ask questions grounded in your live MongoDB Atlas inventory</p>
              </div>
            </div>
            {openaiConfigured !== null && (
              <Badge variant={openaiConfigured ? 'success' : 'info'} dot>
                {openaiConfigured ? 'OpenAI GPT Active' : 'Live Data Fallback'}
              </Badge>
            )}
          </header>

          <div className="ai-thread">
            {loading ? (
              <LoadingSpinner label="Loading conversation history..." />
            ) : messages.length === 0 ? (
              <div className="ai-welcome">
                <div className="ai-welcome-badge">
                  <Bot size={28} />
                </div>
                <h3>How can I help with your inventory today?</h3>
                <p>
                  Ask me about low-stock products, out-of-stock risks, reorder quantities, recent
                  transactions, category totals, or a full warehouse summary.
                </p>

                <div className="ai-welcome-grid">
                  {SUGGESTED_AI_PROMPTS.map((question) => (
                    <button
                      key={question}
                      type="button"
                      className="ai-welcome-card"
                      onClick={() => handleSend(question)}
                    >
                      <Sparkles size={15} />
                      <span>{question}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => <ChatMessageItem key={msg._id} message={msg} />)
            )}

            {sending && (
              <div className="ai-msg-row assistant" role="status" aria-live="polite">
                <div className="ai-msg-avatar assistant" aria-hidden="true">
                  <Bot size={17} />
                </div>
                <div className="ai-typing-bubble">
                  <span className="ai-dots" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span>Analyzing live inventory data...</span>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          <div className="ai-composer-shell">
            <form
              className="ai-composer-box"
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
            >
              <textarea
                rows={1}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask SmartStock AI about stock levels, reorders, or transactions..."
                disabled={sending}
                aria-label="Message SmartStock AI Assistant"
              />
              <button
                type="submit"
                className="ai-send-btn"
                disabled={sending || !prompt.trim()}
                aria-label="Send message"
              >
                <Send size={17} />
              </button>
            </form>
            <p className="ai-composer-hint">
              Press Enter to send · Shift+Enter for new line · Powered by live MongoDB data &amp;
              OpenAI API
            </p>
          </div>
        </section>
      </div>

      <ConfirmDeleteModal
        isOpen={clearModalOpen}
        onClose={() => setClearModalOpen(false)}
        onConfirm={handleClearConfirmed}
        title="Clear Conversation"
        itemName="your entire chat history"
        description="This permanently removes your saved SmartStock AI conversation history from MongoDB Atlas."
      />
    </>
  );
};

export default AIAssistantPage;
