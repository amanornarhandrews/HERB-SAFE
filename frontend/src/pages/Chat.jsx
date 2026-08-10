import { useState, useRef, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import InteractionResultCard from '../components/InteractionResultCard';
import ChatSidebar from '../components/ChatSidebar';
import AuthDialog from '../components/AuthDialog';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import './Chat.css';
import { useLanguage } from '../context/LanguageContext';


const WELCOME = (language = "en") => ({
 role:"assistant",
 text:
 language === "tw"
 ?
 "Akyia! Me ne HerbSafe boafo. Mebetumi aboa wo ahwɛ nkitahodi a ɛda nnuru ne nnuru a wɔyɛ fi afifide mu ntam."
 :
 "Hi, I'm the HerbSafe assistant. Ask me about herb-drug interactions or herbal medicines."
});


const QUICK_PROMPTS = (language = "en") =>
  language === "tw"
    ? [
      'Metumi de Moringa afra Metformin anaa?',
      'Dɛn na wɔde Akakaduro yɛ?',
      'Sobolo ne Warfarin yɛ ahobammɔ anaa?',
    ]
    : [
      'Can I take Moringa with Metformin?',
      'What is Ginger used for?',
      'Is Sobolo safe with Warfarin?',
    ];

function extractSuggestions(res) {
  // herb_info / drug_info intents return suggestions at the top level;
  // a failed interaction check nests them inside result.herbSuggestions / result.drugSuggestions.
  if (res.suggestions && res.suggestions.length > 0) return res.suggestions;
  if (res.result?.herbSuggestions?.length > 0) return res.result.herbSuggestions;
  if (res.result?.drugSuggestions?.length > 0) return res.result.drugSuggestions;
  return [];
}

const newSessionId = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `s-${Date.now()}`;

export default function Chat() {
  const { user, isGuest } = useAuth();
  const { language } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();

  const [messages, setMessages] = useState([WELCOME(language)]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);


  // History (signed-in only)
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  // Small, transient feedback for history actions that fail silently
  // otherwise (e.g. a delete that doesn't reach the server).
  const [historyError, setHistoryError] = useState(null);

  const scrollRef = useRef(null);
  const textareaRef = useRef(null);
  const sessionId = useRef(newSessionId());

  const refreshConversations = useCallback(async () => {
    if (!user) {
      setConversations([]);
      return;
    }
    setHistoryLoading(true);
    try {
      setConversations(await api.listConversations());
    } catch {
      /* history is a bonus - never block the chat because it failed to load */
    } finally {
      setHistoryLoading(false);
    }
  }, [user]);

  // Load history on sign-in; clear the thread pointer on sign-out so a guest
  // never keeps writing into someone else's saved conversation.
  useEffect(() => {
    refreshConversations();
    if (!user) setConversationId(null);
  }, [user, refreshConversations]);

  // MobileNavDrawer can't reach into this page's state directly, so a
  // "New chat" / history tap there navigates here with router state instead;
  // this just forwards that intent into the existing functions below.
  useEffect(() => {
    const state = location.state;
    if (!state) return;
    if (state.openConversationId) openConversation(state.openConversationId);
    else if (state.newChat) startNewChat();
    // Consume the intent once so it doesn't replay on a later re-render
    // (e.g. a back/forward navigation landing on the same history entry).
    navigate(location.pathname, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, sending]);

  // Grow the composer with its content instead of scrolling a one-line input.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [input]);


  async function sendText(text) {
    setMessages((m) => [...m, { role: 'user', text }]);
    setSending(true);
    try {
      const res = await api.sendChatMessage(
        sessionId.current,
        text,
        conversationId,
        language,
      );
      setMessages((m) => [
        ...m,
        { role: 'assistant', text: res.reply, result: res.result || null, suggestions: extractSuggestions(res) },
      ]);

      // The server opens a thread on the first saved turn and echoes its id.
      if (res.conversationId && res.conversationId !== conversationId) {
        setConversationId(res.conversationId);
      }
      if (res.conversationId) refreshConversations();
    } catch (err) {
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          text: language === 'tw'
            ? `Biribi ankɔ yiye: ${err.message}`
            : `Something went wrong: ${err.message}`,
          error: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  function startNewChat() {
    setMessages([WELCOME(language)]);
    setConversationId(null);
    setInput('');
    // A fresh session id clears server-side slot filling too, so the new chat
    // does not inherit a half-answered question from the previous one.
    sessionId.current = newSessionId();
    setSidebarOpen(false);
  }

  async function openConversation(id) {
    setSidebarOpen(false);
    if (id === conversationId) return;
    setSending(true);
    try {
      const { messages: saved } = await api.getConversation(id);
      setMessages(saved.length ? saved : [WELCOME(language)]);
      setConversationId(id);
      sessionId.current = newSessionId();
    } catch (err) {
      setMessages([
        {
          role: 'assistant',
          text: language === 'tw'
            ? `Yɛantumi ammue saa nkɔmmɔbɔ no: ${err.message}`
            : `Could not open that chat: ${err.message}`,
          error: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  async function deleteConversation(id) {
    try {
      await api.deleteConversation(id);
      setConversations((list) => list.filter((c) => c.id !== id));
      if (id === conversationId) startNewChat();
    } catch {
      setHistoryError(
        language === "tw"
          ? "Yɛrentumi mpopa nkɔmmɔbɔ yi. Yɛsrɛ wo, san yɛ bio."
          : "Unable to delete this conversation. Please try again."
      );
      setTimeout(() => setHistoryError(null), 4000);
    }
  }

  async function handleSend(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    setInput('');
    await sendText(text);
  }

  function handleKeyDown(e) {
    // Enter sends, Shift+Enter makes a new line.
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    }
  }

  function pickSuggestion(item) {
    const value = item.herb_name || item.drug_name;
    sendText(value);
  }

  return (
    <div className="chat-shell">
      <ChatSidebar
        open={sidebarOpen}
        conversations={conversations}
        activeId={conversationId}
        loading={historyLoading}
        isGuest={isGuest}
        language={language}
        onSelect={openConversation}
        onNew={startNewChat}
        onDelete={deleteConversation}
        onClose={() => setSidebarOpen(false)}
        onSignIn={() => setAuthOpen(true)}
      />

      <AuthDialog
        open={authOpen}
        initialMode="signup"
        language={language}
        onClose={() => setAuthOpen(false)}
      />

      <div className="chat">
        <div className="chat__toolbar">
          <div className="chat__toolbar-main">
            <button
              type="button"
              className="chat__menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Show chat history"
            >
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <span
              className="chat__avatar chat__avatar--brand"
              aria-hidden="true"
            >
              🌿
            </span>
            <h2>{language === "tw" ? "Bisa HerbSafe" : "Ask HerbSafe"}</h2>

           </div>
          <span className="chat__hint">
            <span className="chat__hint-dot" aria-hidden="true" />
            {isGuest
              ? language === "tw" ? "Wɔnkora" : "Not saved"
              : language === "tw" ? "Yɛrekora wɔ wo akawnt mu" : "Saving to your account"}
          </span>
        </div>

        {historyError && (
          <p className="chat__history-error" role="alert">
            {historyError}
          </p>
        )}

        <div className="chat__thread" ref={scrollRef}>
          {/* Suggestions live inside the thread so they scroll away with the
            conversation instead of permanently occupying vertical space. */}
          {messages.length === 1 && (
            <div className="chat__prompts">
              {QUICK_PROMPTS(language).map((prompt, i) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendText(prompt)}
                  disabled={sending}
                  style={{ "--i": i }}
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i} className={`chat__row chat__row--${m.role}`}>
              <span
                className={`chat__avatar chat__avatar--${m.role}`}
                aria-hidden="true"
              >
                {m.role === "assistant" ? "🌿" : "🙂"}
              </span>
              <div
                className={`chat__bubble chat__bubble--${m.role}${m.error ? " is-error" : ""}`}
              >
                <span className="chat__bubble-role">
                  {m.role === "assistant" ? "HerbSafe" : language === "tw" ? "Wo" : "You"}
                </span>

                <div className="chat__markdown">
  <ReactMarkdown>
    {m.text}
  </ReactMarkdown>
</div>

              {m.result && (
              <div className="chat__result">
                <InteractionResultCard
                  result={m.result}
                  language={language}
                />
              </div>
            )}



                {m.suggestions && m.suggestions.length > 0 && (
                  <div className="chat__suggestions">
                    {m.suggestions.map((s, si) => (
                      <button
                        key={s.herb_id || s.drug_id}
                        onClick={() => pickSuggestion(s)}
                        style={{ "--i": si }}
                      >
                        {s.herb_name || s.drug_name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {sending && (
            <div className="chat__row chat__row--assistant">
              <span
                className="chat__avatar chat__avatar--assistant"
                aria-hidden="true"
              >
                🌿
              </span>
              <div className="chat__bubble chat__bubble--assistant chat__bubble--typing">
                <span className="chat__bubble-role">HerbSafe</span>
                <span className="chat__dots" aria-label="HerbSafe is typing">
                  <i /> <i /> <i />
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="chat__composer">
          <form className="chat__input" onSubmit={handleSend}>
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              placeholder={
                language === "tw"
                  ? "Bisa afifide aduro ne aduro ho asɛm…"
                  : "Ask about a herb and a medication…"
              }
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={sending}
              aria-label={language === "tw" ? "Wo nkra" : "Your message"}
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label={language === "tw" ? "Fa nkra no kɔ" : "Send message"}
            >
              <svg
                viewBox="0 0 24 24"
                width="19"
                height="19"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4.5 12h14M12.5 5.5 19 12l-6.5 6.5" />
              </svg>
            </button>
          </form>
          <p className="chat__disclaimer">
            {language === "tw"
              ? "Eyi yɛ nhwɛso data ma adesua nkutoo. Bisa oduruyɛfo anaa apɔwmuden ho ɔbenfo ansa na woayɛ gyinae."
              : (
                <>
                  Demo dataset for educational purposes &middot; not a substitute for
                  professional medical advice
                </>
              )}
          </p>
        </div>
      </div>
    </div>
  );
}


