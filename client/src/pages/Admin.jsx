import { useEffect, useState } from 'react';
import api from '../api';
import { STATUSES } from '../constants';

function Row({ issue, reload }) {
  const [status, setStatus] = useState(issue.status);
  const [remark, setRemark] = useState(issue.adminRemark || '');

  const save = async () => {
    await api.put(`/issues/${issue._id}/status`, { status, adminRemark: remark });
    reload();
  };
  const del = async () => {
    if (window.confirm('Delete this issue?')) {
      await api.delete('/issues/' + issue._id);
      reload();
    }
  };

  return (
    <tr>
      <td>{issue.title}</td>
      <td>{issue.category}</td>
      <td>{issue.area}</td>
      <td>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </td>
      <td><input value={remark} onChange={(e) => setRemark(e.target.value)} placeholder="Admin remark" /></td>
      <td>
        <button onClick={save}>Save</button>{' '}
        <button className="danger" onClick={del}>Delete</button>
      </td>
    </tr>
  );
}

export default function Admin() {
  const [stats, setStats] = useState(null);
  const [issues, setIssues] = useState([]);
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');

  const load = async () => {
    const s = await api.get('/stats');
    const i = await api.get('/issues', { params: { status, category } });
    setStats(s.data);
    setIssues(i.data);
  };

  useEffect(() => { load(); }, [status, category]);

  if (!stats) return <p>Loading...</p>;
  const max = Math.max(1, ...Object.values(stats.byCategory));

  return (
    <div>
      <h2>Admin Dashboard</h2>
      <div className="stats">
        <div className="stat"><h1>{stats.total}</h1><p>Total</p></div>
        <div className="stat yellow"><h1>{stats.pending}</h1><p>Pending</p></div>
        <div className="stat blue"><h1>{stats.inProgress}</h1><p>In Progress</p></div>
        <div className="stat green"><h1>{stats.resolved}</h1><p>Resolved</p></div>
      </div>

      <h3>Issues by Category</h3>
      <div className="bars">
        {Object.entries(stats.byCategory).map(([name, count]) => (
          <div key={name} className="bar-row">
            <span className="bar-label">{name}</span>
            <div className="bar" style={{ width: (count / max) * 100 + '%' }}>{count}</div>
          </div>
        ))}
      </div>

      <h3>Manage Issues</h3>
      <div className="filters">
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All Status</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All Categories</option>
          {['Pothole', 'Garbage', 'Water Leakage', 'Streetlight', 'Drainage', 'Other'].map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table>
          <thead>
            <tr><th>Title</th><th>Category</th><th>Area</th><th>Status</th><th>Remark</th><th>Action</th></tr>
          </thead>
          <tbody>
            {issues.map((i) => <Row key={i._id + i.updatedAt} issue={i} reload={load} />)}
          </tbody>
        </table>
      </div>
    </div>
  );
}