import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from './components/useAuth';
import { AREAS, CATEGORIES } from '../constants';

export default function ReportIssue() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    try {
      await api.post('/issues', formData);
      navigate('/issues');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit the issue');
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return <p>Please <Link to="/login">login</Link> to report an issue.</p>;
  }

  return (
    <form className="form" onSubmit={submit}>
      <h2>Report an Issue</h2>
      {error && <p className="error">{error}</p>}
      <input name="title" placeholder="Issue title" required />
      <textarea name="description" placeholder="Describe the issue" required rows="4" />
      <select name="category" required defaultValue="">
        <option value="" disabled>Select a category</option>
        {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
      </select>
      <select name="area" required defaultValue="">
        <option value="" disabled>Select an area</option>
        {AREAS.map((area) => <option key={area}>{area}</option>)}
      </select>
      <input name="address" placeholder="Street address (optional)" />
      <input name="image" type="file" accept="image/*" />
      <button disabled={loading}>{loading ? 'Submitting...' : 'Submit issue'}</button>
    </form>
  );
}