import React, { useEffect, useState } from 'react';
import axios from 'axios';

const PAGE_SIZE = 10;

function RecordsList({ refreshKey }) {
  const [records, setRecords] = useState([]);
  const [filteredRecords, setFilteredRecords] = useState([]);

  // Filters saved in localStorage for persistence
  const [searchTerm, setSearchTerm] = useState(localStorage.getItem('searchTerm') || '');
  const [selectedOperator, setSelectedOperator] = useState(localStorage.getItem('selectedOperator') || '');
  const [selectedMachine, setSelectedMachine] = useState(localStorage.getItem('selectedMachine') || '');
  const [fromDate, setFromDate] = useState(localStorage.getItem('fromDate') || '');
  const [toDate, setToDate] = useState(localStorage.getItem('toDate') || '');

  const [operators, setOperators] = useState([]);
  const [machines, setMachines] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);

  const [editId, setEditId] = useState(null);
  const [editData, setEditData] = useState({ operator: '', quantity: '', machine: '' });

  // Always store role lowercase for consistent checks
  const role = (localStorage.getItem('role') || '').toLowerCase();

  // Fetch records
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setError('No token found. Please login again.');
      return;
    }
    setLoading(true);
    axios
      .get('http://localhost:5000/records', {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => {
        setRecords(res.data);
        setOperators([...new Set(res.data.map(r => r.operator).filter(Boolean))]);
        setMachines([...new Set(res.data.map(r => r.machine).filter(Boolean))]);
      })
      .catch(err => {
        setError(err.response?.data?.message || 'Failed to load records');
      })
      .finally(() => {
        setLoading(false);
        setPage(1);
      });
  }, [refreshKey]);

  // Apply filters & save them
  useEffect(() => {
    localStorage.setItem('searchTerm', searchTerm);
    localStorage.setItem('selectedOperator', selectedOperator);
    localStorage.setItem('selectedMachine', selectedMachine);
    localStorage.setItem('fromDate', fromDate);
    localStorage.setItem('toDate', toDate);

    let filtered = [...records];
    if (selectedOperator) filtered = filtered.filter(r => r.operator === selectedOperator);
    if (selectedMachine) filtered = filtered.filter(r => r.machine === selectedMachine);
    if (fromDate) filtered = filtered.filter(r => new Date(r.timestamp) >= new Date(fromDate));
    if (toDate) {
      const end = new Date(toDate);
      end.setHours(23, 59, 59, 999);
      filtered = filtered.filter(r => new Date(r.timestamp) <= end);
    }
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(r =>
        r.operator?.toLowerCase().includes(term) ||
        r.machine?.toLowerCase().includes(term) ||
        String(r.quantity)?.includes(term) ||
        new Date(r.timestamp).toLocaleString().toLowerCase().includes(term)
      );
    }
    setFilteredRecords(filtered);
    setPage(1);
  }, [searchTerm, selectedOperator, selectedMachine, fromDate, toDate, records]);

  // Edit functions
  const startEdit = (r) => {
    setEditId(r.id);
    setEditData({ operator: r.operator, quantity: r.quantity, machine: r.machine });
  };
  const cancelEdit = () => setEditId(null);
  const saveEdit = async () => {
    const { operator, quantity, machine } = editData;
    if (!operator.trim() || !machine.trim() || !quantity) return alert('All fields required');
    const token = localStorage.getItem('token');
    try {
      await axios.put(`http://localhost:5000/records/${editId}`, { operator, quantity, machine }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setEditId(null);
      window.location.reload();
    } catch (err) {
      alert(err.response?.data?.message || 'Update failed');
    }
  };
  const deleteRecord = async (id) => {
    if (!window.confirm('Delete record?')) return;
    const token = localStorage.getItem('token');
    try {
      await axios.delete(`http://localhost:5000/records/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      window.location.reload();
    } catch (err) {
      alert(err.response?.data?.message || 'Delete failed');
    }
  };

  // Pagination setup
  const pageCount = Math.ceil(filteredRecords.length / PAGE_SIZE);
  const display = filteredRecords.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // CSV Export
  const exportCSV = () => {
    if (!filteredRecords.length) return alert('No records to export');
    const headers = Object.keys(filteredRecords[0]);
    const csvRows = [
      headers.join(','),
      ...filteredRecords.map(row => headers.map(field => `"${row[field]}"`).join(','))
    ].join('\n');
    const blob = new Blob([csvRows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'records.csv';
    a.click();
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h2>📋 Production Records</h2>
        {role === 'supervisor' && (
          <button onClick={exportCSV} className="btn btn-primary">
            Export CSV
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="filter-bar">
        <select value={selectedOperator} onChange={e => setSelectedOperator(e.target.value)}>
          <option value="">All Operators</option>
          {operators.map(op => <option key={op}>{op}</option>)}
        </select>

        <select value={selectedMachine} onChange={e => setSelectedMachine(e.target.value)}>
          <option value="">All Machines</option>
          {machines.map(mc => <option key={mc}>{mc}</option>)}
        </select>

        <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} />
        <input type="date" value={toDate} onChange={e => setToDate(e.target.value)} />
        <input
          type="text"
          placeholder="Search..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
        />

        <button onClick={() => {
          setSearchTerm('');
          setSelectedOperator('');
          setSelectedMachine('');
          setFromDate('');
          setToDate('');
        }} className="btn btn-secondary">
          Clear
        </button>
      </div>

      {/* Table */}
      {loading && <p>Loading...</p>}
      {error && <div className="alert alert-danger">{error}</div>}
      {!!display.length && !loading && (
        <div className="table-container">
          <table className="styled-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Operator</th>
                <th>Machine</th>
                <th>Quantity</th>
                <th>Timestamp</th>
                {role === 'supervisor' && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {display.map(r => (
                <tr key={r.id}>
                  <td>{r.id}</td>
                  <td>{editId === r.id ?
                    <input value={editData.operator} onChange={e => setEditData({ ...editData, operator: e.target.value })} /> :
                    r.operator}
                  </td>
                  <td>{editId === r.id ?
                    <input value={editData.machine} onChange={e => setEditData({ ...editData, machine: e.target.value })} /> :
                    r.machine}
                  </td>
                  <td>{editId === r.id ?
                    <input type="number" value={editData.quantity} onChange={e => setEditData({ ...editData, quantity: e.target.value })} /> :
                    r.quantity}
                  </td>
                  <td>{new Date(r.timestamp).toLocaleString()}</td>
                  {role === 'supervisor' && (
                    <td>
                      {editId === r.id ? (
                        <>
                          <button onClick={saveEdit} className="btn btn-primary btn-sm">Save</button>
                          <button onClick={cancelEdit} className="btn btn-secondary btn-sm">Cancel</button>
                        </>
                      ) : (
                        <>
                          <button onClick={() => startEdit(r)} className="btn btn-primary btn-sm">Edit</button>
                          <button onClick={() => deleteRecord(r.id)} className="btn btn-danger btn-sm">Delete</button>
                        </>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {display.length > 0 && (
        <div className="pagination">
          <button disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</button>
          <span>Page {page} of {pageCount}</span>
          <button disabled={page === pageCount} onClick={() => setPage(p => p + 1)}>Next</button>
        </div>
      )}

      {!display.length && !loading && <p>No matching records found</p>}
    </div>
  );
}

export default RecordsList;
