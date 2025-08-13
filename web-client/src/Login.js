import React, { useState } from 'react';

function Login({ onLoginSuccess, onShowRegister }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const res = await fetch('http://localhost:5000/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      if (!res.ok) {
        let data = {};
        try {
          data = await res.json();
        } catch {}
        throw new Error(data.message || 'Login failed');
      }

      const data = await res.json();

      // Normalize role before storing to avoid case mismatches
      const lowerRole = (data.role || '').toLowerCase().trim();

      localStorage.setItem('token', data.token);
      localStorage.setItem('role', lowerRole);

      // Pass token & role to App.js so it can set state correctly
      onLoginSuccess(data.token, lowerRole);

    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h1 className="auth-title">🔐 Login</h1>

        {error && <div className="alert alert-danger">{error}</div>}

        <form onSubmit={handleSubmit}>
          <input
            className="form-control"
            type="text"
            placeholder="Enter username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoFocus
          />

          <input
            className="form-control"
            type="password"
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit" className="btn btn-primary btn-block">
            Login
          </button>
        </form>

        {/* Entry point for switching to Register page */}
        <p className="auth-switch">
          Don’t have an account?{' '}
          <span
            className="link-btn"
            onClick={onShowRegister}
            role="button"
            tabIndex={0}
          >
            Register
          </span>
        </p>
      </div>
    </div>
  );
}

export default Login;
