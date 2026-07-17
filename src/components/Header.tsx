import React from 'react';
import { honeywellProfile } from '../interview/honeywell-profile';

interface HeaderProps {
  onSignOut: () => void;
  userEmail: string;
  isPaid: boolean;
}

export const Header: React.FC<HeaderProps> = ({ onSignOut, userEmail, isPaid }) => {
  return (
    <header style={styles.header}>
      <div style={styles.container}>
        <div style={styles.titleSection}>
          <h1 style={styles.mainTitle}>Transformation Command Center</h1>
          <span style={styles.badge}>Executive Coach</span>
          {isPaid && <span style={styles.paidBadge}>PREMIUM</span>}
        </div>
        <div style={styles.profileSection}>
          <div style={styles.profileItem}>
            <span style={styles.label}>Company</span>
            <span style={styles.value}>{honeywellProfile.company}</span>
          </div>
          <div style={styles.divider} />
          <div style={styles.profileItem}>
            <span style={styles.label}>Target Role</span>
            <span style={styles.value}>{honeywellProfile.roleTitle}</span>
          </div>
          <div style={styles.divider} />
          <div style={styles.profileItem}>
            <span style={styles.label}>Account</span>
            <span style={styles.value}>{userEmail}</span>
          </div>
          <button onClick={onSignOut} style={styles.signOutButton}>
            Sign Out
          </button>
        </div>
      </div>
    </header>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  header: {
    backgroundColor: '#0d0d0d',
    borderBottom: '1px solid #222',
    padding: '16px 24px',
    color: '#ffffff',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  },
  container: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    maxWidth: '1200px',
    margin: '0 auto',
    flexWrap: 'wrap',
    gap: '16px',
  },
  titleSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  mainTitle: {
    fontSize: '20px',
    fontWeight: 700,
    margin: 0,
    letterSpacing: '0.5px',
    textTransform: 'uppercase',
    color: '#f5f5f7',
  },
  badge: {
    backgroundColor: '#ff3b30',
    color: '#ffffff',
    fontSize: '11px',
    fontWeight: 600,
    padding: '2px 8px',
    borderRadius: '4px',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  paidBadge: {
    backgroundColor: '#30d158',
    color: '#000',
    fontSize: '10px',
    fontWeight: 700,
    padding: '2px 8px',
    borderRadius: '4px',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  profileSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    backgroundColor: '#161618',
    padding: '8px 16px',
    borderRadius: '6px',
    border: '1px solid #2d2d30',
    flexWrap: 'wrap',
  },
  profileItem: {
    display: 'flex',
    flexDirection: 'column',
  },
  label: {
    fontSize: '9px',
    color: '#8e8e93',
    textTransform: 'uppercase',
    letterSpacing: '1px',
    marginBottom: '2px',
  },
  value: {
    fontSize: '12px',
    fontWeight: 500,
    color: '#eaeaea',
  },
  divider: {
    width: '1px',
    height: '24px',
    backgroundColor: '#2d2d30',
  },
  signOutButton: {
    backgroundColor: 'transparent',
    color: '#ff453a',
    border: '1px solid rgba(255, 69, 58, 0.3)',
    borderRadius: '6px',
    padding: '6px 12px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
};
