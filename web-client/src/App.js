import React, { useState, useEffect } from 'react';
import Login from './Login';
import Register from './Register';
import RecordForm from './RecordForm';
import RecordsList from './RecordsList';
import { offlineDB } from './offlineDB'; // for offline sync
import './App.css';

function App() {
  // Ensure role is always lowercase for consistent checks
  const [loggedIn, setLoggedIn] = useState(!!localStorage.getItem('token'));
  const [role, setRole] = useState((localStorage.getItem('role') || '').toLowerCase());
  const [refreshKey, setRefreshKey] = useState(0);
  const [showRegister, setShowRegister] = useState(false);
  const [offline, setOffline] = useState(!navigator.onLine);

  /** ------------ OFFLINE SYNC: Step 4 ------------ **/
  useEffect(() => {
    async function syncOfflineRecords() {
      const unsyncedRecords = await offlineDB.unsynced.toArray();

      for (const record of unsyncedRecords) {
        try {
          const token = localStorage.getItem('token');
          const res = await fetch('http://localhost:5000/records', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token && { Authorization: `Bearer ${token}` }),
            },
            body: JSON.stringify(record),
          });

          if (res.ok) {
            await offlineDB.unsynced.delete(record.id);
            setRefreshKey(prev => prev + 1); // refresh list after sync
          } else {
            break; // stop sync on error to retry later
          }
        } catch {
          break; // network/server error, retry next time
        }
      }
    }

    const handleOnline = () => {
      setOffline(false);
      syncOfflineRecords();
    };
    const handleOffline = () => setOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Try to sync immediately if already online and logged in
    if (navigator.onLine && loggedIn) {
      syncOfflineRecords();
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [loggedIn]);
  /** ---------------------------------------------- **/

  // When logging in, force role to lowercase
  const handleLogin = (_, userRole) => {
    const lowerRole = (userRole || '').toLowerCase().trim();
    localStorage.setItem('role', lowerRole);
    setRole(lowerRole);
    setLoggedIn(true);
  };

  const handleRecordAdded = () => {
    setRefreshKey(prev => prev + 1);
  };

  const handleLogout = () => {
    localStorage.clear();
    setLoggedIn(false);
    setRole('');
  };

  const handleRegistered = () => {
    setShowRegister(false);
  };

  return (
    <div className="container">
      {/* Offline status banner */}
      {offline && loggedIn && (
        <div className="alert alert-danger">
          You are offline — records will sync automatically when back online.
        </div>
      )}

      {!loggedIn ? (
        <>
          {showRegister ? (
            <Register
              onRegistered={handleRegistered}
              onShowLogin={() => setShowRegister(false)}
            />
          ) : (
            <Login
              onLoginSuccess={handleLogin}
              onShowRegister={() => setShowRegister(true)}
            />
          )}
        </>
      ) : (
        <>
          <header className="dashboard-header">
            <h2>Welcome, {role}!</h2>
            <button className="btn-logout" onClick={handleLogout}>
              Logout
            </button>
          </header>

          {/* Always show form */}
          <section className="form-section">
            <RecordForm onRecordAdded={handleRecordAdded} />
          </section>

          {/* Only show dashboard list for supervisors */}
          {role === 'supervisor' && (
            <section className="list-section">
              <RecordsList refreshKey={refreshKey} />
            </section>
          )}
        </>
      )}
    </div>
  );
}

export default App;
