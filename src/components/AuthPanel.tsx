import React, { useState } from 'react';

interface AuthPanelProps {
  onAuthSuccess: (user: any) => void;
  authError: string;
}

export const AuthPanel: React.FC<AuthPanelProps> = ({ onAuthSuccess, authError }) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await onAuthSuccess({ email, password, mode });
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.panel}>
      <div style={styles.header}>
        <h1 style={styles.title}>Transformation Command Center</h1>
        <span style={styles.badge}>Executive Interview Coach</span>
      </div>

      <p style={styles.subtitle}>
        Sign in to start your mock interview practice for the Honeywell Principal IT Analyst role.
      </p>

      <div style={styles.tabs}>
        <button
          style={{ ...styles.tab, ...(mode === 'signup' ? styles.tabActive : {}) }}
          onClick={() => { setMode('signup'); setError(''); }}
        >
          Create Account
        </button>
        <button
          style={{ ...styles.tab, ...(mode === 'signin' ? styles.tabActive : {}) }}
          onClick={() => { setMode('signin'); setError(''); }}
        >
          Sign In
        </button>
      </div>

      <form onSubmit={handleSubmit} style={styles.form}>
        <input
          type="email"
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          style={styles.input}
          autoComplete="email"
        />
        <input
          type="password"
          placeholder="Password (min 8 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
          style={styles.input}
          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
        />
        <button type="submit" disabled={loading} style={styles.button}>
          {loading
            ? 'Please wait...'
            : mode === 'signup'
              ? 'Create Account & Start Free Trial'
              : 'Sign In'}
        </button>
      </form>

      {(error || authError) && (
        <div style={styles.errorBox}>
          <span style={styles.errorText}>{error || authError}</span>
        </div>
      )}

      <div style={styles.trialInfo}>
        <p style={styles.trialTitle}>Free Trial Includes:</p>
        <ul style={styles.trialList}>
          <li>2 interview modes (Behavioral Leadership + Rapid Fire)</li>
          <li>Overall score + 3 of 6 assessment dimensions</li>
          <li>Live voice interview with AI interviewer</li>
        </ul>
        <p style={styles.upgradeNote}>
          Upgrade to $29/mo for all 5 modes, full assessment, transcript downloads & history.
        </p>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  panel: {
    backgroundColor: '#1c1c1e',
    borderRadius: '12px',
    border: '1px solid #2c2c2e',
    padding: '40px',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    color: '#ffffff',
    maxWidth: '480px',
    margin: '0 auto',
  },
  header: {
    textAlign: 'center',
    marginBottom: '24px',
  },
  title: {
    fontSize: '24px',
    fontWeight: 700,
    margin: '0 0 8px 0',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  badge: {
    backgroundColor: '#ff3b30',
    color: '#fff',
    fontSize: '11px',
    fontWeight: 600,
    padding: '3px 10px',
    borderRadius: '4px',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    display: 'inline-block',
  },
  subtitle: {
    fontSize: '14px',
    color: '#aeaeb2',
    textAlign: 'center',
    marginBottom: '24px',
    lineHeight: 1.5,
  },
  tabs: {
    display: 'flex',
    gap: '8px',
    marginBottom: '24px',
    backgroundColor: '#0d0d0d',
    borderRadius: '8px',
    padding: '4px',
  },
  tab: {
    flex: 1,
    backgroundColor: 'transparent',
    color: '#8e8e93',
    border: 'none',
    borderRadius: '6px',
    padding: '10px',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  tabActive: {
    backgroundColor: '#2c2c2e',
    color: '#ffffff',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  input: {
    backgroundColor: '#0d0d0d',
    border: '1px solid #2d2d30',
    borderRadius: '8px',
    padding: '14px 16px',
    fontSize: '14px',
    color: '#ffffff',
    outline: 'none',
    transition: 'border-color 0.2s ease',
  },
  button: {
    backgroundColor: '#ff3b30',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    padding: '14px',
    fontSize: '14px',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'background-color 0.2s ease',
    marginTop: '8px',
  },
  errorBox: {
    marginTop: '16px',
    padding: '12px 16px',
    backgroundColor: 'rgba(255, 69, 58, 0.1)',
    border: '1px solid rgba(255, 69, 58, 0.2)',
    borderRadius: '8px',
  },
  errorText: {
    color: '#ff453a',
    fontSize: '13px',
  },
  trialInfo: {
    marginTop: '28px',
    padding: '20px',
    backgroundColor: '#0d0d0d',
    borderRadius: '8px',
    border: '1px solid #2d2d30',
  },
  trialTitle: {
    fontSize: '12px',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    color: '#8e8e93',
    margin: '0 0 10px 0',
  },
  trialList: {
    listStyle: 'none',
    padding: 0,
    margin: '0 0 16px 0',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  upgradeNote: {
    fontSize: '12px',
    color: '#aeaeb2',
    lineHeight: 1.4,
    margin: 0,
  },
};
