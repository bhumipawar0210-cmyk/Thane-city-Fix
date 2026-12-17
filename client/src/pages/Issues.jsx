import { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from './components/useAuth';
import IssueCard from './components/IssueCard';
import { CATEGORIES, AREAS, STATUSES } from '../constants';

export default function Issues() {
  const [issues, setIssues] = useState([]);
  const [filters, setFilters] = useState({ search: '', category: '', status: '', area: '' });
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const load = async () => {
    setLoading(true);
    const { data } = await api.get('/issues', { params: filters });
    setIssues(data);
    setLoading(false);
  };

  useEffect(() => { load(); }, [filters]);

  const upvote = async (id) => {
    if (!user) return alert('Please login to upvote');
    await api.put(`/issues/${id}/upvote`);
    load();
  };

  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });

  return (
    <div>
      <h2>All Reported Issues</h2>
      <div className="filters">
        <input placeholder="Search title..." value={filters.search} onChange={set('search')} />
        <select value={filters.category} onChange={set('category')}>
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={filters.status} onChange={set('status')}>
          <option value="">All Status</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={filters.area} onChange={set('area')}>
          <option value="">All Areas</option>
          {AREAS.map((a) => <option key={a}>{a}</option>)}
        </select>
      </div>
      {loading ? <p>Loading...</p> : issues.length === 0 ? <p>No issues found.</p> : (
        <div className="grid">
          {issues.map((i) => (
            <IssueCard key={i._id} issue={i} onUpvote={upvote} userId={user?.id} />
          ))}
        </div>
      )}
    </div>
  );
}