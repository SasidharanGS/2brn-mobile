/* Chat — ask your day. category filter, message stream (empty by default),
   bottom composer. interactive: replies grounded in today's activity.
   desktop: centered prose stream. mobile: native messaging (bubbles +
   scrollable filter row + pinned composer). */
const { useState: useStateChat, useRef: useRefChat, useEffect: useEffectChat } = React;

/* multi-select category chip — accent fill when selected, removable */
const CatPill = ({ label, active, onClick }) => (
  <button type="button" onClick={onClick}
    onMouseEnter={(e) => { if (!active) { e.currentTarget.style.color = "var(--fg)"; e.currentTarget.style.borderColor = "var(--muted)"; } }}
    onMouseLeave={(e) => { if (!active) { e.currentTarget.style.color = "var(--muted)"; e.currentTarget.style.borderColor = "var(--rule)"; } }}
    style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: active ? "var(--accent)" : "none", color: active ? "var(--bg)" : "var(--muted)", border: "1px solid", borderColor: active ? "var(--accent)" : "var(--rule)", borderRadius: "var(--radius-pill)", padding: "4px 11px", cursor: "pointer", fontSize: "var(--text-2xs)", letterSpacing: "var(--tracking-snug)", fontWeight: active ? 400 : 300, fontFamily: "var(--font-sans)", whiteSpace: "nowrap", transition: "color 0.18s ease, border-color 0.18s ease" }}>
    {label}
    {active && <span aria-hidden="true" style={{ fontSize: "var(--text-xs)", lineHeight: 1, opacity: 0.85 }}>×</span>}
  </button>
);

/* one message bubble (mobile). you = filled, right; 2brn = tint, left.
   square-ish (3px, the one allowed radius) — stays in the language. */
const Bubble = ({ role, children }) => {
  const you = role === "you";
  return (
    <div style={{ display: "flex", justifyContent: you ? "flex-end" : "flex-start" }}>
      <div style={{ maxWidth: "84%", padding: "9px 13px", borderRadius: "var(--radius-pill)", fontSize: "var(--text-base)", lineHeight: "var(--leading-normal)", fontWeight: 300,
        background: you ? "var(--fg)" : "var(--ink-1)", color: you ? "var(--bg)" : "var(--fg)" }}>
        {children}
      </div>
    </div>
  );
};

const Chat = () => {
  const B = window.BRN;
  const isMobile = useIsMobile(640);
  const [msgs, setMsgs] = useStateChat([]);
  const [draft, setDraft] = useStateChat("");
  const [cats, setCats] = useStateChat([]);
  const [thinking, setThinking] = useStateChat(false);
  const streamRef = useRefChat(null);

  const toggleCat = (c) => setCats((cs) => cs.includes(c) ? cs.filter((x) => x !== c) : [...cs, c]);

  useEffectChat(() => { if (streamRef.current) streamRef.current.scrollTop = streamRef.current.scrollHeight; }, [msgs, thinking]);

  const reply = (q) => (B.cannedReplies.find((r) => r.match.test(q)) || { text: B.fallbackReply }).text;
  const send = (text) => {
    const qv = (text != null ? text : draft).trim();
    if (!qv) return;
    setMsgs((m) => [...m, { role: "you", text: qv }]);
    setDraft(""); setThinking(true);
    setTimeout(() => { setMsgs((m) => [...m, { role: "2brn", text: reply(qv) }]); setThinking(false); }, 650);
  };

  const empty = msgs.length === 0 && !thinking;

  const emptyState = (
    <div style={{ height: "100%", minHeight: isMobile ? "240px" : "320px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "var(--space-md)", textAlign: "center" }}>
      <span style={{ color: "var(--muted)", opacity: 0.5 }}><Icon name="chat" size={34} strokeWidth={1.2} /></span>
      <div style={{ fontSize: "var(--text-lg)", color: "var(--muted)", fontWeight: 300 }}>ask anything about your past activity</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-xs)", justifyContent: "center", maxWidth: "var(--measure)" }}>
        {B.suggestedPrompts.map((p) => (
          <button key={p} type="button" onClick={() => send(p)}
            onMouseEnter={(e) => { e.currentTarget.style.color = "var(--fg)"; e.currentTarget.style.borderColor = "var(--muted)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = "var(--muted)"; e.currentTarget.style.borderColor = "var(--rule)"; }}
            style={{ background: "none", border: "1px solid var(--rule)", borderRadius: "var(--radius-pill)", padding: "5px 11px", cursor: "pointer", color: "var(--muted)", transition: "color 0.2s ease, border-color 0.2s ease", fontSize: "var(--text-2xs)", letterSpacing: "var(--tracking-snug)", fontWeight: 300, fontFamily: "var(--font-sans)" }}>{p}</button>
        ))}
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <div className="brn-scroll" style={{ display: "flex", alignItems: "center", gap: "var(--space-xs)", paddingBottom: "var(--space-sm)", borderBottom: "1px solid var(--rule)", overflowX: "auto", flex: "0 0 auto" }}>
          <CatPill label="all" active={cats.length === 0} onClick={() => setCats([])} />
          {B.CATEGORIES.map((c) => <CatPill key={c} label={c} active={cats.includes(c)} onClick={() => toggleCat(c)} />)}
        </div>

        <div ref={streamRef} className="brn-scroll" style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "var(--space-md) 0", display: "flex", flexDirection: "column", gap: "var(--space-sm)" }}>
          {empty ? emptyState : (
            <>
              {msgs.map((m, i) => <Bubble key={i} role={m.role}>{m.text}</Bubble>)}
              {thinking && <Bubble role="2brn">…</Bubble>}
            </>
          )}
        </div>

        <form onSubmit={(e) => { e.preventDefault(); send(); }} style={{ display: "flex", gap: 0, border: "1px solid var(--rule)", flex: "0 0 auto" }}>
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="ask your second brain…"
            style={{ flex: 1, minWidth: 0, background: "none", border: "none", outline: "none", padding: "11px var(--space-sm)", color: "var(--fg)", fontSize: "16px", fontWeight: 300, fontFamily: "var(--font-sans)" }} />
          <button type="submit" aria-label="send"
            style={{ background: draft.trim() ? "var(--fg)" : "none", border: "none", borderLeft: "1px solid var(--rule)", padding: "0 var(--space-md)", cursor: "pointer", color: draft.trim() ? "var(--bg)" : "var(--muted)", transition: "color 0.2s ease, background 0.2s ease", display: "flex", alignItems: "center" }}>
            <Icon name="send" size={17} />
          </button>
        </form>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "var(--space-xs)", paddingBottom: "var(--space-md)", borderBottom: "1px solid var(--rule)" }}>
        <Label style={{ marginRight: "var(--space-xs)" }}>filter</Label>
        <CatPill label="all categories" active={cats.length === 0} onClick={() => setCats([])} />
        {B.CATEGORIES.map((c) => <CatPill key={c} label={c} active={cats.includes(c)} onClick={() => toggleCat(c)} />)}
      </div>

      <div ref={streamRef} className="brn-scroll" style={{ flex: 1, overflowY: "auto", padding: "var(--space-lg) 0" }}>
        {empty ? emptyState : (
          <div style={{ maxWidth: "var(--measure)", margin: "0 auto", display: "flex", flexDirection: "column", gap: "var(--space-lg)" }}>
            {msgs.map((m, i) => (
              <div key={i} style={{ display: "flex", flexDirection: "column", gap: "var(--space-xs)" }}>
                <Label>{m.role}</Label>
                <p style={{ margin: 0, fontSize: "var(--text-lg)", lineHeight: "var(--leading-loose)", fontWeight: 300, color: "var(--fg)" }}>{m.text}</p>
              </div>
            ))}
            {thinking && (
              <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-xs)" }}>
                <Label>2brn</Label>
                <p style={{ margin: 0, fontSize: "var(--text-lg)", color: "var(--muted)", fontWeight: 300 }}>…</p>
              </div>
            )}
          </div>
        )}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(); }} style={{ display: "flex", gap: 0, border: "1px solid var(--rule)", flex: "0 0 auto" }}>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="ask your second brain…"
          style={{ flex: 1, background: "none", border: "none", outline: "none", padding: "var(--space-sm) var(--space-md)", color: "var(--fg)", fontSize: "var(--text-base)", fontWeight: 300, fontFamily: "var(--font-sans)" }} />
        <button type="submit" aria-label="send"
          onMouseEnter={(e) => { e.currentTarget.style.color = "var(--bg)"; e.currentTarget.style.background = "var(--fg)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = "var(--muted)"; e.currentTarget.style.background = "none"; }}
          style={{ background: "none", border: "none", borderLeft: "1px solid var(--rule)", padding: "0 var(--space-md)", cursor: "pointer", color: "var(--muted)", transition: "color 0.2s ease, background 0.2s ease", display: "flex", alignItems: "center" }}>
          <Icon name="send" size={16} />
        </button>
      </form>
    </div>
  );
};

window.Chat = Chat;
