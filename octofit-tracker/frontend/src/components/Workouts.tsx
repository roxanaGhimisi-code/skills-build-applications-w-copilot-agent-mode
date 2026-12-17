import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Workout = { title: string; reason: string };
const userEmail = 'mona@example.com';

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ suggestions: Workout[] }>(`/api/workouts/suggestions/${encodeURIComponent(userEmail)}`)
      .then((data) => setSuggestions(data.suggestions))
      .catch(() => setError('Unable to load workout suggestions'))
      .finally(() => setLoading(false));
  }, []);

  return <section className="card h-100"><div className="card-body">
    <h2 className="h4">Workout suggestions</h2>
    {loading && <p role="status">Loading workout suggestions...</p>}
    {!loading && error && <p role="alert">{error}</p>}
    {!loading && !error && suggestions.length === 0 && <p>No workout suggestions available.</p>}
    {!loading && !error && suggestions.length > 0 && <ul>
      {suggestions.map((suggestion, index) => <li key={index}>{suggestion.title}: {suggestion.reason}</li>)}
    </ul>}
  </div></section>;
}
