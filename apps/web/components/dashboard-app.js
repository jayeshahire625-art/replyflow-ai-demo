"use client";

import { useEffect, useMemo, useState } from "react";
import { apiRequest, getApiBaseUrl } from "../lib/api";

const navItems = ["Inbox", "CRM", "Analytics", "Settings"];
const tones = ["Professional", "Friendly", "Sales"];
const simulatedMessages = [
  "Can you share the price for a starter package?",
  "Is this available for delivery tomorrow?",
  "Please send the details and location.",
  "Wanted to check if you can help me decide."
];

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    month: "short",
    day: "numeric"
  });
}

function Toast({ toast }) {
  if (!toast) {
    return null;
  }
  return <div className={`toast ${toast.type}`}>{toast.message}</div>;
}

function LoadingCard({ label }) {
  return (
    <div className="loading-card">
      <div className="spinner" />
      <span>{label}</span>
    </div>
  );
}

function AuthForm({ mode, onSubmit, pending, switchMode }) {
  return (
    <form
      className="auth-card"
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        onSubmit({
          name: formData.get("name"),
          email: formData.get("email"),
          password: formData.get("password")
        });
      }}
    >
      <span className="eyebrow">Secure access</span>
      <h2>{mode === "login" ? "Welcome back" : "Create your workspace"}</h2>
      <p>Backend: {getApiBaseUrl()}</p>
      {mode === "signup" ? <input name="name" placeholder="Full name" required /> : null}
      <input name="email" type="email" placeholder="Email address" defaultValue="demo@replyflow.ai" required />
      <input name="password" type="password" placeholder="Password" defaultValue="Demo@12345" required />
      <button className="primary-button" disabled={pending} type="submit">
        {pending ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
      </button>
      <button className="text-button" disabled={pending} onClick={switchMode} type="button">
        {mode === "login" ? "Need an account? Sign up" : "Already have an account? Sign in"}
      </button>
    </form>
  );
}

export function DashboardApp() {
  const [authMode, setAuthMode] = useState("login");
  const [authPending, setAuthPending] = useState(false);
  const [bootPending, setBootPending] = useState(true);
  const [actionPending, setActionPending] = useState(false);
  const [data, setData] = useState(null);
  const [page, setPage] = useState("Inbox");
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [tone, setTone] = useState("Professional");
  const [previewReply, setPreviewReply] = useState("");
  const [previewSummary, setPreviewSummary] = useState("");
  const [previewTag, setPreviewTag] = useState("");
  const [aiThinking, setAiThinking] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    void bootstrap();
  }, []);

  useEffect(() => {
    if (!toast) {
      return undefined;
    }
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const activeConversation = useMemo(() => {
    const conversation = data?.inbox.find((item) => item.id === activeConversationId);
    return conversation || data?.inbox[0] || null;
  }, [activeConversationId, data]);

  useEffect(() => {
    if (!activeConversationId && data?.inbox[0]) {
      setActiveConversationId(data.inbox[0].id);
    }
  }, [activeConversationId, data]);

  async function bootstrap() {
    try {
      setBootPending(true);
      const payload = await apiRequest("/api/bootstrap");
      setData(payload);
    } catch (error) {
      if (error.status !== 401) {
        setToast({ type: "error", message: error.message });
      }
    } finally {
      setBootPending(false);
    }
  }

  async function authenticate(mode, payload) {
    try {
      setAuthPending(true);
      await apiRequest(`/api/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(payload)
      });
      await bootstrap();
      setToast({ type: "success", message: mode === "login" ? "Signed in successfully." : "Workspace created." });
    } catch (error) {
      setToast({ type: "error", message: error.message });
    } finally {
      setAuthPending(false);
    }
  }

  async function logout() {
    await apiRequest("/api/auth/logout", { method: "POST" });
    setData(null);
    setPreviewReply("");
    setPreviewSummary("");
    setPreviewTag("");
    setToast({ type: "success", message: "Signed out." });
  }

  async function withAction(action, successMessage) {
    try {
      setActionPending(true);
      const result = await action();
      if (successMessage) {
        setToast({ type: "success", message: successMessage });
      }
      return result;
    } catch (error) {
      setToast({ type: "error", message: error.message });
      return null;
    } finally {
      setActionPending(false);
      setAiThinking(false);
    }
  }

  async function animateReplyText(fullText) {
    setPreviewReply("");
    for (const character of fullText) {
      await new Promise((resolve) => window.setTimeout(resolve, 10));
      setPreviewReply((current) => current + character);
    }
  }

  function updateConversation(updatedConversation) {
    setData((current) => {
      if (!current) return current;
      const inbox = current.inbox.map((conversation) =>
        conversation.id === updatedConversation.id ? updatedConversation : conversation
      );
      const contacts = current.contacts.map((contact) =>
        contact.id === updatedConversation.id
          ? {
              ...contact,
              lastMessage: updatedConversation.lastMessage,
              tag: updatedConversation.tag
            }
          : contact
      );
      return {
        ...current,
        inbox,
        contacts,
        analytics: {
          ...current.analytics,
          totalMessages: inbox.reduce((sum, conversation) => sum + conversation.messages.length, 0),
          leadsGenerated: inbox.filter((conversation) => conversation.tag !== "General Query").length
        }
      };
    });
  }

  async function generatePreview() {
    if (!activeConversation) return;
    setAiThinking(true);
    const preview = await withAction(
      () =>
        apiRequest("/api/reply-preview", {
          method: "POST",
          body: JSON.stringify({
            conversationId: activeConversation.id,
            tone
          })
        }),
      null
    );
    if (!preview) return;
    setPreviewTag(preview.tag);
    setPreviewSummary(preview.summary);
    await animateReplyText(preview.reply);
  }

  async function sendSuggestedReply() {
    if (!activeConversation) return;
    setAiThinking(true);
    await new Promise((resolve) => window.setTimeout(resolve, 700));
    const result = await withAction(
      () =>
        apiRequest("/api/send-reply", {
          method: "POST",
          body: JSON.stringify({
            conversationId: activeConversation.id,
            tone
          })
        }),
      "Reply sent."
    );
    if (!result) return;
    updateConversation(result.conversation);
    setPreviewReply(result.generatedReply.reply);
    setPreviewSummary(result.generatedReply.summary);
    setPreviewTag(result.generatedReply.tag);
  }

  async function sendFollowUp() {
    if (!activeConversation) return;
    const result = await withAction(
      () =>
        apiRequest("/api/send-follow-up", {
          method: "POST",
          body: JSON.stringify({ conversationId: activeConversation.id })
        }),
      "Follow-up sent."
    );
    if (result) {
      updateConversation(result);
    }
  }

  async function simulateIncomingMessage() {
    if (!activeConversation) return;
    const sample = simulatedMessages[Math.floor(Math.random() * simulatedMessages.length)];
    const result = await withAction(
      () =>
        apiRequest("/api/demo-message", {
          method: "POST",
          body: JSON.stringify({
            conversationId: activeConversation.id,
            text: sample
          })
        }),
      "Incoming message received."
    );
    if (result) {
      updateConversation(result);
      if (data?.settings.autoReplyEnabled) {
        await generatePreview();
      }
    }
  }

  async function updateSettings(nextSettings) {
    const result = await withAction(
      () =>
        apiRequest("/api/settings", {
          method: "POST",
          body: JSON.stringify(nextSettings)
        }),
      "Settings saved."
    );
    if (!result) return;
    setData((current) => ({ ...current, settings: result }));
  }

  if (bootPending) {
    return (
      <main className="dashboard-loading">
        <LoadingCard label="Loading ReplyFlow workspace..." />
      </main>
    );
  }

  if (!data) {
    return (
      <main className="auth-shell">
        <div className="auth-hero">
          <span className="eyebrow">ReplyFlow AI</span>
          <h1>Production-ready SaaS demo</h1>
          <p>
            Sign in with the seeded demo account or create a new account backed by your deployed API and database.
          </p>
        </div>
        <AuthForm
          mode={authMode}
          pending={authPending}
          onSubmit={(payload) => authenticate(authMode, payload)}
          switchMode={() => setAuthMode((current) => (current === "login" ? "signup" : "login"))}
        />
        <Toast toast={toast} />
      </main>
    );
  }

  const themeClass = data.settings.darkMode ? "theme-dark" : "theme-light";

  return (
    <main className={`dashboard-shell ${themeClass}`}>
      <Toast toast={toast} />
      <aside className="sidebar">
        <div>
          <div className="brand">
            <div className="brand-mark">RF</div>
            <div>
              <h1>ReplyFlow AI</h1>
              <p>Demo Version - No API</p>
            </div>
          </div>
          <nav className="nav">
            {navItems.map((item) => (
              <button
                key={item}
                className={`nav-item ${page === item ? "active" : ""}`}
                onClick={() => setPage(item)}
                type="button"
              >
                {item}
              </button>
            ))}
          </nav>
        </div>
        <div className="sidebar-footer">
          <p>Logged in as</p>
          <strong>{data.user.name}</strong>
          <button className="text-button" onClick={logout} type="button">
            Sign out
          </button>
        </div>
      </aside>

      <section className="dashboard-content">
        {page === "Inbox" ? (
          <>
            <header className="page-header">
              <div>
                <span className="eyebrow">Unified inbox</span>
                <h2>Conversations</h2>
              </div>
              <div className="header-actions">
                <div className="stat-chip">Auto-reply {data.settings.autoReplyEnabled ? "ON" : "OFF"}</div>
                <button className="secondary-button" disabled={actionPending} onClick={simulateIncomingMessage} type="button">
                  Simulate New Message
                </button>
              </div>
            </header>

            <div className="workspace-grid">
              <div className="panel inbox-panel">
                <div className="panel-title-row">
                  <h3>All messages</h3>
                  <span>{data.inbox.length} threads</span>
                </div>
                <div className="thread-list">
                  {data.inbox.map((conversation) => (
                    <button
                      key={conversation.id}
                      className={`thread-item ${activeConversation?.id === conversation.id ? "active" : ""}`}
                      onClick={() => {
                        setActiveConversationId(conversation.id);
                        setPreviewReply("");
                        setPreviewSummary("");
                        setPreviewTag("");
                      }}
                      type="button"
                    >
                      <div className="thread-topline">
                        <strong>{conversation.senderName}</strong>
                        <span>{formatTime(conversation.timestamp)}</span>
                      </div>
                      <div className="thread-meta">
                        <span className={`channel-badge ${conversation.channel.toLowerCase()}`}>{conversation.channel}</span>
                        <span className="tag-badge">{conversation.tag}</span>
                      </div>
                      <p>{conversation.lastMessage}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="panel chat-panel">
                {activeConversation ? (
                  <>
                    <div className="chat-header">
                      <div>
                        <h3>{activeConversation.senderName}</h3>
                        <p>
                          {activeConversation.senderHandle} · {activeConversation.channel}
                        </p>
                      </div>
                      <div className="header-actions">
                        <span className="tag-badge">{previewTag || activeConversation.tag}</span>
                        <button className="secondary-button" disabled={actionPending} onClick={sendFollowUp} type="button">
                          Send Follow-Up
                        </button>
                      </div>
                    </div>

                    <div className="summary-banner">
                      <strong>Summary:</strong>
                      <span>{previewSummary || activeConversation.summary}</span>
                    </div>

                    <div className="messages">
                      {activeConversation.messages.map((message) => (
                        <div key={message.id} className={`message-row ${message.direction}`}>
                          <div className="bubble">
                            <p>{message.text}</p>
                            <span>{formatTime(message.timestamp)}</span>
                          </div>
                        </div>
                      ))}
                      {aiThinking ? (
                        <div className="thinking">
                          AI is thinking
                          <span />
                          <span />
                          <span />
                        </div>
                      ) : null}
                    </div>

                    <div className="composer">
                      <div className="tone-switcher">
                        {tones.map((toneOption) => (
                          <button
                            key={toneOption}
                            className={`tone-button ${tone === toneOption ? "active" : ""}`}
                            onClick={() => setTone(toneOption)}
                            type="button"
                          >
                            {toneOption}
                          </button>
                        ))}
                      </div>
                      <div className="reply-preview">
                        <label>Suggested reply</label>
                        <div className="reply-text">{previewReply || "Generate a rule-based reply preview."}</div>
                      </div>
                      <div className="composer-actions">
                        <button className="secondary-button" disabled={actionPending} onClick={generatePreview} type="button">
                          Generate Reply
                        </button>
                        <button className="primary-button" disabled={actionPending} onClick={sendSuggestedReply} type="button">
                          Send Suggested Reply
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="empty-state">Pick a conversation to get started.</div>
                )}
              </div>
            </div>
          </>
        ) : null}

        {page === "CRM" ? (
          <>
            <header className="page-header">
              <div>
                <span className="eyebrow">CRM Lite</span>
                <h2>Contacts</h2>
              </div>
            </header>
            <section className="panel table-panel">
              <div className="contact-table">
                <div className="table-head">
                  <span>Name</span>
                  <span>Channel</span>
                  <span>Last message</span>
                  <span>Tag</span>
                </div>
                {data.contacts.map((contact) => (
                  <div className="table-row" key={contact.id}>
                    <strong>{contact.name}</strong>
                    <span>{contact.channel}</span>
                    <span>{contact.lastMessage}</span>
                    <span className="tag-badge">{contact.tag}</span>
                  </div>
                ))}
              </div>
            </section>
          </>
        ) : null}

        {page === "Analytics" ? (
          <>
            <header className="page-header">
              <div>
                <span className="eyebrow">Mock analytics</span>
                <h2>Team performance</h2>
              </div>
            </header>
            <section className="stats-grid">
              <div className="panel stat-card">
                <span>Total messages</span>
                <strong>{data.analytics.totalMessages}</strong>
              </div>
              <div className="panel stat-card">
                <span>Response time</span>
                <strong>{data.analytics.averageResponseTime}</strong>
              </div>
              <div className="panel stat-card">
                <span>Leads generated</span>
                <strong>{data.analytics.leadsGenerated}</strong>
              </div>
            </section>
            <section className="panel chart-panel">
              <h3>Lead quality snapshot</h3>
              <div className="mock-bars">
                <div>
                  <span>Hot</span>
                  <b style={{ width: "72%" }} />
                </div>
                <div>
                  <span>Warm</span>
                  <b style={{ width: "54%" }} />
                </div>
                <div>
                  <span>Cold</span>
                  <b style={{ width: "31%" }} />
                </div>
              </div>
            </section>
          </>
        ) : null}

        {page === "Settings" ? (
          <>
            <header className="page-header">
              <div>
                <span className="eyebrow">Workspace controls</span>
                <h2>Settings</h2>
              </div>
            </header>
            <section className="settings-grid">
              <div className="panel setting-card">
                <div>
                  <h3>Auto-reply</h3>
                  <p>Let the demo suggest replies automatically for incoming messages.</p>
                </div>
                <label className="toggle">
                  <input
                    checked={data.settings.autoReplyEnabled}
                    onChange={(event) => updateSettings({ autoReplyEnabled: event.target.checked })}
                    type="checkbox"
                  />
                  <span />
                </label>
              </div>
              <div className="panel setting-card">
                <div>
                  <h3>Dark mode</h3>
                  <p>Switch the workspace theme for your team.</p>
                </div>
                <label className="toggle">
                  <input
                    checked={data.settings.darkMode}
                    onChange={(event) => updateSettings({ darkMode: event.target.checked })}
                    type="checkbox"
                  />
                  <span />
                </label>
              </div>
              <div className="panel locked-card">
                <span className="lock-pill">Locked</span>
                <h3>Upgrade to Pro (AI Replies)</h3>
                <p>Connect real channels, knowledge sources, and agentic automations when you move beyond the demo.</p>
              </div>
            </section>
          </>
        ) : null}
      </section>
    </main>
  );
}
