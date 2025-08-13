import React, { useState } from 'react';
import axios from 'axios';
import { offlineDB } from './offlineDB'; // Offline IndexedDB storage

function RecordForm({ onRecordAdded }) {
  const [operator, setOperator] = useState('');
  const [quantity, setQuantity] = useState('');
  const [machine, setMachine] = useState('');
  const [msg, setMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();

    // --- Frontend Validation ---
    if (!operator.trim() || !machine.trim() || !quantity) {
      setMsg('❌ Please fill all fields.');
      return;
    }
    if (Number(quantity) <= 0) {
      setMsg('❌ Quantity must be greater than 0.');
      return;
    }

    const record = {
      operator: operator.trim(),
      quantity: Number(quantity),
      machine: machine.trim(),
      timestamp: Date.now(),
    };

    const token = localStorage.getItem('token');

    // --- OFFLINE SAVE ---
    if (!navigator.onLine) {
      try {
        await offlineDB.unsynced.add(record);
        setMsg('📦 Saved offline! Will sync when online.');
        setOperator('');
        setQuantity('');
        setMachine('');
        if (onRecordAdded) onRecordAdded();
      } catch (err) {
        console.error(err);
        setMsg('❌ Failed to save offline.');
      } finally {
        setTimeout(() => setMsg(''), 3000);
      }
      return;
    }

    // --- ONLINE SAVE ---
    try {
      await axios.post('http://localhost:5000/records', record, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setMsg('✅ Record saved successfully!');
      setOperator('');
      setQuantity('');
      setMachine('');

      if (onRecordAdded) onRecordAdded();
    } catch (err) {
      console.error(err);
      setMsg('❌ Failed to save record.');
    } finally {
      setTimeout(() => setMsg(''), 3000);
    }
  };

  return (
    <div>
      <h3>Enter Production Record</h3>
      <form className="styled-form" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Operator Name"
          value={operator}
          onChange={(e) => setOperator(e.target.value)}
        />
        <input
          type="text"
          placeholder="Machine Name"
          value={machine}
          onChange={(e) => setMachine(e.target.value)}
        />
        <input
          type="number"
          placeholder="Quantity"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
        />
        <button type="submit" className="btn-primary">Save Record</button>
      </form>

      {msg && (
        <p
          className={
            msg.startsWith('✅') || msg.startsWith('📦')
              ? 'message-success'
              : 'message-error'
          }
        >
          {msg}
        </p>
      )}
    </div>
  );
}

export default RecordForm;
