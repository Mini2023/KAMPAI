import { useEffect, useMemo } from 'react';
import { Award, FlaskConical, RotateCcw, Settings2, ShieldAlert } from 'lucide-react';
import type { ActiveSession, PlayerStats } from '../types/game';
import { BARTENDERS } from '../data/bartenders';
import { soundEngine } from '../engine/audio';

export interface BarReceiptScreenProps {
  session: ActiveSession;
  onPlayAgain: () => void;
  onBackToSetup: () => void;
}

interface ReceiptAward {
  id: string;
  emoji: string;
  title: string;
  winner: string;
  detail: string;
  kind: 'liver' | 'chicken' | 'alchemy';
}

function pickIronLiver(players: PlayerStats[]): PlayerStats | null {
  if (players.length === 0) return null;
  return [...players].sort((a, b) => {
    if (b.courageScore !== a.courageScore) return b.courageScore - a.courageScore;
    if (b.fiveStarsSurvived !== a.fiveStarsSurvived) {
      return b.fiveStarsSurvived - a.fiveStarsSurvived;
    }
    return b.drinksAccepted - a.drinksAccepted;
  })[0] ?? null;
}

function pickHonoraryChicken(players: PlayerStats[]): PlayerStats | null {
  if (players.length === 0) return null;
  return [...players].sort((a, b) => {
    const scoreB = b.refusals + b.chickenedOut * 2;
    const scoreA = a.refusals + a.chickenedOut * 2;
    if (scoreB !== scoreA) return scoreB - scoreA;
    if (b.chickenedOut !== a.chickenedOut) return b.chickenedOut - a.chickenedOut;
    return b.refusals - a.refusals;
  })[0] ?? null;
}

function pickAlchemySurvivor(players: PlayerStats[]): PlayerStats | null {
  if (players.length === 0) return null;
  return [...players].sort((a, b) => {
    if (b.weirdMixesSurvived !== a.weirdMixesSurvived) {
      return b.weirdMixesSurvived - a.weirdMixesSurvived;
    }
    return b.courageScore - a.courageScore;
  })[0] ?? null;
}

export function BarReceiptScreen({
  session,
  onPlayAgain,
  onBackToSetup,
}: BarReceiptScreenProps) {
  useEffect(() => {
    soundEngine.playReceiptPrint();
  }, []);

  const bartender = BARTENDERS[session.bartenderId];

  const formattedTimestamp = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(session.startedAt));
    } catch {
      return new Date(session.startedAt).toLocaleString();
    }
  }, [session.startedAt]);

  const totalDrinksPoured = useMemo(
    () =>
      session.players.reduce(
        (sum, player) => sum + player.drinksAccepted + player.chickenedOut,
        0,
      ),
    [session.players],
  );

  const awards = useMemo<ReceiptAward[]>(() => {
    const list: ReceiptAward[] = [];

    const liver = pickIronLiver(session.players);
    if (liver && (liver.courageScore > 0 || liver.drinksAccepted > 0)) {
      const fiveStarNote =
        liver.fiveStarsSurvived > 0
          ? ` · ${liver.fiveStarsSurvived}× 5★ survived`
          : '';
      list.push({
        id: 'iron-liver',
        emoji: '🏆',
        title: 'Iron Liver',
        winner: liver.name,
        detail: `${liver.courageScore} courage pts${fiveStarNote}`,
        kind: 'liver',
      });
    } else {
      list.push({
        id: 'iron-liver',
        emoji: '🏆',
        title: 'Iron Liver',
        winner: 'No Champion Yet',
        detail: 'Bar closed before the first pour landed!',
        kind: 'liver',
      });
    }

    const chicken = pickHonoraryChicken(session.players);
    const chickenTotal = chicken ? chicken.refusals + chicken.chickenedOut : 0;
    if (chicken && chickenTotal > 0) {
      const parts: string[] = [];
      if (chicken.refusals > 0) parts.push(`${chicken.refusals} refused`);
      if (chicken.chickenedOut > 0) parts.push(`${chicken.chickenedOut} chickened out`);
      list.push({
        id: 'honorary-chicken',
        emoji: '🐔',
        title: 'Honorary Chicken',
        winner: chicken.name,
        detail: parts.join(' · '),
        kind: 'chicken',
      });
    } else {
      list.push({
        id: 'honorary-chicken',
        emoji: '🐔',
        title: 'Honorary Chicken',
        winner: 'Zero Refusals — Respect!',
        detail: 'Not a single glass turned down all night.',
        kind: 'chicken',
      });
    }

    const alchemist = pickAlchemySurvivor(session.players);
    if (alchemist && alchemist.weirdMixesSurvived > 0) {
      list.push({
        id: 'alchemy-survivor',
        emoji: '🧪',
        title: 'Alchemy Survivor',
        winner: alchemist.name,
        detail: `${alchemist.weirdMixesSurvived} weird ${alchemist.weirdMixesSurvived === 1 ? 'mix' : 'mixes'} survived`,
        kind: 'alchemy',
      });
    }

    return list;
  }, [session.players]);

  const handlePlayAgain = () => {
    soundEngine.playCheers();
    onPlayAgain();
  };

  const handleBackToSetup = () => {
    soundEngine.playTap();
    onBackToSetup();
  };

  return (
    <div className="receipt-screen" data-bartender={session.bartenderId}>
      <main className="receipt-main">
        <article className="receipt-paper anim-card-rise" aria-label="KAMPAI Bar Tab Receipt">
          <div className="receipt-serrated-top" aria-hidden="true" />

          <header className="receipt-header">
            <div className="receipt-header-top">
              <div>
                <p className="receipt-jp-title" lang="ja">
                  領収書 / KAMPAI BAR TAB
                </p>
                <h1 className="receipt-brand">KAMPAI! AFTER HOURS</h1>
              </div>
              <div className="receipt-hanko-stamp" aria-label={`Bartender stamp ${bartender.name}`}>
                <span lang="ja">{bartender.kanji}</span>
              </div>
            </div>

            <dl className="receipt-meta-grid">
              <div className="receipt-meta-row">
                <dt>Bartender</dt>
                <dd>
                  {bartender.name} ({bartender.title})
                </dd>
              </div>
              <div className="receipt-meta-row">
                <dt>Bar Mode</dt>
                <dd>
                  {session.ageMode === '16+' ? '16+ Fermented (Beer & Wine)' : '18+ Full Bar'}
                </dd>
              </div>
              <div className="receipt-meta-row">
                <dt>Session</dt>
                <dd>{formattedTimestamp}</dd>
              </div>
              <div className="receipt-meta-row">
                <dt>Rounds</dt>
                <dd>
                  {session.roundNumber} ({session.turnsCompleted}{' '}
                  {session.turnsCompleted === 1 ? 'turn' : 'turns'})
                </dd>
              </div>
              <div className="receipt-meta-row">
                <dt>Drinks Poured</dt>
                <dd>{totalDrinksPoured}</dd>
              </div>
            </dl>
          </header>

          <hr className="receipt-divider" />

          <section className="receipt-awards" aria-label="Night Highlight Awards">
            <h2 className="receipt-section-heading">
              <span>HOUSE AWARDS</span>
              <span lang="ja">今夜の表彰</span>
            </h2>

            <ul className="receipt-awards-list">
              {awards.map((award) => (
                <li key={award.id} className={`receipt-award-item is-${award.kind}`}>
                  <span className="receipt-award-icon" aria-hidden="true">
                    {award.kind === 'liver' ? (
                      <Award size={18} />
                    ) : award.kind === 'chicken' ? (
                      <ShieldAlert size={18} />
                    ) : (
                      <FlaskConical size={18} />
                    )}
                  </span>
                  <div className="receipt-award-body">
                    <span className="receipt-award-label">
                      <span aria-hidden="true">{award.emoji} </span>
                      {award.title}
                    </span>
                    <strong className="receipt-award-winner">{award.winner}</strong>
                    <span className="receipt-award-detail">{award.detail}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <hr className="receipt-divider" />

          <section className="receipt-tab-section" aria-label="Per-player itemized tab">
            <h2 className="receipt-section-heading">
              <span>ITEMIZED TAB</span>
              <span lang="ja">お会計明細</span>
            </h2>

            <div className="receipt-table-wrap">
              <table className="receipt-table">
                <caption className="visually-hidden">
                  Itemized drinks, five-star pulls, refusals, and chicken-outs per player
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Player</th>
                    <th scope="col">Drinks</th>
                    <th scope="col">5★</th>
                    <th scope="col">Refused</th>
                    <th scope="col">Chicken</th>
                  </tr>
                </thead>
                <tbody>
                  {session.players.map((player) => (
                    <tr key={player.id}>
                      <th scope="row" className="receipt-player-cell">
                        {player.name}
                      </th>
                      <td>{player.drinksAccepted}</td>
                      <td>{player.fiveStarsSurvived}</td>
                      <td>{player.refusals}</td>
                      <td>{player.chickenedOut}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <hr className="receipt-divider" />

          <footer className="receipt-paper-footer">
            <p className="receipt-signoff">
              <span lang="ja">毎度ありがとうございます！</span>
              <span> · STAY HYDRATED &amp; GET HOME SAFE</span>
            </p>
            <div className="receipt-barcode" aria-hidden="true" />
          </footer>

          <div className="receipt-serrated-bottom" aria-hidden="true" />
        </article>

        <div className="receipt-actions">
          <button
            type="button"
            className="btn-primary btn-receipt-primary"
            onClick={handlePlayAgain}
          >
            <RotateCcw size={18} aria-hidden="true" />
            <span>ANOTHER ROUND (SAME CREW)</span>
          </button>

          <button
            type="button"
            className="btn-secondary btn-receipt-secondary"
            onClick={handleBackToSetup}
          >
            <Settings2 size={18} aria-hidden="true" />
            <span>BACK TO SETUP</span>
          </button>
        </div>
      </main>
    </div>
  );
}
