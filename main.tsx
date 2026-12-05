import { useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import { actions, challenge, createMap, gradeFor, scoreBoard, terrainInfo, type ActionDefinition, type Terrain, type Tile } from './game/engine'

type View = 'home' | 'game' | 'leaderboard' | 'about' | 'results'
type LeaderboardTab = 'daily' | 'overall'
type Snapshot = { tiles: Tile[]; energy: number; moves: number }

function App() {
  const [view, setView] = useState<View>('home')
  const [mobileNav, setMobileNav] = useState(false)
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [tiles, setTiles] = useState<Tile[]>(createMap)
  const [energy, setEnergy] = useState(100)
  const [moves, setMoves] = useState(12)
  const [history, setHistory] = useState<Snapshot[]>([])
  const [notice, setNotice] = useState('Select a damaged tile to begin restoring the habitat.')
  const [toast, setToast] = useState<string | null>(null)
  const [leaderboardTab, setLeaderboardTab] = useState<LeaderboardTab>('daily')
  const [communityScore, setCommunityScore] = useState(684328)
  const [lastScore, setLastScore] = useState(0)

  const score = useMemo(() => scoreBoard(tiles, energy, moves), [tiles, energy, moves])
  const selectedTile = tiles.find((tile) => tile.id === selectedId) ?? null
  const selectedInfo = selectedTile ? terrainInfo[selectedTile.terrain] : null
  const communityProgress = Math.min(99, communityScore / 10000)

  const openView = (nextView: View) => {
    setView(nextView)
    setMobileNav(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const startChallenge = () => {
    setTiles(createMap())
    setEnergy(100)
    setMoves(12)
    setHistory([])
    setSelectedId(null)
    setNotice('Select a damaged tile to begin restoring the habitat.')
    openView('game')
  }

  const selectTile = (tile: Tile) => {
    setSelectedId(tile.id)
    setNotice(`${terrainInfo[tile.terrain].label} selected. Choose a restoration action or inspect its role below.`)
  }

  const performAction = (action: ActionDefinition) => {
    if (!selectedTile) {
      setNotice('Choose a tile on the board first.')
      return
    }
    if (!action.allowed.includes(selectedTile.terrain)) {
      setNotice(`${action.label} is not valid for ${terrainInfo[selectedTile.terrain].label.toLowerCase()}. Try another action.`)
      return
    }
    if (energy < action.cost || moves <= 0) {
      setNotice('Your restoration team is out of capacity. Finish the challenge or undo your last move.')
      return
    }

    setHistory((items) => [...items, { tiles, energy, moves }])
    setTiles((items) => items.map((tile) => tile.id === selectedTile.id ? { ...tile, terrain: action.result } : tile))
    setEnergy((value) => value - action.cost)
    setMoves((value) => value - 1)
    setNotice(`${action.label} complete. The ecosystem is responding — keep connecting habitats.`)
    setToast(`${action.label} · +${Math.round(action.cost * 1.6)} restoration impact`)
    window.setTimeout(() => setToast(null), 2200)
  }

  const undo = () => {
    const last = history[history.length - 1]
    if (!last) return
    setTiles(last.tiles)
    setEnergy(last.energy)
    setMoves(last.moves)
    setHistory((items) => items.slice(0, -1))
    setNotice('Last restoration move undone. The resources are back in your field kit.')
  }

  const finishChallenge = () => {
    setLastScore(score.total)
    setCommunityScore((value) => Math.min(999999, value + score.total))
    openView('results')
  }

  const shareResult = async () => {
    const text = `I restored ${lastScore}/1000 in Last Habitat. Every move matters. Every habitat counts.`
    try {
      await navigator.clipboard?.writeText(text)
      setToast('Result card copied to clipboard.')
    } catch {
      setToast('Your result is ready to share: ' + text)
    }
    window.setTimeout(() => setToast(null), 2600)
  }

  const navButton = (label: string, target: View, extraClass = '') => (
    <button className={`${view === target ? 'active ' : ''}${extraClass}`} onClick={() => openView(target)}>{label}</button>
  )

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => openView('home')} aria-label="Last Habitat home">
          <span className="brand-mark"><span>⌁</span></span>
          <span>LAST HABITAT</span>
        </button>
        <nav className={`nav-links ${mobileNav ? 'open' : ''}`}>
          {navButton('Home', 'home')}
          {navButton('Daily challenge', 'game')}
          <button onClick={() => setTutorialOpen(true)}>How to play</button>
          {navButton('Leaderboard', 'leaderboard')}
          {navButton('About', 'about')}
        </nav>
        <button className="nav-cta" onClick={startChallenge}>Play today <span aria-hidden="true">↗</span></button>
        <button className="mobile-menu" onClick={() => setMobileNav((open) => !open)} aria-label="Toggle navigation">{mobileNav ? '×' : '☰'}</button>
      </header>

      {view === 'home' && (
        <>
          <main>
            <section className="hero">
              <div className="hero-copy">
                <div className="eyebrow">Daily ecosystem strategy</div>
                <h1>The planet<br /><em>needs you.</em></h1>
                <p className="hero-sub">Restore nature. Rebuild ecosystems. Compete with the world — one considered move at a time.</p>
                <div className="hero-actions">
                  <button className="primary-btn" onClick={startChallenge}>Play today <span aria-hidden="true">↗</span></button>
                  <button className="ghost-btn" onClick={() => setTutorialOpen(true)}>How it works <span aria-hidden="true">↓</span></button>
                </div>
                <div className="hero-note">
                  <div><strong>{challenge.time}</strong><span>until reset</span></div>
                  <div><strong>{communityProgress.toFixed(1)}%</strong><span>community restored</span></div>
                  <div><strong>7 days</strong><span>your current streak</span></div>
                </div>
              </div>
              <div className="eco-scene" aria-label="Illustration of a recovering ecosystem">
                <div className="scene-ring" />
                <div className="scene-orbit" />
                <div className="scene-land" />
                <div className="scene-river" />
                <div className="scene-mountain" />
                <div className="scene-mountain two" />
                <div className="tree" /><div className="tree t2" /><div className="tree t3" />
                <div className="scene-label"><small>Today’s habitat</small><strong>Rainforest<br />Recovery</strong></div>
              </div>
            </section>

            <section className="section">
              <div className="section-header">
                <div><div className="section-kicker">One world, one challenge</div><h2>Today’s ecosystem<br />is waiting.</h2></div>
                <p className="section-intro">Everyone gets the same damaged map. Your choices shape the score — and add to a restoration effort larger than any one player.</p>
              </div>
              <div className="challenge-card">
                <div className="challenge-art"><div className="sun" /><div className="mini-hill" /><div className="mini-hill two" /><div className="art-stamp">Challenge 338</div></div>
                <div className="challenge-content">
                  <div className="eyebrow">{challenge.date} · {challenge.difficulty}</div>
                  <h3>{challenge.theme}</h3>
                  <p>{challenge.modifier}. Find the balance between fast wins and connected habitat.</p>
                  <div className="challenge-meta"><div><span>Moves</span><strong>12</strong></div><div><span>Energy</span><strong>100</strong></div><div><span>Best today</span><strong>—</strong></div></div>
                  <button className="text-button" onClick={startChallenge}>Enter the habitat <span aria-hidden="true">→</span></button>
                </div>
              </div>
            </section>

            <section className="community-band">
              <div><h3>We’re restoring together.</h3><p>Every completed challenge adds to the global canopy.</p></div>
              <div className="community-progress"><div className="progress-head"><span>Milestone 03 / 04</span><strong>{communityScore.toLocaleString()} / 1,000,000</strong></div><div className="progress-track"><div className="progress-fill" style={{ width: `${communityProgress}%` }} /></div></div>
            </section>

            <section className="section">
              <div className="section-header"><div><div className="section-kicker">The restoration loop</div><h2>Small choices.<br />Real impact.</h2></div><button className="text-button" onClick={() => setTutorialOpen(true)}>Open tutorial <span aria-hidden="true">↗</span></button></div>
              <div className="steps-grid">
                {[['01', 'Survey the damage', 'Read the land, water and habitat clues before you spend a single unit of energy.'], ['02', 'Restore with intent', 'Every action has a cost. Choose the intervention that will connect the most life.'], ['03', 'Leave a living legacy', 'Finish the daily map, climb the board and add your restored world to the community total.']].map(([number, title, description]) => <div className="step-card" key={number}><div className="step-number">{number}</div><h3>{title}</h3><p>{description}</p></div>)}
              </div>
            </section>
          </main>
          <footer className="footer"><div><div className="brand" style={{ color: 'var(--cream)' }}><span className="brand-mark" style={{ background: 'var(--gold)', color: 'var(--ink)' }}><span>⌁</span></span><span>LAST HABITAT</span></div><p>Every move matters. Every habitat counts. Together, we restore the future.</p></div><span className="footer-note">A daily game for a living planet</span></footer>
        </>
      )}

      {view === 'game' && (
        <main className="page">
          <div className="page-heading"><div><div className="section-kicker">Daily challenge · {challenge.date}</div><h1>Restore the rainforest.</h1></div><p>Connect habitats, balance the water and spend your field kit wisely. There are no random points here — only the consequences of your choices.</p></div>
          <div className="game-layout">
            <section className="game-main">
              <div className="game-topline"><div><div className="challenge-id">{challenge.id} · {challenge.difficulty}</div><div className="modifier"><strong>Environmental modifier:</strong> {challenge.modifier}</div></div><button className="text-button" onClick={() => setTutorialOpen(true)}>Need a refresher? ↗</button></div>
              <div className="board-wrap">
                <div className="hex-board" aria-label="Interactive ecosystem board">
                  {tiles.map((tile) => {
                    const info = terrainInfo[tile.terrain]
                    const left = tile.col * 70 + (tile.row % 2 ? 35 : 0)
                    const top = tile.row * 67
                    return <button key={tile.id} className={`hex-tile tile-${info.className} ${selectedId === tile.id ? 'selected' : ''}`} style={{ left, top }} onClick={() => selectTile(tile)} aria-label={`${info.label}, row ${tile.row + 1}, column ${tile.col + 1}`}><span className="hex-inner"><span className="hex-icon">{info.icon}</span></span></button>
                  })}
                </div>
                <div className="board-legend">{(Object.keys(terrainInfo) as Terrain[]).map((terrain) => <span className="legend-item" key={terrain}><i className={`legend-dot ${terrainInfo[terrain].className}`} />{terrainInfo[terrain].label}</span>)}</div>
              </div>
              <div className="stats-row"><div className="stat-pill"><span>Ecosystem health</span><strong>{score.health}%</strong></div><div className="stat-pill"><span>Restoration score</span><strong>{score.total}</strong></div><div className="stat-pill energy"><span>Energy left</span><strong>{energy}</strong></div><div className="stat-pill moves"><span>Moves left</span><strong>{moves}</strong></div></div>
            </section>
            <aside className="side-panel">
              <div className="panel"><div className="panel-title"><span>Selected tile</span><span>{selectedTile ? `R${selectedTile.row + 1} · C${selectedTile.col + 1}` : '—'}</span></div>{selectedTile && selectedInfo ? <><div className="tile-summary"><div className={`tile-glyph tile-${selectedInfo.className}`}><span className="hex-icon">{selectedInfo.icon}</span></div><div><h3>{selectedInfo.label}</h3><p>{selectedInfo.description}</p></div></div><div className="detail-line"><span>Primary effect</span><strong>{selectedTile.terrain === 'river' ? 'Water +31' : selectedTile.terrain === 'forest' ? 'Biodiversity +24' : selectedTile.terrain === 'polluted' ? 'Health −32' : 'Recovery ready'}</strong></div><div className="detail-line"><span>Restoration status</span><strong>{selectedTile.terrain === 'polluted' || selectedTile.terrain === 'damaged' ? 'Needs attention' : 'Stable'}</strong></div></> : <p className="empty-state">{notice}</p>}</div>
              <div className="panel"><div className="panel-title"><span>Restoration actions</span><span>{moves} moves</span></div><p className="notice">{notice}</p><div className="action-list">{actions.map((action) => <button key={action.id} className="action-btn" disabled={!selectedTile || !action.allowed.includes(selectedTile.terrain) || energy < action.cost || moves <= 0} onClick={() => performAction(action)}><span className="action-main"><span className="action-icon">{action.icon}</span><span><span className="action-name">{action.label}</span><span className="action-sub">{action.sub}</span></span></span><span className="cost">−{action.cost}</span></button>)}</div><button className="undo-btn" onClick={undo} disabled={!history.length}>Undo last move</button></div>
              <div className="panel dark"><div className="panel-title"><span>Live ecosystem score</span><span> / 1000</span></div><div className="score-meter"><div className="score-meter-head"><span>Current restoration</span><strong>{score.total}</strong></div><div className="meter"><span style={{ width: `${score.total / 10}%` }} /></div></div><div className="score-breakdown"><div className="score-line"><span>Biodiversity</span><strong>{score.biodiversity} / 350</strong></div><div className="score-line"><span>Water balance</span><strong>{score.waterBalance} / 250</strong></div><div className="score-line"><span>Connectivity</span><strong>{score.connectivity} / 200</strong></div><div className="score-line"><span>Pollution control</span><strong>{score.pollutionControl} / 120</strong></div><div className="score-line"><span>Efficiency</span><strong>{score.efficiency} / 80</strong></div></div><button className="primary-btn finish-btn" onClick={finishChallenge}>Finish challenge <span aria-hidden="true">→</span></button></div>
            </aside>
          </div>
        </main>
      )}

      {view === 'results' && <main className="results-shell"><div className="results-header"><div className="eyebrow">Challenge complete · {challenge.id}</div><h1>The habitat<br /><span style={{ color: 'var(--gold)' }}>remembers.</span></h1><p>You made the right kind of progress: enough to change the score, and enough to give the community a little more room to breathe.</p></div><div className="results-grid"><div className="score-card highlight"><div className="grade">Restoration grade {gradeFor(lastScore)}</div><div className="big-score">{lastScore}</div><div className="score-of">out of 1000 possible points</div><div className="score-badges"><span className="score-badge">Rainforest Recovery</span><span className="score-badge">Day {challenge.streak} streak</span></div></div><div className="score-card"><div className="results-summary"><div className="result-stat"><span>Biodiversity</span><strong>{score.biodiversity} / 350</strong></div><div className="result-stat"><span>Water balance</span><strong>{score.waterBalance} / 250</strong></div><div className="result-stat"><span>Moves used</span><strong>{12 - moves} / 12</strong></div><div className="result-stat"><span>Personal best</span><strong>{Math.max(742, lastScore)}</strong></div></div><div className="breakdown-title">Performance summary</div><div className="breakdown-list"><div className="breakdown-row"><label>Biodiversity</label><div className="meter"><span style={{ width: `${(score.biodiversity / 350) * 100}%` }} /></div><strong>{score.biodiversity}</strong></div><div className="breakdown-row"><label>Water balance</label><div className="meter"><span style={{ width: `${(score.waterBalance / 250) * 100}%` }} /></div><strong>{score.waterBalance}</strong></div><div className="breakdown-row"><label>Connectivity</label><div className="meter"><span style={{ width: `${(score.connectivity / 200) * 100}%` }} /></div><strong>{score.connectivity}</strong></div><div className="breakdown-row"><label>Pollution control</label><div className="meter"><span style={{ width: `${(score.pollutionControl / 120) * 100}%` }} /></div><strong>{score.pollutionControl}</strong></div></div></div></div><div className="result-actions"><button className="ghost-btn" onClick={() => openView('home')}>Return home</button><button className="ghost-btn" onClick={shareResult}>Share result card ↗</button><button className="primary-btn" onClick={startChallenge}>Play tomorrow’s mindset ↗</button></div><div className="share-card"><div><strong>Community restoration updated</strong><p>Your {lastScore} points just moved the collective canopy to {communityProgress.toFixed(1)}%.</p></div><button onClick={() => openView('leaderboard')}>See the leaderboard →</button></div></main>}

      {view === 'leaderboard' && <main className="page"><div className="page-heading"><div><div className="section-kicker">The restoration board</div><h1>Who’s changing<br />the landscape?</h1></div><p>Compete with the world, then come back tomorrow and build on your best. Prototype rankings are shown below; production Reddit sync is a separate Devvit layer.</p></div><div className="leaderboard-shell"><div className="tabs"><button className={`tab ${leaderboardTab === 'daily' ? 'active' : ''}`} onClick={() => setLeaderboardTab('daily')}>Today</button><button className={`tab ${leaderboardTab === 'overall' ? 'active' : ''}`} onClick={() => setLeaderboardTab('overall')}>All time</button></div><div className="leaderboard-table"><div className="table-head"><span>Rank</span><span>Restorer</span><span>Score</span><span>Best</span><span>Streak</span></div>{(leaderboardTab === 'daily' ? [['01', 'u/riverkeeper', '924', '924', '18d'], ['02', 'u/green_signal', '886', '903', '11d'], ['03', 'u/mossandmirth', '861', '861', '7d'], ['04', 'u/uppala', `${lastScore || '742'}`, `${Math.max(742, lastScore)}`, '7d'], ['05', 'u/quietcanopy', '728', '850', '5d']] : [['01', 'u/forest_floor', '988', '988', '42d'], ['02', 'u/riverkeeper', '976', '976', '31d'], ['03', 'u/mossandmirth', '954', '967', '27d'], ['04', 'u/green_signal', '932', '946', '23d'], ['05', 'u/uppala', `${Math.max(742, lastScore)}`, `${Math.max(742, lastScore)}`, '7d']]).map(([rank, player, currentScore, best, streak]) => <div className={`table-row ${player === 'u/uppala' ? 'current' : ''}`} key={rank + player}><span className="rank">{rank}</span><span className="player"><span className="avatar">{player.slice(2, 4).toUpperCase()}</span>{player}</span><span className="score-col">{currentScore}</span><span>{best}</span><span>{streak}</span></div>)}<div className="table-footnote">Preview data only · In the Reddit version, rankings will be backed by server-validated Devvit records and the daily challenge ID.</div></div></div></main>}

      {view === 'about' && <main className="page"><div className="page-heading"><div><div className="section-kicker">The idea behind the game</div><h1>Make the future<br />feel playable.</h1></div><p>Last Habitat turns ecosystem restoration into a daily shared ritual: one map, a limited field kit, and a community that sees the difference.</p></div><div className="about-grid"><section className="about-card"><h2>Strategy with a pulse.</h2><p>Most games ask you to take more. Last Habitat asks you to bring something back. Each daily map is a small living system where water, biodiversity, habitat and efficiency are connected.</p><p>The prototype is deliberately transparent: the score comes from the board conditions you create, not random rewards. The most powerful move is often the one that makes a second move better.</p><div className="feature-list"><div><b>01</b><span><strong>Same world, every day.</strong><br />A deterministic challenge means your score is a meaningful comparison.</span></div><div><b>02</b><span><strong>Every habitat counts.</strong><br />Forests, rivers and corridors compound one another.</span></div><div><b>03</b><span><strong>Restore together.</strong><br />Your individual result feeds a shared restoration milestone.</span></div></div></section><section className="about-card dark"><div className="section-kicker" style={{ color: 'var(--gold)' }}>Hackathon build note</div><h2>Prototype now.<br />Devvit next.</h2><p>This preview is a standalone React/TypeScript client. It intentionally labels local ranking and community data as prototype data.</p><p>The Reddit-ready layer should add authenticated Reddit identity, server-side score validation, duplicate submission prevention, persistent player records and Devvit Redis/database writes through official APIs.</p><div className="architecture-note">When the production layer is connected, the daily challenge ID becomes the trust boundary: the client proposes actions, the server validates the resulting board and only then records the restoration.</div></section></div></main>}

      {tutorialOpen && <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="How to play tutorial"><div className="modal"><button className="modal-close" onClick={() => setTutorialOpen(false)} aria-label="Close tutorial">×</button><div className="section-kicker">A 30-second field guide</div><h2>How to bring a habitat back.</h2><p>Read the land, make a considered choice, and watch the whole system respond.</p><div className="tutorial-steps">{[['1', 'Select a damaged tile', 'Tap any tile to inspect what it needs and what it can become.'], ['2', 'Choose a restoration action', 'Actions are different for each terrain and all have a real energy cost.'], ['3', 'Manage limited resources', 'You have 100 energy and 12 moves. Spend them where they connect most life.'], ['4', 'Improve biodiversity', 'Forests, grasslands and clean rivers create a stronger, more diverse ecosystem.'], ['5', 'Complete the daily challenge', 'Finish when you are ready. Your score is calculated from the board you built.'], ['6', 'Compare with the community', 'Your result joins a shared restoration milestone and your daily streak.']].map(([step, title, description]) => <div className="tutorial-step" key={step}><span>{step}</span><div><strong>{title}</strong><small>{description}</small></div></div>)}</div><div className="modal-actions"><button className="ghost-btn" onClick={() => setTutorialOpen(false)}>I’ve got it</button><button className="primary-btn" onClick={() => { setTutorialOpen(false); startChallenge() }}>Play today ↗</button></div></div></div>}
      {toast && <div className="toast"><strong>Habitat note:</strong> {toast}</div>}
    </div>
  )
}

export default App

createRoot(document.getElementById('root')!).render(<App />)
