
import React, { useState } from 'react';

export default function App() {
  const [leagues, setLeagues] = useState([]);
  const [leagueId, setLeagueId] = useState('');
  const [selected, setSelected] = useState(null);
  const [details, setDetails] = useState(null);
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

      if (!response.ok) throw new Error('League not found.');

      const league = await response.json();

      if (leagues.some(l => l.league_id === league.league_id)) {
        throw new Error('League already connected.');
      }

      setLeagues(prev => [...prev, league]);
      setLeagueId('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function openLeague(league) {
    setSelected(league);
    setDetails(null);
    setLoading(true);
    setError('');

    try {
      const [usersResponse, rostersResponse] = await Promise.all([
        fetch(`https://api.sleeper.app/v1/league/${league.league_id}/users`),
        fetch(`https://api.sleeper.app/v1/league/${league.league_id}/rosters`)
      ]);

      if (!usersResponse.ok || !rostersResponse.ok) {
        throw new Error('Could not load league details.');
      }

      const users = await usersResponse.json();
      const rosters = await rostersResponse.json();

      const standings = rosters.map(roster => {
        const owner = users.find(
          user => user.user_id === roster.owner_id
        );

        return {
          id: roster.roster_id,
          name: roster.metadata?.team_name ||
            owner?.metadata?.team_name ||
            owner?.display_name ||
            'Unknown Team',
          owner: owner?.display_name || 'Unknown Owner',
          wins: roster.settings?.wins ?? 0,
          losses: roster.settings?.losses ?? 0,
          ties: roster.settings?.ties ?? 0,
          points: roster.settings?.fpts ?? 0,
          players: roster.players?.length ?? 0
        };
      }).sort((a, b) => b.wins - a.wins || b.points - a.points);

      setDetails({ standings, users, rosters });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function goHome() {
    setSelected(null);
    setDetails(null);
    setError('');
  }

  return (
    <div className="app">
      <header className="topbar">
        <button className="brand" onClick={goHome}>
          <span className="brand-mark">4G</span>
          <span>FOURTH <b>&</b> GOAL</span>
        </button>

        <div className="top-status">
          <span className="status-dot"></span>
          FRONT OFFICE ONLINE
        </div>
      </header>

      <div className="layout">
        <aside className="sidebar">
          <p className="side-label">FRONT OFFICE</p>
          <button className={!selected ? 'nav-item active' : 'nav-item'} onClick={goHome}>
            <span>▦</span> Dashboard
          </button>
          <button className="nav-item" onClick={() => document.getElementById('leagues')?.scrollIntoView({ behavior: 'smooth' })}>
            <span>♜</span> My Leagues
          </button>
          <button className="nav-item" onClick={() => document.getElementById('jarvis')?.scrollIntoView({ behavior: 'smooth' })}>
            <span>✦</span> Jarvis AI
          </button>

          <div className="sidebar-bottom">
            <p>FOURTH & GOAL</p>
            <span>BUILT TO WIN.</span>
          </div>
        </aside>

        <main className="main-content">
          {!selected ? (
            <>
              <section className="hero">
                <div>
                  <p className="eyebrow">THE FRONT OFFICE</p>
                  <h1>BUILT TO <span>WIN.</span></h1>
                  <p className="hero-description">
                    Your leagues. Your intelligence. Your championship.
                  </p>
                </div>
                <div className="hero-mark">4<span>G</span></div>
              </section>

              <section className="jarvis-panel" id="jarvis">
                <div className="jarvis-symbol">J</div>
                <div className="jarvis-copy">
                  <p className="eyebrow">FOOTBALL INTELLIGENCE SYSTEM</p>
                  <h2>JARVIS <span>COMMAND</span></h2>
                  <p>Your personal fantasy football intelligence centre.</p>
                  <span className="coming-soon">ANALYTICS ENGINE IN DEVELOPMENT</span>
                </div>
              </section>

              <section className="league-section" id="leagues">
                <div className="section-header">
                  <div>
                    <p className="eyebrow">YOUR COMPETITIONS</p>
                    <h2>MY LEAGUES</h2>
                  </div>
                  <span className="count">{leagues.length} CONNECTED</span>
                </div>

                <div className="connect-panel">
                  <div>
                    <h3>CONNECT SLEEPER</h3>
                    <p>Bring your fantasy leagues into the front office.</p>
                  </div>
                  <div className="connect-controls">
                    <input
                      value={leagueId}
                      onChange={e => setLeagueId(e.target.value)}
                      placeholder="Enter Sleeper League ID"
                    />
                    <button className="action-button" onClick={addLeague} disabled={loading}>
                      {loading ? 'CONNECTING...' : '＋ CONNECT'}
                    </button>
                  </div>
                </div>

                {error && <p className="error-message">{error}</p>}

                {leagues.length === 0 ? (
                  <div className="empty-panel">
                    <div className="empty-mark">4G</div>
                    <h3>YOUR FRONT OFFICE STARTS HERE</h3>
                    <p>Connect a Sleeper league to get started.</p>
                  </div>
                ) : (
                  <div className="league-grid">
                    {leagues.map(league => (
                      <button
                        className="league-card"
                        key={league.league_id}
                        onClick={() => openLeague(league)}
                      >
                        <div className="league-card-top">
                          <span className="league-icon">4G</span>
                          <span className="live-tag">CONNECTED</span>
                        </div>
                        <p className="eyebrow">SLEEPER LEAGUE</p>
                        <h3>{league.name}</h3>
                        <div className="league-meta">
                          <span>{league.total_rosters} TEAMS</span>
                          <span>{league.season} SEASON</span>
                          <span>{league.settings?.type === 2 ? 'DYNASTY' : 'FANTASY'}</span>
                        </div>
                        <div className="card-footer">
                          OPEN LEAGUE <span>→</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </>
          ) : (
            <section className="league-detail">
              <button className="back-button" onClick={goHome}>← BACK TO FRONT OFFICE</button>
              <p className="eyebrow">LEAGUE HQ / SLEEPER</p>
              <h1>{selected.name}</h1>
              <p className="detail-subtitle">
                {selected.season} SEASON · {selected.total_rosters} TEAMS
              </p>

              {loading && <p className="loading-text">LOADING LEAGUE DATA...</p>}
              {error && <p className="error-message">{error}</p>}

              {details && (
                <>
                  <div className="stat-grid">
                    <div className="stat-card">
                      <span>TEAMS</span>
                      <strong>{details.standings.length}</strong>
                    </div>
                    <div className="stat-card">
                      <span>SEASON</span>
                      <strong>{selected.season}</strong>
                    </div>
                    <div className="stat-card">
                      <span>ROSTERS</span>
                      <strong>{details.rosters.length}</strong>
                    </div>
                  </div>

                  <div className="standings-panel">
                    <div className="section-header">
                      <div>
                        <p className="eyebrow">LEAGUE INTELLIGENCE</p>
                        <h2>STANDINGS</h2>
                      </div>
                      <span className="count">LIVE DATA</span>
                    </div>

                    <div className="table-scroll">
                      <table className="standings-table">
                        <thead>
                          <tr>
                            <th>RANK</th>
                            <th>TEAM / OWNER</th>
                            <th>RECORD</th>
                            <th>POINTS</th>
                            <th>PLAYERS</th>
                          </tr>
                        </thead>
                        <tbody>
                          {details.standings.map((team, index) => (
                            <tr key={team.id}>
                              <td className="rank">{String(index + 1).padStart(2, '0')}</td>
                              <td>
                                <strong>{team.name}</strong>
                                <small>{team.owner}</small>
                              </td>
                              <td>{team.wins}-{team.losses}{team.ties ? `-${team.ties}` : ''}</td>
                              <td>{team.points.toFixed(1)}</td>
                              <td>{team.players}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
