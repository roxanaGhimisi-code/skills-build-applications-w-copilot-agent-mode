import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ leaderboard: LeaderboardEntry[] }>('/api/leaderboard')
      .then((data) => setEntries(data.leaderboard))
      .catch(() => setError('Unable to load leaderboard'))
      .finally(() => setLoading(false));
  }, []);

  return <section className="card h-100"><div className="card-body">
    <h2 className="h4">Leaderboard</h2>
    {loading && <p role="status">Loading leaderboard...</p>}
    {!loading && error && <p role="alert">{error}</p>}
    {!loading && !error && entries.length === 0 && <p>No leaderboard rankings available.</p>}
    {!loading && !error && entries.length > 0 && <ol>
      {entries.map((entry) => <li key={entry.teamName}>{entry.teamName}: {entry.totalPoints} points</li>)}
    </ol>}
  </div></section>;
}
