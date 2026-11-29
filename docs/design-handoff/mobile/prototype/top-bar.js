/* 2brn top bar — persistent status strip + theme control.
   desktop: left = now · top · focused% ; right = theme (sun / monitor / moon).
   mobile:  left = 2brn wordmark (→ home) + condensed status ;
            right = calendar icon (on date views) + more (•••).
   the live "now" dot uses the one accent (red) — a live, important cue. */
const { useState: useStateTop, useEffect: useEffectTop } = React;

const THEME_ICONS = [["light", "sun"], ["system", "monitor"], ["dark", "moon"]];

const ThemeControl = () => {
  const [mode, setMode] = useStateTop("light");
  useEffectTop(() => {
    const root = document.documentElement;
    if (mode === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", mode);
  }, [mode]);
  return (
    <div style={{ display: "inline-flex", border: "1px solid var(--rule)", padding: "2px" }}>
      {THEME_ICONS.map(([m, ic]) => {
        const active = mode === m;
        return (
          <button key={m} type="button" onClick={() => setMode(m)} title={m}
            style={{ background: active ? "var(--accent)" : "none", color: active ? "var(--bg)" : "var(--muted)", border: "none", padding: "5px 9px", cursor: "pointer", display: "flex", alignItems: "center", transition: "color 0.2s ease, background 0.2s ease" }}>
            <Icon name={ic} size={15} />
          </button>
        );
      })}
    </div>
  );
};

const StatusItem = ({ label, value, live }) => (
  <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
    <span style={{ fontSize: "var(--text-2xs)", letterSpacing: "var(--tracking-wide)", color: "var(--muted)", fontWeight: 300 }}>{label}</span>
    {live && <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--accent)", flex: "0 0 auto" }} />}
    <span style={{ fontSize: "var(--text-2xs)", letterSpacing: "var(--tracking-snug)", color: "var(--fg)", fontWeight: 400 }}>{value}</span>
  </div>
);

/* compact icon button used on the mobile top bar */
const TopIconButton = ({ icon, label, active, onClick }) => (
  <button type="button" onClick={onClick} aria-label={label} title={label}
    style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "38px", height: "38px", background: active ? "var(--accent)" : "none", color: active ? "var(--bg)" : "var(--muted)", border: "1px solid", borderColor: active ? "var(--accent)" : "var(--rule)", cursor: "pointer", transition: "color 0.2s ease, background 0.2s ease, border-color 0.2s ease", flex: "0 0 auto" }}>
    <Icon name={icon} size={17} />
  </button>
);

const TopBar = ({ isMobile, onHome, showCalendar, calendarOpen, onToggleCalendar, onOpenMore }) => {
  const s = window.BRN.status;
  const sep = <span style={{ width: "1px", height: "14px", background: "var(--rule)" }} />;

  if (isMobile) {
    return (
      <header style={{ height: "var(--topbar-h)", borderBottom: "1px solid var(--rule)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 var(--space-sm)", gap: "var(--space-sm)", flex: "0 0 auto", overflow: "hidden" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-sm)", minWidth: 0 }}>
          <button type="button" onClick={onHome} aria-label="home"
            style={{ background: "none", border: "none", padding: "2px 0", cursor: "pointer", fontSize: "var(--text-lg)", fontWeight: 400, letterSpacing: "var(--tracking-name)", color: "var(--fg)", fontFamily: "var(--font-sans)", flex: "0 0 auto" }}>
            2<span style={{ color: "var(--accent)" }}>brn</span>
          </button>
          <span style={{ width: "1px", height: "16px", background: "var(--rule)", flex: "0 0 auto" }} />
          <div style={{ display: "inline-flex", alignItems: "center", gap: "7px", minWidth: 0, overflow: "hidden" }}>
            <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--accent)", flex: "0 0 auto" }} />
            <span style={{ fontSize: "var(--text-2xs)", letterSpacing: "var(--tracking-snug)", color: "var(--fg)", fontWeight: 400, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{s.now}</span>
            <span className="brn-status-extra" style={{ fontSize: "var(--text-2xs)", letterSpacing: "var(--tracking-snug)", color: "var(--muted)", fontWeight: 300, whiteSpace: "nowrap" }}>· {s.focused}%</span>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flex: "0 0 auto" }}>
          {showCalendar && <TopIconButton icon="calendar" label="calendar" active={calendarOpen} onClick={onToggleCalendar} />}
          <TopIconButton icon="more" label="more" onClick={onOpenMore} />
        </div>
      </header>
    );
  }

  return (
    <header style={{ height: "var(--topbar-h)", borderBottom: "1px solid var(--rule)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 var(--content-pad)", gap: "var(--space-md)", flex: "0 0 auto", overflow: "hidden" }}>
      <div className="brn-status" style={{ display: "flex", alignItems: "center", gap: "var(--space-md)", minWidth: 0, overflow: "hidden" }}>
        <StatusItem label="now" value={s.now} live />
        <span className="brn-status-extra" style={{ display: "inline-flex", alignItems: "center", gap: "var(--space-md)", minWidth: 0 }}>
          {sep}
          <StatusItem label="top" value={s.top} />
        </span>
        <span className="brn-status-extra" style={{ display: "inline-flex", alignItems: "center", gap: "var(--space-md)" }}>
          {sep}
          <StatusItem label="focused" value={`${s.focused}%`} />
        </span>
      </div>
      <ThemeControl />
    </header>
  );
};

Object.assign(window, { TopBar, ThemeControl });
