/* 2brn app shell — desktop: fixed sidebar + topbar + routed content + right
   panels (calendar / debug). mobile (≤640): sidebar hides, a bottom tab bar
   takes over, calendar drops from a top-right icon, and a "more" sheet holds
   the secondary screens + theme + debug + capturing. + Tweaks. */
const { useState: useStateApp, useEffect: useEffectApp } = React;

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "contrast": "normal",
  "hours": "bars",
  "accent": "muted red",
  "numbers": "regular",
  "mnav": "labeled"
}/*EDITMODE-END*/;

const CONTRAST_STRENGTH = { soft: "0.78", normal: "1", strong: "1.3" };
const CALENDAR_ROUTES = ["chat", "journal", "blog", "timeline", "insights"];

const SCREENS = {
  home: (go) => <Home onRoute={go} />,
  chat: () => <Chat />,
  journal: () => <Journal />,
  blog: () => <Blog />,
  timeline: () => <Timeline />,
  insights: () => <Insights />,
  instructions: () => <Instructions />,
  plugins: () => <Plugins />,
  settings: () => <Settings />,
};
const FILL_ROUTES = ["chat", "plugins", "timeline"];

/* read-only URL params let the phone-frame preview pin each frame to a nav
   variant + start screen without touching the shared (persisted) tweaks. */
const URL_PARAMS = (() => { try { return new URLSearchParams(window.location.search); } catch (e) { return new URLSearchParams(); } })();

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const isMobile = useIsMobile(640);
  const [route, setRoute] = useStateApp(URL_PARAMS.get("route") || "home");
  const [calendarOpen, setCalendarOpen] = useStateApp(false);
  const [debugOpen, setDebugOpen] = useStateApp(false);
  const [moreOpen, setMoreOpen] = useStateApp(false);

  useEffectApp(() => {
    document.documentElement.style.setProperty("--ramp-strength", CONTRAST_STRENGTH[t.contrast] || "1");
  }, [t.contrast]);

  useEffectApp(() => {
    if (t.accent === "off") document.documentElement.style.setProperty("--accent", "var(--muted)");
    else document.documentElement.style.removeProperty("--accent");
  }, [t.accent]);

  const showCalendar = CALENDAR_ROUTES.includes(route);
  const calOpen = showCalendar && calendarOpen;
  const mnav = URL_PARAMS.get("nav") || t.mnav;
  const go = (r) => { setRoute(r); setMoreOpen(false); if (!CALENDAR_ROUTES.includes(r)) setCalendarOpen(false); };

  const ctx = { density: t.hours, numbers: t.numbers, showTitles: true };

  return (
    <BrnCtx.Provider value={ctx}>
      <Sidebar route={route} onRoute={go}
        showCalendar={showCalendar} calendarOpen={calOpen} onToggleCalendar={() => setCalendarOpen((v) => !v)}
        debugOpen={debugOpen} onToggleDebug={() => setDebugOpen((v) => !v)} />

      <div className="brn-main">
        <TopBar isMobile={isMobile}
          onHome={() => go("home")}
          showCalendar={showCalendar} calendarOpen={calOpen} onToggleCalendar={() => setCalendarOpen((v) => !v)}
          onOpenMore={() => setMoreOpen(true)} />
        <div className="brn-row">
          <div className="brn-content" data-fill={FILL_ROUTES.includes(route)} key={route}>
            {(SCREENS[route] || SCREENS.home)(go)}
          </div>
          {!isMobile && calOpen && <CalendarPanel onClose={() => setCalendarOpen(false)} />}
          {!isMobile && debugOpen && <DebugPanel onClose={() => setDebugOpen(false)} />}
        </div>
      </div>

      {isMobile && <MobileNav route={route} onRoute={go} variant={mnav} />}

      {isMobile && calOpen && (
        <MobileSheet from="top" title="calendar" onClose={() => setCalendarOpen(false)}>
          <CalendarPanel mobile onClose={() => setCalendarOpen(false)} />
        </MobileSheet>
      )}

      {isMobile && moreOpen && (
        <MoreSheet route={route} onRoute={go}
          onOpenDebug={() => { setMoreOpen(false); setDebugOpen(true); }}
          onClose={() => setMoreOpen(false)} />
      )}

      {isMobile && debugOpen && (
        <MobileSheet from="bottom" title="debug" onClose={() => setDebugOpen(false)} contentPad={false}>
          <DebugPanel mobile onClose={() => setDebugOpen(false)} />
        </MobileSheet>
      )}

      <TweaksPanel>
        <TweakSection label="State encoding" />
        <TweakRadio label="Ramp contrast" value={t.contrast} options={["soft", "normal", "strong"]} onChange={(v) => setTweak("contrast", v)} />
        <TweakRadio label="Hour-of-day" value={t.hours} options={["bars", "blocks", "dots"]} onChange={(v) => setTweak("hours", v)} />
        <TweakSection label="Accent" />
        <TweakRadio label="Accent" value={t.accent} options={["muted red", "off"]} onChange={(v) => setTweak("accent", v)} />
        <TweakSection label="Type" />
        <TweakRadio label="Numbers" value={t.numbers} options={["light", "regular"]} onChange={(v) => setTweak("numbers", v)} />
        <TweakSection label="Mobile (≤640px)" />
        <TweakRadio label="Bottom nav" value={t.mnav} options={["labeled", "icons", "text"]} onChange={(v) => setTweak("mnav", v)} />
      </TweaksPanel>
    </BrnCtx.Provider>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
