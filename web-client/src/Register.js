import React, { useState } from 'react';
import axios from 'axios';

function Register({ onRegistered, onShowLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('operator');
  const [msg, setMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Basic validation
    if (!username.trim() || !password.trim()) {
      setMsg('❌ Username and password are required.');
      return;
    }

    try {
      // Normalize role to lowercase before sending
      await axios.post('http://localhost:5000/register', {
        username: username.trim(),
        password,
        role: role.toLowerCase().trim(),
      });

      setMsg('✅ Registration successful! You can now log in.');
      setUsername('');
      setPassword('');
      setRole('operator');

      if (onRegistered) onRegistered();

    } catch (err) {
      setMsg(err.response?.data?.message || '❌ Registration failed.');
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h1 className="auth-title">📝 Register</h1>

        {msg && (
          <div
            className={`alert ${
              msg.startsWith('✅') ? 'alert-success' : 'alert-danger'
            }`}
          >
            {msg}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            className="form-control"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />

          <input
            type="password"
            className="form-control"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <select
            className="form-select"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="operator">Operator</option>
            <option value="supervisor">Supervisor</option>
          </select>

          <button type="submit" className="btn btn-primary btn-block">
            Register
          </button>
        </form>

        {/* Link to switch to login */}
        <p className="auth-switch">
          Already have an account?{' '}
          <span
            className="link-btn"
            onClick={onShowLogin}
            role="button"
            tabIndex={0}
          >
            Login here
          </span>
        </p>
      </div>
    </div>
  );
}

export default Register;
