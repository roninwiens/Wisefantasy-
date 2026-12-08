
import React, { useState } from 'react';

export default function App() {
  const [leagues, setLeagues] = useState([]);
  const [leagueId, setLeagueId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function addLeague() {
    if (!leagueId.trim()) return;

    setLoading(true);
    setError('');

    try {
      const response = await fetch(
        `https://api.sleeper.app/v1/league/${leagueId.trim()}`
      );

      if (!response.ok) {
        throw new Error('League not found. Check your league ID.');
      }

      const league = await response.json();

      if (leagues.some(item => item.league_id === league.league_id)) {
        throw new Error('This league is already connected.');
      }

      setLeagues(previous => [...previous, league]);
      setLeagueId('');
    } catch (err) {
      setError(err.message || 'Unable to connect league.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app">
      <header className="topbar">
        <h1>FOURTH <span>&</span> GOAL</h1>
        <div className="jarvis-status">
          <span className="status-dot"></span>
          JARVIS ONLINE
        </div>
      </header>

      <main className="dashboard">
        <section className="welcome">
          <p className="eyebrow">THE ULTIMATE FANTASY FOOTBALL HQ</p>
          <h2>Own Your <span>League.</span></h2>
          <p>Your front office. Your intelligence. Your championship.</p>
        </section>

        <section className="jarvis-card">
          <div>
            <p className="eyebrow">YOUR AI FOOTBALL INTELLIGENCE</p>
            <h2>Meet Jarvis.</h2>
            <p>League analysis, trade evaluations and championship strategy.</p>
          </div>
          <div className="jarvis-icon">J</div>
          <button className="primary-button" disabled>
            JARVIS COMING SOON
          </button>
        </section>

        <section className="league-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">YOUR FRONT OFFICE</p>
              <h2>My Leagues</h2>
            </div>
            <span className="league-count">{leagues.length} CONNECTED</span>
          </div>

          <div className="add-league">
            <input
              value={leagueId}
              onChange={event => setLeagueId(event.target.value)}
              placeholder="Enter Sleeper League ID"
            />
            <button
              className="primary-button"
              onClick={addLeague}
              disabled={loading}
            >
              {loading ? 'CONNECTING...' : '+ ADD LEAGUE'}
            </button>
          </div>

          {error && <p className="error">{error}</p>}

          {leagues.length === 0 ? (
            <div className="empty-state">
              <h3>YOUR EMPIRE STARTS HERE.</h3>
              <p>Connect your Sleeper leagues to unlock your front office.</p>
            </div>
          ) : (
            <div className="league-grid">
              {leagues.map(league => (
                <div className="league-card" key={league.league_id}>
                  <p className="eyebrow">SLEEPER LEAGUE</p>
                  <h3>{league.name}</h3>
                  <p>{league.season} Season</p>
                  <p>{league.total_rosters} Teams</p>
                  <span className="connected">CONNECTED</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer>
        FOURTH & GOAL <span>•</span> BUILT TO WIN
      </footer>
    </div>
  );
}
