import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity, BarChart3, Bell, ChevronDown, ChevronRight,
  CircleDollarSign, Crown, LayoutDashboard, Menu, Search,
  Settings, Shield, Sparkles, Trophy, Users, X, Zap,
  ArrowUpRight, ArrowDownRight, RefreshCw
} from "lucide-react";
import "./style.css";

function App() {
  const [activeTab, setActiveTab] = useState("Dashboard");
  const [leagueId, setLeagueId] = useState("");
  const [league, setLeague] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [jarvisInput, setJarvisInput] = useState("");

  const navigation = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "My Leagues", icon: Users },
    { name: "Matchups", icon: Trophy },
    { name: "Trade Centre", icon: CircleDollarSign },
    { name: "Player Analytics", icon: BarChart3 },
    { name: "Dynasty Hub", icon: Crown },
  ];

  async function connectLeague() {
    if (!leagueId.trim()) {
      setError("Enter a Sleeper league ID first.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `https://api.sleeper.app/v1/league/${leagueId.trim()}`
      );

      if (!response.ok) throw new Error("League not found. Check the ID.");

      const data = await response.json();

      if (!data || !data.league_id) {
        throw new Error("That league ID did not return valid league data.");
      }

      setLeague(data);
      setActiveTab("My Leagues");
    } catch (err) {
      setError(err.message || "Could not connect to Sleeper.");
    } finally {
      setLoading(false);
    }
  }

  const StatCard = ({ label, value, detail, icon: Icon }) => (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <Icon size={19} />
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-detail">{detail}</div>
    </div>
  );

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon"><Trophy size={23} /></div>
          <div>
            <strong>FOURTH <span>&</span> GOAL</strong>
            <small>FANTASY INTELLIGENCE</small>
          </div>
          <button className="mobile-close" onClick={() => setMobileMenu(false)}>
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-label">WORKSPACE</div>
        <nav>
          {navigation.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={`nav-item ${activeTab === name ? "active" : ""}`}
              onClick={() => {
                setActiveTab(name);
                setMobileMenu(false);
              }}
            >
              <Icon size={19} />
              <span>{name}</span>
              {activeTab === name && <ChevronRight size={16} />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="jarvis-mini">
            <div className="jarvis-icon"><Sparkles size={18} /></div>
            <div>
              <strong>JARVIS AI</strong>
              <small>Your football intelligence</small>
            </div>
            <span className="online-dot" />
          </div>
          <button className="nav-item">
            <Settings size={19} />
            <span>Settings</span>
          </button>
          <div className="version">FOURTH & GOAL · 1.0</div>
        </div>
      </aside>

      {mobileMenu && (
        <div className="mobile-overlay" onClick={() => setMobileMenu(false)} />
      )}

      <main className="main-content">
        <header className="topbar">
          <button className="menu-button" onClick={() => setMobileMenu(true)}>
            <Menu size={22} />
          </button>
          <div className="breadcrumb">FOURTH & GOAL <ChevronRight size={14} /> <strong>{activeTab.toUpperCase()}</strong></div>
          <div className="top-actions">
            <span className="season-pill">2026 SEASON</span>
            <button className="icon-button"><Bell size={19} /></button>
            <div className="avatar">GM</div>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow"><span className="live-dot" /> YOUR COMPETITIVE EDGE</div>
              <h1>{activeTab === "Dashboard" ? "The Front Office." : activeTab}</h1>
              <p>Every decision matters. Make yours count.</p>
            </div>
            <div className="date-label">FANTASY FOOTBALL · 2026</div>
          </section>

          {activeTab === "Dashboard" && (
            <>
              <section className="hero-panel">
                <div className="hero-content">
                  <div className="hero-tag"><Zap size={14} /> THE NEXT LEVEL STARTS HERE</div>
                  <h2>Build your<br /><span>championship.</span></h2>
                  <p>Connect your Sleeper leagues. Get the data, insights, and edge to run your league.</p>
                  <button className="primary-button" onClick={() => setActiveTab("My Leagues")}>
                    CONNECT A LEAGUE <ChevronRight size={17} />
                  </button>
                </div>
                <div className="hero-graphic">
                  <div className="graphic-ring ring-one" />
                  <div className="graphic-ring ring-two" />
                  <div className="graphic-ball"><Trophy size={62} /></div>
                  <div className="graphic-label">BUILT TO WIN</div>
                </div>
              </section>

              <div className="section-heading">
                <div><span className="section-kicker">YOUR CONTROL ROOM</span><h2>League overview</h2></div>
                <span className="muted-label">LIVE DATA WHEN CONNECTED</span>
              </div>

              <section className="stats-grid">
                <StatCard label="CONNECTED LEAGUES" value={league ? "1" : "0"} detail="Sleeper integrations" icon={Users} />
                <StatCard label="TEAMS TRACKED" value={league ? String(league.total_rosters || "—") : "—"} detail="Across your leagues" icon={Shield} />
                <StatCard label="ANALYTICS" value="READY" detail="Awaiting league data" icon={Activity} />
                <StatCard label="JARVIS AI" value="ONLINE" detail="Interface preview" icon={Sparkles} />
              </section>

              <div className="dashboard-grid">
                <section className="content-panel">
                  <div className="panel-heading">
                    <div><span className="section-kicker">YOUR LEAGUES</span><h3>League portfolio</h3></div>
                    <button className="text-button" onClick={() => setActiveTab("My Leagues")}>VIEW ALL <ArrowUpRight size={15} /></button>
                  </div>
                  {league ? (
                    <div className="connected-league">
                      <div className="league-emblem"><Trophy size={23} /></div>
                      <div className="league-info">
                        <strong>{league.name || "Sleeper League"}</strong>
                        <small>{league.total_rosters || "?"} teams · {league.season} season</small>
                      </div>
                      <span className="connected-status">CONNECTED</span>
                    </div>
                  ) : (
                    <div className="empty-state">
                      <div className="empty-icon"><Users size={25} /></div>
                      <strong>No leagues connected yet</strong>
                      <p>Your fantasy empire starts with one connection.</p>
                      <button className="secondary-button" onClick={() => setActiveTab("My Leagues")}>ADD YOUR FIRST LEAGUE</button>
                    </div>
                  )}
                </section>

                <section className="content-panel jarvis-panel">
                  <div className="panel-heading">
                    <div><span className="section-kicker">YOUR AI ASSISTANT</span><h3>Jarvis intelligence</h3></div>
                    <Sparkles size={20} className="purple-icon" />
                  </div>
                  <div className="jarvis-message">
                    <div className="jarvis-avatar"><Sparkles size={19} /></div>
                    <div>
                      <strong>Jarvis</strong>
                      <p>I'm ready to analyze your leagues. Connect Sleeper to give me the data I need.</p>
                    </div>
                  </div>
                  <div className="jarvis-input">
                    <input
                      value={jarvisInput}
                      onChange={(e) => setJarvisInput(e.target.value)}
                      placeholder="Ask Jarvis anything..."
                    />
                    <button onClick={() => setError("Jarvis AI will be activated after its secure AI connection is configured.")}><ArrowUpRight size={18} /></button>
                  </div>
                  <small className="ai-disclaimer">AI CONNECTION NOT CONFIGURED YET</small>
                </section>
              </div>
            </>
          )}

          {activeTab === "My Leagues" && (
            <section className="content-panel league-connect-panel">
              <div className="panel-heading">
                <div><span className="section-kicker">SLEEPER INTEGRATION</span><h3>Connect your league</h3></div>
                <div className="league-emblem"><RefreshCw size={21} /></div>
              </div>
              <p className="panel-description">Enter your Sleeper league ID to import league information. You can connect multiple leagues.</p>
              <label className="field-label">SLEEPER LEAGUE ID</label>
              <div className="connect-input">
                <input
                  value={leagueId}
                  onChange={(e) => setLeagueId(e.target.value)}
                  placeholder="Enter your Sleeper league ID"
                />
                <button className="primary-button" onClick={connectLeague} disabled={loading}>
                  {loading ? "CONNECTING..." : "CONNECT LEAGUE"}
                </button>
              </div>
              {error && <p className="error-message">{error}</p>}
              {league && (
                <div className="success-card">
                  <div className="success-icon"><Trophy size={23} /></div>
                  <div><strong>{league.name || "Sleeper League"}</strong><p>{league.total_rosters} teams · {league.season} season · {league.status}</p></div>
                  <span className="connected-status">CONNECTED</span>
                </div>
              )}
              <div className="help-note"><strong>Where do I find my league ID?</strong><p>Open your league in Sleeper, go to the league settings, and find the League ID. You can also use the ID from your Sleeper league URL.</p></div>
            </section>
          )}

          {activeTab !== "Dashboard" && activeTab !== "My Leagues" && (
            <section className="content-panel coming-soon">
              <div className="coming-icon"><BarChart3 size={32} /></div>
              <span className="section-kicker">UNDER CONSTRUCTION</span>
              <h2>{activeTab}</h2>
              <p>This section is part of the Fourth & Goal build. Connect a Sleeper league first so we can power it with real data.</p>
              <button className="secondary-button" onClick={() => setActiveTab("My Leagues")}>CONNECT A LEAGUE</button>
            </section>
          )}

          <footer>
            <span>© 2026 FOURTH & GOAL</span>
            <span>BUILT FOR THE FRONT OFFICE.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
