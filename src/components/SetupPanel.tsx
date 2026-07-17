import React, { useState } from 'react';
import { MODES, InterviewMode } from '../interview/modes';

interface SetupPanelProps {
  onStart: (mode: InterviewMode) => void;
  isPaidUser: boolean;
  trialModeIds: Set<string>;
}

export const SetupPanel: React.FC<SetupPanelProps> = ({ onStart, isPaidUser, trialModeIds }) => {
  const availableModes = isPaidUser
    ? MODES
    : MODES.filter((m) => trialModeIds.has(m.id));

  const [selectedMode, setSelectedMode] = useState<InterviewMode>(availableModes[0] || MODES[0]);

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    return `${mins} min${mins !== 1 ? 's' : ''}`;
  };

  return (
    <div style={styles.panel}>
      <h2 style={styles.title}>Select Interview Simulation Mode</h2>
      <p style={styles.subtitle}>
        {isPaidUser
          ? 'Choose any mode. Each tests different executive dimensions.'
          : 'Your free trial includes 2 modes. Upgrade to unlock all 5.'}
      </p>

      <div style={styles.grid}>
        {MODES.map((mode) => {
          const isLocked = !isPaidUser && !trialModeIds.has(mode.id);
          const isSelected = !isLocked && mode.id === selectedMode.id;
          return (
            <button
              key={mode.id}
              onClick={() => {
                if (isLocked) {
                  onStart(mode); // App.tsx will show paywall
                  return;
                }
                setSelectedMode(mode);
              }}
              style={{
                ...styles.card,
                ...(isSelected ? styles.selectedCard : {}),
                ...(isLocked ? styles.lockedCard : {}),
              }}
            >
              <div style={styles.cardHeader}>
                <span style={styles.cardTitle}>{mode.label}</span>
                <div style={styles.badgeContainer}>
                  {isLocked && <span style={styles.lockBadge}>🔒 PREMIUM</span>}
                  <span style={{
                    ...styles.durationBadge,
                    ...(isSelected ? styles.selectedDurationBadge : {}),
                  }}>
                    {formatDuration(mode.duration)}
                  </span>
                </div>
              </div>
              <p style={{
                ...styles.cardDescription,
                ...(isLocked ? styles.lockedDescription : {}),
              }}>
                {mode.description}
              </p>
            </button>
          );
        })}
      </div>

      <div style={styles.summaryContainer}>
        <div style={styles.summaryDetails}>
          <div style={styles.summaryRow}>
            <span style={styles.summaryLabel}>Selected Configuration</span>
            <span style={styles.summaryValue}>
              {availableModes.find((m) => m.id === selectedMode.id)?.label || selectedMode.label}
            </span>
          </div>
          <div style={styles.summaryRow}>
            <span style={styles.summaryLabel}>Expected Duration</span>
            <span style={styles.summaryValue}>{formatDuration(selectedMode.duration)}</span>
          </div>
          {!isPaidUser && (
            <div style={styles.summaryRow}>
              <span style={styles.summaryLabel}>Plan</span>
              <span style={styles.trialValue}>Free Trial</span>
            </div>
          )}
        </div>
        <button
          style={styles.startButton}
          onClick={() => onStart(selectedMode)}
        >
          Start Interview Simulation
        </button>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  panel: {
    backgroundColor: '#1c1c1e',
    borderRadius: '12px',
    border: '1px solid #2c2c2e',
    padding: '32px',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    color: '#ffffff',
    maxWidth: '800px',
    margin: '0 auto',
  },
  title: {
    fontSize: '22px',
    fontWeight: 600,
    margin: '0 0 8px 0',
    color: '#ffffff',
  },
  subtitle: {
    fontSize: '14px',
    color: '#aeaeb2',
    margin: '0 0 32px 0',
    lineHeight: 1.5,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '16px',
    marginBottom: '32px',
  },
  card: {
    backgroundColor: '#2c2c2e',
    border: '2px solid transparent',
    borderRadius: '8px',
    padding: '20px',
    textAlign: 'left',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    outline: 'none',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    minHeight: '140px',
    position: 'relative',
  },
  selectedCard: {
    backgroundColor: '#1c1c1e',
    borderColor: '#ff3b30',
    boxShadow: '0 4px 20px rgba(255, 59, 48, 0.15)',
  },
  lockedCard: {
    opacity: 0.5,
    cursor: 'pointer',
    backgroundColor: '#1a1a1c',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    width: '100%',
    marginBottom: '12px',
    gap: '8px',
  },
  badgeContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    alignItems: 'flex-end',
  },
  cardTitle: {
    fontSize: '16px',
    fontWeight: 600,
    color: '#ffffff',
  },
  durationBadge: {
    fontSize: '11px',
    fontWeight: 500,
    backgroundColor: '#3a3a3c',
    color: '#aeaeb2',
    padding: '2px 8px',
    borderRadius: '4px',
    whiteSpace: 'nowrap',
  },
  selectedDurationBadge: {
    backgroundColor: 'rgba(255, 59, 48, 0.2)',
    color: '#ff453a',
  },
  lockBadge: {
    fontSize: '9px',
    fontWeight: 700,
    backgroundColor: 'rgba(255, 159, 10, 0.2)',
    color: '#ff9f0a',
    padding: '2px 6px',
    borderRadius: '3px',
    whiteSpace: 'nowrap',
  },
  cardDescription: {
    fontSize: '12px',
    color: '#8e8e93',
    lineHeight: 1.4,
    margin: 0,
  },
  lockedDescription: {
    color: '#636366',
  },
  summaryContainer: {
    borderTop: '1px solid #2c2c2e',
    paddingTop: '24px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '20px',
  },
  summaryDetails: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  summaryRow: {
    display: 'flex',
    gap: '12px',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: '12px',
    color: '#aeaeb2',
  },
  summaryValue: {
    fontSize: '13px',
    fontWeight: 600,
    color: '#ffffff',
  },
  trialValue: {
    fontSize: '13px',
    fontWeight: 600,
    color: '#ff9f0a',
  },
  startButton: {
    backgroundColor: '#ff3b30',
    color: '#ffffff',
    border: 'none',
    borderRadius: '6px',
    padding: '14px 28px',
    fontSize: '14px',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'background-color 0.2s ease',
  },
};
