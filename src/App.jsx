
import React, { useState, useEffect } from 'react';

const API = 'https://api.sleeper.app/v1';

const PLAYER_IMAGE = id =>
  `https://sleepercdn.com/content/nfl/players/${id}.jpg`;

function getRecord(roster) {
  const s = roster?.settings || {};
  return `${s.wins || 0}-${s.losses || 0}${s.ties ? `-${s.ties}` : ''}`;
}

function getTeamName(roster, users) {
  const user = users.find(u => u.user_id === roster.owner_id);
  return roster.metadata?.team_name ||
    user?.metadata?.team_name ||
    user?.display_name ||
    `Team ${roster.roster_id}`;
}

function getManager(roster, users) {
  return users.find(u => u.user_id === roster.owner_id)?.display_name || 'Unknown Manager';
}

function getBadge(a, b, week, playoffStart) {
  const aWins = a?.settings?.wins || 0;
  const bWins = b?.settings?.wins || 0;
  const aLoss = a?.settings?.losses || 0;
  const bLoss = b?.settings?.losses || 0;

  if (playoffStart && week >= playoffStart) return 'PLAYOFF SHOWDOWN';
  if (aWins >= 7 && bWins >= 7) return 'CONTENDER CLASH';
  if (Math.abs(aWins - bWins) <= 1 && aWins + bWins >= 8) return 'PLAYOFF RACE';
  if (aWins >= 7 || bWins >= 7) return 'PRIMETIME MATCHUP';
  if (aLoss >= 7 && bLoss >= 7) return 'REBUILDING BATTLE';
  return 'WEEKLY SHOWDOWN';
}

function getJarvisReport(matchup, teams, week, playoffStart) {
  const a = teams[0];
  const b = teams[1];

  if (!a || !b) return 'Waiting for matchup information.';

  const aWins = a.roster.settings?.wins || 0;
  const bWins = b.roster.settings?.wins || 0;
  const aPoints = a.matchup?.points || 0;
  const bPoints = b.matchup?.points || 0;
  const difference = Math.abs(aPoints - bPoints);

  if (playoffStart && week >= playoffStart) {
    return `PLAYOFF MODE. ${a.name} and ${b.name} are competing in the postseason. Every fantasy point matters. Jarvis is tracking their actual lineup production and standings impact.`;
  }

  if (aWins >= 7 && bWins >= 7) {
    return `CONTENDER ALERT. Both teams have winning records. ${a.name} and ${b.name} are fighting in a high-level matchup. Expect the starting lineups and individual player performances to be critical.`;
  }

  if (aPoints > 0 || bPoints > 0) {
    if (difference <= 5) {
      return `NAIL-BITER. Only ${difference.toFixed(1)} fantasy points separate these teams right now. This matchup is extremely close based on the current recorded scores.`;
    }
    const leader = aPoints > bPoints ? a.name : b.name;
    return `${leader} currently leads by ${difference.toFixed(1)} points. The remaining player performances will determine whether that advantage holds.`;
  }

  if (Math.abs(aWins - bWins) <= 1) {
    return `RECORD WATCH. These teams are separated by just ${Math.abs(aWins - bWins)} win${Math.abs(aWins - bWins) === 1 ? '' : 's'}. This matchup could matter in the league standings.`;
  }

  return `MATCHUP PREVIEW. Jarvis is comparing the actual rosters, records and starting lineups. Watch the individual player battles for the biggest potential advantages.`;
}

function PlayerTile({ id, player, points, starter = false }) {
  const [imageFailed, setImageFailed] = useState(false);

  if (!player) {
    return (
      <div className="player-tile">
        <div className="player-placeholder">?</div>
        <div className="player-info">
          <strong>Player data unavailable</strong>
          <span>Roster ID: {id}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="player-tile">
      {imageFailed ? (
        <div className="player-placeholder">
          {(player.full_name || '?').slice(0, 1)}
        </div>
      ) : (
        <img
          className="player-photo"
          src={PLAYER_IMAGE(id)}
          alt={player.full_name}
          onError={() => setImageFailed(true)}
        />
      )}
      <div className="player-info">
        <strong>{player.full_name || 'Unknown Player'}</strong>
        <span>
          {player.position || 'N/A'} · {player.team || 'FA'}
        </span>
      </div>
      <div className="player-points">
        {typeof points === 'number' ? points.toFixed(1) : '—'}
        <small>PTS</small>
      </div>
    </div>
  );
}

export default function App() {
  const [leagues, setLeagues] = useState([]);
  const [leagueId, setLeagueId] = useState('');
  const [selected, setSelected] = useState(null);
  const [page, setPage] = useState('overview');
  const [leagueData, setLeagueData] = useState(null);
  const [players, setPlayers] = useState({});
  const [week, setWeek] = useState(1);
  const [selectedMatchup, setSelectedMatchup] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [playerLoading, setPlayerLoading] = useState(false);

  async function addLeague() {
    if (!leagueId.trim()) return;

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`${API}/league/${leagueId.trim()}`);

      if (!response.ok) throw new Error('League not found. Check your ID.');

      const league = await response.json();

      if (leagues.some(l => l.league_id === league.league_id)) {
        throw new Error('This league is already connected.');
      }

      setLeagues(prev => [...prev, league]);
      setLeagueId('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function openLeague(league) {
    setSelected(league);
    setSelectedMatchup(null);
    setLeagueData(null);
    setPage('overview');
    setError('');

    const current = Math.max(1, Number(league.settings?.leg) || 1);
    setWeek(current);

    setLoading(true);

    try {
      const [usersRes, rostersRes] = await Promise.all([
        fetch(`${API}/league/${league.league_id}/users`),
        fetch(`${API}/league/${league.league_id}/rosters`)
      ]);

      if (!usersRes.ok || !rostersRes.ok) {
        throw new Error('Could not load league information.');
      }

      const [users, rosters] = await Promise.all([
        usersRes.json(),
        rostersRes.json()
      ]);

      setLeagueData({ users, rosters });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }

    if (Object.keys(players).length === 0) {
      setPlayerLoading(true);
      try {
        const response = await fetch(`${API}/players/nfl`);
        if (response.ok) setPlayers(await response.json());
      } catch (e) {
        console.error('Player database unavailable', e);
      } finally {
        setPlayerLoading(false);
      }
    }
  }

  useEffect(() => {
    if (!selected || !leagueData) return;

    let active = true;

    async function loadMatchups() {
      try {
        const response = await fetch(
          `${API}/league/${selected.league_id}/matchups/${week}`
        );

        if (!response.ok) throw new Error('Unable to load this week.');

        const data = await response.json();

        if (active) {
          setLeagueData(prev => ({ ...prev, matchups: data }));
        }
      } catch (e) {
        if (active) setError(e.message);
      }
    }

    loadMatchups();

    return () => {
      active = false;
    };
  }, [selected, leagueData?.rosters, week]);

  const users = leagueData?.users || [];
  const rosters = leagueData?.rosters || [];
  const matchups = leagueData?.matchups || [];

  const playoffStart = Number(selected?.settings?.playoff_week_start) || 0;

  const standings = [...rosters].sort((a, b) => {
    const wins = (b.settings?.wins || 0) - (a.settings?.wins || 0);
    if (wins !== 0) return wins;
    return (b.settings?.fpts || 0) - (a.settings?.fpts || 0);
  });

  const groupedMatchups = Object.values(
    matchups.reduce((groups, matchup) => {
      if (!groups[matchup.matchup_id]) groups[matchup.matchup_id] = [];
      groups[matchup.matchup_id].push(matchup);
      return groups;
    }, {})
  ).filter(group => group.length === 2);

  function getTeam(rosterId) {
    const roster = rosters.find(r => r.roster_id === rosterId);
    if (!roster) return null;

    return {
      roster,
      name: getTeamName(roster, users),
      manager: getManager(roster, users)
    };
  }

  function getStarters(matchup) {
    return (matchup.starters || []).map(id => ({
      id,
      player: players[id],
      points: matchup.players_points?.[id] ?? 0
    }));
  }

  function openMatchup(group) {
    setSelectedMatchup(group);
    setPage('matchup');
  }

  function goHome() {
    setSelected(null);
    setLeagueData(null);
    setSelectedMatchup(null);
    setPage('overview');
    setError('');
  }

  function nav(target) {
    setPage(target);
    setSelectedMatchup(null);
  }

  const selectedTeams = selectedMatchup
    ? selectedMatchup.map(m => ({
        ...getTeam(m.roster_id),
        matchup: m
      }))
    : [];

  const badge = selectedMatchup && selectedTeams.length === 2
    ? getBadge(
        selectedTeams[0].roster,
        selectedTeams[1].roster,
        week,
        playoffStart
      )
    : '';

  return (
    <div className="app">
      <header className="topbar">
        <button className="brand" onClick={goHome}>
          <span className="brand-mark">4G</span>
          <span className="brand-name">FOURTH <b>&</b> GOAL</span>
        </button>

        <div className="top-status">
          <span className="status-dot" />
          FRONT OFFICE ONLINE
        </div>
      </header>

      <div className="layout">
        <aside className="sidebar">
          <p className="side-label">FRONT OFFICE</p>

          <button className={`nav-item ${!selected ? 'active' : ''}`} onClick={goHome}>
            <span>▦</span> Dashboard
          </button>

          {selected && (
            <>
              <div className="side-divider" />
              <p className="side-label">LEAGUE HQ</p>

              <button className={`nav-item ${page === 'overview' ? 'active' : ''}`} onClick={() => nav('overview')}>
                <span>⌂</span> Overview
              </button>

              <button className={`nav-item ${page === 'matchups' || page === 'matchup' ? 'active' : ''}`} onClick={() => nav('matchups')}>
                <span>⚔</span> Matchups
              </button>

              <button className={`nav-item ${page === 'standings' ? 'active' : ''}`} onClick={() => nav('standings')}>
                <span>♜</span> Standings
              </button>
            </>
          )}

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
                  <p className="eyebrow">THE FRONT OFFICE · EST. FOR CHAMPIONS</p>
                  <h1>BUILT TO <span>WIN.</span></h1>
                  <p className="hero-description">
                    Your leagues. Your intelligence. Your championship.
                  </p>
                </div>
                <div className="hero-mark">4<span>G</span></div>
              </section>

              <section className="jarvis-panel">
                <div className="jarvis-symbol">J</div>
                <div className="jarvis-copy">
                  <p className="eyebrow">FOOTBALL INTELLIGENCE SYSTEM</p>
                  <h2>JARVIS <span>COMMAND</span></h2>
                  <p>Your personal fantasy football intelligence centre.</p>
                  <span className="coming-soon">MATCHUP INTELLIGENCE IN DEVELOPMENT</span>
                </div>
              </section>

              <section className="league-section">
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
                      {loading ? 'CONNECTING...' : '+ CONNECT'}
                    </button>
                  </div>
                </div>

                {error && <p className="error-message">{error}</p>}

                {leagues.length === 0 ? (
                  <div className="empty-panel">
                    <div className="empty-mark">4G</div>
                    <h3>YOUR FRONT OFFICE STARTS HERE</h3>
                    <p>Connect your first Sleeper league to get started.</p>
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
                        <div className="card-footer">OPEN LEAGUE <span>→</span></div>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </>
          ) : (
            <>
              <button className="back-button" onClick={goHome}>← ALL LEAGUES</button>

              <section className="league-hero">
                <p className="eyebrow">FOURTH & GOAL · LEAGUE HQ</p>
                <h1>{selected.name}</h1>
                <p>{selected.season} SEASON · {selected.total_rosters} TEAMS · {selected.settings?.type === 2 ? 'DYNASTY' : 'FANTASY'}</p>
              </section>

              {error && <p className="error-message">{error}</p>}
              {loading && !leagueData && <p className="loading-text">LOADING LEAGUE DATA...</p>}

              {leagueData && (
                <>
                  {page === 'overview' && (
                    <>
                      <div className="stat-grid">
                        <div className="stat-card">
                          <span>TEAMS</span>
                          <strong>{rosters.length}</strong>
                        </div>
                        <div className="stat-card">
                          <span>WEEK</span>
                          <strong>{week}</strong>
                        </div>
                        <div className="stat-card">
                          <span>PLAYOFF TEAMS</span>
                          <strong>{selected.settings?.playoff_teams || '—'}</strong>
                        </div>
                      </div>

                      <div className="section-header">
                        <div>
                          <p className="eyebrow">THE WEEKLY BATTLE</p>
                          <h2>THIS WEEK'S MATCHUPS</h2>
                        </div>
                        <button className="text-button" onClick={() => nav('matchups')}>VIEW ALL →</button>
                      </div>

                      <MatchupList
                        groups={groupedMatchups.slice(0, 4)}
                        getTeam={getTeam}
                        openMatchup={openMatchup}
                        week={week}
                        playoffStart={playoffStart}
                      />
                    </>
                  )}

                  {page === 'matchups' && (
                    <>
                      <div className="section-header">
                        <div>
                          <p className="eyebrow">HEAD TO HEAD</p>
                          <h2>MATCHUP CENTRE</h2>
                        </div>
                      </div>

                      <div className="week-control">
                        <button onClick={() => setWeek(w => Math.max(1, w - 1))}>←</button>
                        <div>
                          <small>SEASON {selected.season}</small>
                          <strong>WEEK {week}</strong>
                        </div>
                        <button onClick={() => setWeek(w => Math.min(18, w + 1))}>→</button>
                      </div>

                      {playerLoading && <p className="loading-text">LOADING PLAYER DATABASE...</p>}

                      <MatchupList
                        groups={groupedMatchups}
                        getTeam={getTeam}
                        openMatchup={openMatchup}
                        week={week}
                        playoffStart={playoffStart}
                      />
                    </>
                  )}

                  {page === 'standings' && (
                    <>
                      <div className="section-header">
                        <div>
                          <p className="eyebrow">THE LEAGUE RACE</p>
                          <h2>LEAGUE STANDINGS</h2>
                        </div>
                      </div>

                      <div className="standings-panel">
                        <div className="table-scroll">
                          <table className="standings-table">
                            <thead>
                              <tr>
                                <th>RANK</th>
                                <th>TEAM / MANAGER</th>
                                <th>RECORD</th>
                                <th>PF</th>
                                <th>PA</th>
                              </tr>
                            </thead>
                            <tbody>
                              {standings.map((roster, index) => (
                                <tr key={roster.roster_id}>
                                  <td className="rank">{String(index + 1).padStart(2, '0')}</td>
                                  <td>
                                    <strong>{getTeamName(roster, users)}</strong>
                                    <small>{getManager(roster, users)}</small>
                                  </td>
                                  <td>{getRecord(roster)}</td>
                                  <td>{Number(roster.settings?.fpts || 0).toFixed(1)}</td>
                                  <td>{Number(roster.settings?.fpts_against || 0).toFixed(1)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </>
                  )}

                  {page === 'matchup' && selectedMatchup && (
                    <MatchupDetail
                      group={selectedMatchup}
                      teams={selectedTeams}
                      players={players}
                      week={week}
                      badge={badge}
                      playoffStart={playoffStart}
                      getStarters={getStarters}
                      onBack={() => nav('matchups')}
                    />
                  )}
                </>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function MatchupList({ groups, getTeam, openMatchup, week, playoffStart }) {
  if (!groups.length) {
    return (
      <div className="empty-panel">
        <div className="empty-mark">4G</div>
        <h3>NO MATCHUPS FOUND</h3>
        <p>There may not be matchup data available for this week.</p>
      </div>
    );
  }

  return (
    <div className="matchup-grid">
      {groups.map((group, index) => {
        const a = getTeam(group[0].roster_id);
        const b = getTeam(group[1].roster_id);
        if (!a || !b) return null;

        const label = getBadge(a.roster, b.roster, week, playoffStart);
        const scoreA = group[0].points || 0;
        const scoreB = group[1].points || 0;
        const hasScore = scoreA > 0 || scoreB > 0;
        const close = hasScore && Math.abs(scoreA - scoreB) <= 5;
        const intense = label === 'CONTENDER CLASH' || label === 'PLAYOFF SHOWDOWN' || close;

        return (
          <button
            key={`${group[0].matchup_id}-${index}`}
            className={`matchup-card ${intense ? 'matchup-featured' : ''}`}
            onClick={() => openMatchup(group)}
          >
            <div className="matchup-card-top">
              <span className={intense ? 'matchup-tag hot' : 'matchup-tag'}>{label}</span>
              <span className="matchup-week">WEEK {week}</span>
            </div>

            <div className="matchup-versus">
              <div className="matchup-side">
                <div className="team-emblem">4G</div>
                <strong>{a.name}</strong>
                <small>{a.manager}</small>
                <span className="team-record">{getRecord(a.roster)}</span>
                <b className="matchup-score">{hasScore ? scoreA.toFixed(1) : '—'}</b>
              </div>

              <div className="versus">VS</div>

              <div className="matchup-side">
                <div className="team-emblem">4G</div>
                <strong>{b.name}</strong>
                <small>{b.manager}</small>
                <span className="team-record">{getRecord(b.roster)}</span>
                <b className="matchup-score">{hasScore ? scoreB.toFixed(1) : '—'}</b>
              </div>
            </div>

            <div className="matchup-card-footer">
              <span>{close ? 'CLOSE BATTLE' : intense ? 'FEATURED SHOWDOWN' : 'MATCHUP DETAILS'}</span>
              <span>VIEW MATCHUP →</span>
            </div>
          </button>
        );
      })}
    </div>
  );
}

function MatchupDetail({
  group, teams, players, week, badge, playoffStart, getStarters, onBack
}) {
  const [activeSide, setActiveSide] = useState('both');

  const a = teams[0];
  const b = teams[1];

  if (!a || !b) return null;

  const scoreA = a.matchup?.points || 0;
  const scoreB = b.matchup?.points || 0;
  const hasScore = scoreA > 0 || scoreB > 0;

  const startersA = getStarters(a.matchup);
  const startersB = getStarters(b.matchup);

  const topA = [...startersA].sort((x, y) => y.points - x.points).slice(0, 3);
  const topB = [...startersB].sort((x, y) => y.points - x.points).slice(0, 3);

  const report = getJarvisReport(group, teams, week, playoffStart);

  const difference = Math.abs(scoreA - scoreB);

  return (
    <div className="matchup-detail">
      <button className="back-button" onClick={onBack}>← BACK TO MATCHUPS</button>

      <section className={`matchup-hero ${badge === 'PLAYOFF SHOWDOWN' ? 'playoff-hero' : ''}`}>
        <p className="eyebrow">FOURTH & GOAL PRESENTS · WEEK {week}</p>
        <div className="hero-matchup-tag">{badge}</div>

        <div className="hero-scoreboard">
          <div className="hero-team">
            <div className="hero-team-logo">4G</div>
            <h2>{a.name}</h2>
            <p>{a.manager}</p>
            <small>{getRecord(a.roster)}</small>
            <strong>{hasScore ? scoreA.toFixed(1) : '—'}</strong>
          </div>

          <div className="hero-vs">
            <span>VS</span>
            <small>{hasScore ? `${difference.toFixed(1)} PTS APART` : 'HEAD TO HEAD'}</small>
          </div>

          <div className="hero-team">
            <div className="hero-team-logo">4G</div>
            <h2>{b.name}</h2>
            <p>{b.manager}</p>
            <small>{getRecord(b.roster)}</small>
            <strong>{hasScore ? scoreB.toFixed(1) : '—'}</strong>
          </div>
        </div>

        <p className="score-note">
          {hasScore ? 'ACTUAL SLEEPER MATCHUP POINTS' : 'SCORES NOT YET RECORDED'}
        </p>
      </section>

      <section className="jarvis-report">
        <div className="jarvis-report-heading">
          <div className="jarvis-symbol small">J</div>
          <div>
            <p className="eyebrow">FOURTH & GOAL INTELLIGENCE</p>
            <h2>JARVIS GAME REPORT</h2>
          </div>
        </div>
        <p>{report}</p>
        <small>DATA-BASED MATCHUP REPORT · ADVANCED AI ANALYSIS COMING SOON</small>
      </section>

      <section className="top-player-section">
        <div className="section-header">
          <div>
            <p className="eyebrow">THE PLAYMAKERS</p>
            <h2>TOP STARTERS</h2>
          </div>
        </div>

        <div className="top-player-grid">
          {[{ team: a, players: topA }, { team: b, players: topB }].map((side, i) => (
            <div className="top-player-card" key={i}>
              <h3>{side.team.name}</h3>
              {side.players.map(p => (
                <PlayerTile key={p.id} id={p.id} player={p.player} points={p.points} />
              ))}
              {!side.players.length && <p className="muted">No starters available.</p>}
            </div>
          ))}
        </div>
      </section>

      <section className="lineup-section">
        <div className="section-header">
          <div>
            <p className="eyebrow">THE FULL BATTLE</p>
            <h2>STARTING LINEUPS</h2>
          </div>
        </div>

        <div className="lineup-tabs">
          <button className={activeSide === 'both' ? 'selected' : ''} onClick={() => setActiveSide('both')}>BOTH TEAMS</button>
          <button className={activeSide === 'a' ? 'selected' : ''} onClick={() => setActiveSide('a')}>{a.name}</button>
          <button className={activeSide === 'b' ? 'selected' : ''} onClick={() => setActiveSide('b')}>{b.name}</button>
        </div>

        {(activeSide === 'both' || activeSide === 'a') && (
          <div className="lineup-team">
            <h3>{a.name} <span>{hasScore ? scoreA.toFixed(1) + ' PTS' : ''}</span></h3>
            {startersA.map(p => (
              <PlayerTile key={p.id} id={p.id} player={p.player} points={p.points} starter />
            ))}
          </div>
        )}

        {(activeSide === 'both' || activeSide === 'b') && (
          <div className="lineup-team">
            <h3>{b.name} <span>{hasScore ? scoreB.toFixed(1) + ' PTS' : ''}</span></h3>
            {startersB.map(p => (
              <PlayerTile key={p.id} id={p.id} player={p.player} points={p.points} starter />
            ))}
          </div>
        )}
      </section>

      <section className="matchup-footer-note">
        <p className="eyebrow">THE FOURTH & GOAL STANDARD</p>
        <h2>EVERY POINT MATTERS.</h2>
        <p>Real rosters. Real players. Real fantasy football.</p>
      </section>
    </div>
  );
}

