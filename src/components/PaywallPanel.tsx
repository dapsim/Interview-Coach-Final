import React, { useState } from 'react';

interface PaywallPanelProps {
  onUpgrade: () => void;
  reason: string;
  featureLabel: string;
}

export const PaywallPanel: React.FC<PaywallPanelProps> = ({ onUpgrade, reason, featureLabel }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleUpgrade = async () => {
    setLoading(true);
    setError('');
    try {
      await onUpgrade();
    } catch (err: any) {
      setError(err.message || 'Failed to start checkout. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.panel}>
        <div style={styles.iconWrap}>
          <span style={styles.icon}>🔒</span>
        </div>
        <h2 style={styles.title}>Unlock {featureLabel}</h2>
        <p style={styles.reason}>{reason}</p>

        <div style={styles.featureBox}>
          <p style={styles.featureTitle}>Premium includes:</p>
          <ul style={styles.featureList}>
            <li>All 5 interview modes</li>
            <li>Full 6-dimension assessment breakdown</li>
            <li>Transcript download</li>
            <li>Practice session history</li>
            <li>Recommended drill exercises</li>
          </ul>
        </div>

        <button onClick={handleUpgrade} disabled={loading} style={styles.button}>
          {loading ? 'Redirecting to checkout...' : 'Upgrade Now — $29/month'}
        </button>

        {error && <p style={styles.error}>{error}</p>}

        <p style={styles.fine}>
          Cancel anytime. Secure payment via Stripe.
        </p>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: '24px',
  },
  panel: {
    backgroundColor: '#1c1c1e',
    borderRadius: '16px',
    border: '1px solid #2c2c2e',
    padding: '40px',
    maxWidth: '440px',
    textAlign: 'center',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    color: '#ffffff',
  },
  iconWrap: {
    width: '60px',
    height: '60px',
    borderRadius: '50%',
    backgroundColor: 'rgba(255, 59, 48, 0.15)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 20px auto',
  },
  icon: {
    fontSize: '28px',
  },
  title: {
    fontSize: '20px',
    fontWeight: 700,
    margin: '0 0 8px 0',
  },
  reason: {
    fontSize: '14px',
    color: '#aeaeb2',
    lineHeight: 1.5,
    margin: '0 0 24px 0',
  },
  featureBox: {
    backgroundColor: '#0d0d0d',
    borderRadius: '10px',
    padding: '20px',
    marginBottom: '24px',
    textAlign: 'left',
  },
  featureTitle: {
    fontSize: '12px',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    color: '#8e8e93',
    margin: '0 0 10px 0',
  },
  featureList: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  button: {
    backgroundColor: '#ff3b30',
    color: '#fff',
    border: 'none',
    borderRadius: '10px',
    padding: '16px 32px',
    fontSize: '16px',
    fontWeight: 700,
    cursor: 'pointer',
    width: '100%',
    transition: 'background-color 0.2s ease',
  },
  error: {
    marginTop: '12px',
    fontSize: '13px',
    color: '#ff453a',
  },
  fine: {
    marginTop: '16px',
    fontSize: '12px',
    color: '#636366',
  },
};
