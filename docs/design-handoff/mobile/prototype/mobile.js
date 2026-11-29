/* 2brn mobile chrome — bottom tab bar + full/top sheets + the "more" sheet.
   only mounted at phone widths (BrnApp gates on useIsMobile). everything
   stays inside the design language: two colors, one accent, square edges,
   the brand's thin-line glyphs, lowercase. */
const { useState: useStateM, useEffect: useEffectM } = React;

/* the five primary destinations on the bottom bar (home lives on the wordmark;
   instructions / plugins / settings / debug live in the "more" sheet). */
const MOBILE_TABS = [
  ["chat", "chat"], ["journal", "journal"], ["blog", "blog"],
  ["timeline", "timeline"], ["insights", "insights"],
];

/* one bottom-bar item; renders differently per nav variant. */
const MobileTab = ({ id, icon, active, variant, onClick }) => {
  const color = active ? "var(--accent)" : "var(--muted)";
  return (
    <button type="button" onClick={onClick} aria-label={id} aria-current={active ? "page" : undefined}
      style={{ position: "relative", flex: "1 1 0", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: variant === "labeled" ? "4px" : 0, minHeight: "52px", background: "none", border: "none", padding: "6px 2px", cursor: "pointer", color, transition: "color 0.2s ease", fontFamily: "var(--font-sans)" }}>
      {variant === "icons" && active && (
        <span aria-hidden="true" style={{ position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)", width: "18px", height: "2px", background: "var(--accent)" }} />
      )}
      {variant !== "text" && (
        <Icon name={icon} size={variant === "icons" ? 23 : 20} strokeWidth={active ? 1.8 : 1.5} />
      )}
      {variant !== "icons" && (
        <span style={{ fontSize: variant === "text" ? "var(--text-xs)" : "0.6rem", letterSpacing: "var(--tracking-wide)", fontWeight: active ? 400 : 300, lineHeight: 1 }}>{id}</span>
      )}
    </button>
  );
};

const MobileNav = ({ route, onRoute, variant = "labeled" }) => (
  <nav className="brn-mobilenav"
    style={{ position: "fixed", left: 0, right: 0, bottom: 0, height: "var(--mobilenav-h)", paddingBottom: "env(safe-area-inset-bottom, 0px)", boxSizing: "border-box", display: "flex", alignItems: "stretch", background: "var(--bg)", borderTop: "1px solid var(--rule)", zIndex: 40 }}>
    {MOBILE_TABS.map(([id, icon]) => (
      <MobileTab key={id} id={id} icon={icon} variant={variant} active={route === id} onClick={() => onRoute(id)} />
    ))}
  </nav>
);

/* sheet — an opaque panel that slides in. no scrim (the language forbids
   rgba overlays); a transparent tap-catcher closes a partial sheet.
   from: "top" (drops under the bar, auto height) | "bottom"/"full" (covers). */
const MobileSheet = ({ from = "bottom", title, onClose, children, contentPad = true }) => {
  const top = from === "top";
  const panel = (
    <div role="dialog" aria-label={title}
      style={{ position: "fixed", left: 0, right: 0, zIndex: 60, background: "var(--bg)", boxSizing: "border-box", display: "flex", flexDirection: "column",
        ...(top
          ? { top: "var(--topbar-h)", maxHeight: "calc(100% - var(--topbar-h))", borderBottom: "1px solid var(--rule)" }
          : { top: 0, bottom: 0 }) }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 var(--space-sm)", height: "var(--topbar-h)", borderBottom: "1px solid var(--rule)", flex: "0 0 auto" }}>
        <span style={{ fontSize: "var(--text-2xs)", letterSpacing: "var(--tracking-label)", color: "var(--muted)", fontWeight: 300 }}>{title}</span>
        <button type="button" onClick={onClose} aria-label="close"
          style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "34px", height: "34px", background: "none", border: "none", cursor: "pointer", color: "var(--muted)", transition: "color 0.2s ease" }}
          onMouseEnter={(e) => (e.currentTarget.style.color = "var(--fg)")} onMouseLeave={(e) => (e.currentTarget.style.color = "var(--muted)")}>
          <Icon name="close" size={18} />
        </button>
      </div>
      <div className="brn-scroll" style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: contentPad ? "var(--space-sm)" : 0, boxSizing: "border-box" }}>
        {children}
      </div>
    </div>
  );
  return (
    <>
      <button type="button" aria-hidden="true" tabIndex={-1} onClick={onClose}
        style={{ position: "fixed", inset: 0, zIndex: 55, background: "transparent", border: "none", padding: 0, margin: 0, cursor: "default" }} />
      {panel}
    </>
  );
};

/* a tappable row in the more sheet */
const MoreRow = ({ icon, label, active, onClick }) => (
  <button type="button" onClick={onClick}
    style={{ display: "flex", alignItems: "center", gap: "var(--space-sm)", width: "100%", textAlign: "left", background: "none", border: "none", borderBottom: "1px solid var(--rule)", padding: "var(--space-sm) var(--space-xs)", cursor: "pointer", color: active ? "var(--accent)" : "var(--fg)", transition: "color 0.2s ease", fontSize: "var(--text-base)", letterSpacing: "var(--tracking-wide)", fontWeight: active ? 400 : 300, fontFamily: "var(--font-sans)" }}>
    <Icon name={icon} size={17} strokeWidth={active ? 1.7 : 1.5} />
    <span>{label}</span>
  </button>
);

const MORE_NAV = [["home", "home"], ["instructions", "instructions"], ["plugins", "plugins"], ["settings", "settings"]];

const MoreSheet = ({ route, onRoute, onOpenDebug, onClose }) => {
  const s = window.BRN.status;
  return (
    <MobileSheet from="bottom" title="more" onClose={onClose}>
      <nav style={{ display: "flex", flexDirection: "column" }}>
        {MORE_NAV.map(([id, icon]) => (
          <MoreRow key={id} icon={icon} label={id} active={route === id} onClick={() => onRoute(id)} />
        ))}
      </nav>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "var(--space-md) var(--space-xs) var(--space-sm)" }}>
        <span style={{ fontSize: "var(--text-2xs)", letterSpacing: "var(--tracking-label)", color: "var(--muted)", fontWeight: 300 }}>theme</span>
        <ThemeControl />
      </div>

      <MoreRow icon="dot" label="debug" onClick={onOpenDebug} />

      <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "var(--space-md) var(--space-xs) var(--space-xs)" }}>
        <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--accent)", flex: "0 0 auto" }} />
        <span style={{ fontSize: "var(--text-2xs)", letterSpacing: "var(--tracking-wide)", color: "var(--muted)", fontWeight: 300, fontFamily: "var(--font-mono, monospace)" }}>capturing · {s.capturing}</span>
      </div>
    </MobileSheet>
  );
};

Object.assign(window, { MobileNav, MobileSheet, MoreSheet });
