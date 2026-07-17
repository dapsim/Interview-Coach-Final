import React, { useEffect, useState } from 'react';

export interface HistorySession {
  id: string;
  date: string;
  modeLabel: string;
  overallScore: number;
}

export const HistoryPanel: React.FC = () => {
  const [sessions, setSessions] = useState<HistorySession[]>([]);

  // Load history from localStorage
  useEffect(() => {
    const fetchHistory = () => {
      try {
        const stored = localStorage.getItem('interview-history');
        if (stored) {
          setSessions(JSON.parse(stored));
        }
      } catch (err) {
        console.error('Failed to read session history', err);
      }
    };

    fetchHistory();

    // Listen for custom event or storage event if needed, but standard React state flow from parent handles dynamic insertions.
    window.addEventListener('storage', fetchHistory);
    return () => {
      window.removeEventListener('storage', fetchHistory);
    };
  }, []);

  const handleClearHistory = () => {
    try {
      localStorage.removeItem('interview-history');
      setSessions([]);
    } catch (err) {
      console.error('Failed to clear session history', err);
    }
  };

  return (
    <div style={styles.panel}>
      <div style={styles.header}>
        <h3 style={styles.title}>Historical Coaching Run Logs</h3>
        {sessions.length > 0 && (
          <button style={styles.clearButton} onClick={handleClearHistory}>
            Clear Audit Trail
          </button>
        )}
      </div>

      {sessions.length === 0 ? (
        <div style={styles.emptyState}>
          <p style={styles.emptyText}>No archived simulation logs available in local cache.</p>
        </div>
      ) : (
        <div style={styles.tableContainer}>
          <table style={styles.table}>
            <thead>
              <tr style={styles.tableHeaderRow}>
                <th style={{ ...styles.th, textAlign: 'left' }}>Date & Time</th>
                <th style={{ ...styles.th, textAlign: 'left' }}>Simulation Mode</th>
                <th style={{ ...styles.th, textAlign: 'right' }}>Performance Score</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((session) => (
                <tr key={session.id} style={styles.tableRow}>
                  <td style={styles.td}>{new Date(session.date).toLocaleString()}</td>
                  <td style={styles.td}>{session.modeLabel}</td>
                  <td style={{ ...styles.td, textAlign: 'right', fontWeight: 'bold' }}>
                    <span style={{ color: session.overallScore >= 90 ? '#30d158' : '#ffd60a' }}>
                      {session.overallScore}/100
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  panel: {
    backgroundColor: '#1c1c1e',
    borderRadius: '12px',
    border: '1px solid #2c2c2e',
    padding: '24px',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    color: '#ffffff',
    maxWidth: '1000px',
    margin: '32px auto 0 auto',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '16px',
  },
  title: {
    fontSize: '14px',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    color: '#8e8e93',
    margin: 0,
  },
  clearButton: {
    backgroundColor: 'transparent',
    color: '#ff453a',
    border: '1px solid rgba(255, 69, 58, 0.3)',
    borderRadius: '4px',
    padding: '6px 12px',
    fontSize: '11px',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  emptyState: {
    padding: '32px 16px',
    border: '1px dashed #2c2c2e',
    borderRadius: '8px',
    textAlign: 'center',
  },
  emptyText: {
    color: '#8e8e93',
    fontSize: '13px',
    margin: 0,
  },
  tableContainer: {
    overflowX: 'auto',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '13px',
  },
  tableHeaderRow: {
    borderBottom: '1px solid #2c2c2e',
  },
  th: {
    color: '#8e8e93',
    fontWeight: 500,
    padding: '12px 8px',
  },
  tableRow: {
    borderBottom: '1px solid #161618',
  },
  td: {
    color: '#eaeaea',
    padding: '12px 8px',
  },
};
