import React from 'react';
import { AssessmentResult } from '../services/assessment';
import { TranscriptEntry, formatTranscript } from '../interview/transcript';

interface AssessmentPanelProps {
  assessment: AssessmentResult;
  transcript: TranscriptEntry[];
  onRestart: () => void;
  isPaidUser: boolean;
  onUpgrade: () => void;
  onDownloadRequest: () => boolean;
}

export const AssessmentPanel: React.FC<AssessmentPanelProps> = ({
  assessment,
  transcript,
  onRestart,
  isPaidUser,
  onUpgrade,
  onDownloadRequest,
}) => {

  const handleDownload = () => {
    // Check if download is blocked (trial user)
    if (onDownloadRequest()) return;

    let fileContent = '=========================================\n';
    fileContent += 'EXECUTIVE INTERVIEW ASSESSMENT REPORT\n';
    fileContent += 'Transformation Command Center\n';
    fileContent += `Date: ${new Date().toLocaleDateString()}\n`;
    fileContent += `Overall Evaluation Score: ${assessment.overallScore}/100\n`;
    fileContent += '=========================================\n\n';

    fileContent += '--- SCORING DIMENSIONS ---\n';
    assessment.scores.forEach((s) => {
      fileContent += `${s.dimension}: ${s.score}/100 (Weight: ${s.weight * 100}%)\n`;
      fileContent += `Notes: ${s.notes}\n\n`;
    });

    fileContent += '--- STRENGTHS ---\n';
    assessment.strengths.forEach((s) => { fileContent += `- ${s}\n`; });
    fileContent += '\n';

    fileContent += '--- IMPROVEMENTS ---\n';
    assessment.improvements.forEach((i) => { fileContent += `- ${i}\n`; });
    fileContent += '\n';

    fileContent += `--- RECOMMENDED DRILL ---\n${assessment.recommendedDrill}\n\n`;

    fileContent += '=========================================\n';
    fileContent += 'SESSION TRANSCRIPT\n';
    fileContent += '=========================================\n';
    fileContent += formatTranscript(transcript);

    const blob = new Blob([fileContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `executive_evaluation_${Date.now()}.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return '#30d158';
    if (score >= 80) return '#ffd60a';
    if (score >= 70) return '#ff9f0a';
    return '#ff453a';
  };

  // For trial users: show overall score + first 3 dimensions only
  const visibleScores = isPaidUser
    ? assessment.scores
    : assessment.scores.slice(0, 3);
  const hiddenCount = assessment.scores.length - visibleScores.length;

  const visibleStrengths = isPaidUser
    ? assessment.strengths
    : assessment.strengths.slice(0, 2);

  return (
    <div style={styles.panel}>
      <div style={styles.header}>
        <div>
          <h2 style={styles.title}>Executive Performance Evaluation</h2>
          <p style={styles.subtitle}>
            {isPaidUser
              ? 'AI-generated practice assessment — detailed diagnostic breakdown.'
              : 'AI-generated practice assessment — free trial preview. Upgrade for full breakdown.'}
          </p>
        </div>
        <div style={styles.overallScoreBox}>
          <span style={styles.overallLabel}>Overall Score</span>
          <span style={{ ...styles.overallValue, color: getScoreColor(assessment.overallScore) }}>
            {assessment.overallScore}
          </span>
        </div>
      </div>

      <div style={styles.grid}>
        <div style={styles.leftCol}>
          <h3 style={styles.sectionTitle}>Scored Dimensions</h3>
          <div style={styles.scoresList}>
            {visibleScores.map((s, index) => {
              const color = getScoreColor(s.score);
              return (
                <div key={index} style={styles.scoreRow}>
                  <div style={styles.scoreRowHeader}>
                    <span style={styles.dimensionName}>{s.dimension}</span>
                    <span style={{ ...styles.dimensionScore, color }}>{s.score}/100</span>
                  </div>
                  <div style={styles.progressBarBg}>
                    <div style={{ ...styles.progressBarFill, width: `${s.score}%`, backgroundColor: color }} />
                  </div>
                  <p style={styles.dimensionNotes}>{s.notes}</p>
                </div>
              );
            })}

            {/* Locked dimensions for trial users */}
            {!isPaidUser && hiddenCount > 0 && (
              <div style={styles.lockedSection}>
                <div style={styles.lockedHeader}>
                  <span style={styles.lockIcon}>🔒</span>
                  <span style={styles.lockText}>{hiddenCount} more dimensions locked</span>
                </div>
                <p style={styles.lockedSubtext}>
                  Executive Presence, SAP/PMO Judgment & Conciseness scores available with Premium.
                </p>
                <button style={styles.unlockButton} onClick={onUpgrade}>
                  Unlock All 6 Dimensions
                </button>
              </div>
            )}
          </div>
        </div>

        <div style={styles.rightCol}>
          <div style={styles.card}>
            <h3 style={styles.cardTitle}>Verified Strengths</h3>
            <ul style={styles.list}>
              {visibleStrengths.map((s, index) => (
                <li key={index} style={styles.listItem}>
                  <span style={styles.bulletStrength}>✔</span>
                  <span style={styles.listText}>{s}</span>
                </li>
              ))}
            </ul>
            {!isPaidUser && assessment.strengths.length > 2 && (
              <p style={styles.lockedNote}>
                +{assessment.strengths.length - 2} more with Premium
              </p>
            )}
          </div>

          {isPaidUser ? (
            <>
              <div style={styles.card}>
                <h3 style={styles.cardTitle}>Critical Opportunities</h3>
                <ul style={styles.list}>
                  {assessment.improvements.map((i, index) => (
                    <li key={index} style={styles.listItem}>
                      <span style={styles.bulletImprovement}>⚠</span>
                      <span style={styles.listText}>{i}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div style={styles.drillCard}>
                <h4 style={styles.drillLabel}>Recommended Tactical Drill</h4>
                <p style={styles.drillText}>{assessment.recommendedDrill}</p>
              </div>
            </>
          ) : (
            <div style={styles.upgradeCard}>
              <h3 style={styles.upgradeTitle}>Unlock Full Assessment</h3>
              <ul style={styles.lockedFeatures}>
                <li>3 more scoring dimensions</li>
                <li>Detailed improvement areas</li>
                <li>Recommended practice drill</li>
                <li>Transcript download</li>
                <li>Session history</li>
              </ul>
              <button style={styles.upgradeButton} onClick={onUpgrade}>
                Upgrade — $29/month
              </button>
            </div>
          )}
        </div>
      </div>

      <div style={styles.actionRow}>
        <button style={styles.restartButton} onClick={onRestart}>
          Start New Simulation
        </button>
        {isPaidUser && (
          <button style={styles.downloadButton} onClick={handleDownload}>
            Download Complete Assessment File
          </button>
        )}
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
    maxWidth: '1000px',
    margin: '0 auto',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid #2c2c2e',
    paddingBottom: '24px',
    marginBottom: '32px',
    flexWrap: 'wrap',
    gap: '20px',
  },
  title: { fontSize: '22px', fontWeight: 600, margin: '0 0 6px 0' },
  subtitle: { fontSize: '13px', color: '#aeaeb2', margin: 0 },
  overallScoreBox: {
    backgroundColor: '#0d0d0d',
    border: '1px solid #2d2d30',
    padding: '12px 24px',
    borderRadius: '8px',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: '100px',
  },
  overallLabel: { fontSize: '10px', color: '#8e8e93', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '4px' },
  overallValue: { fontSize: '32px', fontWeight: 800 },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: '32px',
    marginBottom: '40px',
  },
  leftCol: { display: 'flex', flexDirection: 'column', gap: '24px' },
  sectionTitle: { fontSize: '15px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#8e8e93', margin: '0 0 8px 0' },
  scoresList: { display: 'flex', flexDirection: 'column', gap: '24px' },
  scoreRow: { display: 'flex', flexDirection: 'column' },
  scoreRowHeader: { display: 'flex', justifyContent: 'space-between', marginBottom: '6px' },
  dimensionName: { fontSize: '14px', fontWeight: 600, color: '#eaeaea' },
  dimensionScore: { fontSize: '14px', fontWeight: 700 },
  progressBarBg: { height: '6px', backgroundColor: '#2d2d30', borderRadius: '3px', overflow: 'hidden', marginBottom: '8px' },
  progressBarFill: { height: '100%', borderRadius: '3px', transition: 'width 1s ease-out' },
  dimensionNotes: { fontSize: '12px', color: '#aeaeb2', lineHeight: 1.4, margin: 0 },
  lockedSection: {
    backgroundColor: '#0d0d0d',
    borderRadius: '8px',
    padding: '20px',
    border: '1px dashed #3a3a3c',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  lockedHeader: { display: 'flex', alignItems: 'center', gap: '8px' },
  lockIcon: { fontSize: '16px' },
  lockText: { fontSize: '14px', fontWeight: 600, color: '#ff9f0a' },
  lockedSubtext: { fontSize: '12px', color: '#8e8e93', lineHeight: 1.4, margin: 0 },
  unlockButton: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 159, 10, 0.15)',
    color: '#ff9f0a',
    border: '1px solid rgba(255, 159, 10, 0.3)',
    borderRadius: '6px',
    padding: '8px 16px',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  rightCol: { display: 'flex', flexDirection: 'column', gap: '20px' },
  card: { backgroundColor: '#161618', border: '1px solid #2d2d30', borderRadius: '8px', padding: '20px' },
  cardTitle: { fontSize: '14px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#8e8e93', margin: '0 0 16px 0' },
  list: { listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '12px' },
  listItem: { display: 'flex', alignItems: 'flex-start', gap: '12px' },
  bulletStrength: { color: '#30d158', fontSize: '14px', fontWeight: 'bold' },
  bulletImprovement: { color: '#ff9f0a', fontSize: '14px', fontWeight: 'bold' },
  listText: { fontSize: '13px', lineHeight: 1.4, color: '#eaeaea' },
  lockedNote: { fontSize: '12px', color: '#636366', marginTop: '10px' },
  drillCard: { backgroundColor: 'rgba(255, 59, 48, 0.05)', border: '1px solid rgba(255, 59, 48, 0.2)', borderRadius: '8px', padding: '20px' },
  drillLabel: { fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#ff453a', margin: '0 0 6px 0' },
  drillText: { fontSize: '13px', lineHeight: 1.5, color: '#eaeaea', margin: 0 },
  upgradeCard: { backgroundColor: '#161618', border: '1px solid rgba(255, 159, 10, 0.2)', borderRadius: '8px', padding: '24px' },
  upgradeTitle: { fontSize: '16px', fontWeight: 700, color: '#ff9f0a', margin: '0 0 16px 0' },
  lockedFeatures: { listStyle: 'none', padding: 0, margin: '0 0 20px 0', display: 'flex', flexDirection: 'column', gap: '8px' },
  upgradeButton: {
    backgroundColor: '#ff9f0a',
    color: '#000',
    border: 'none',
    borderRadius: '8px',
    padding: '14px 24px',
    fontSize: '14px',
    fontWeight: 700,
    cursor: 'pointer',
    width: '100%',
  },
  actionRow: { borderTop: '1px solid #2c2c2e', paddingTop: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' },
  restartButton: { backgroundColor: 'transparent', color: '#ffffff', border: '1px solid #3a3a3c', borderRadius: '6px', padding: '12px 24px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' },
  downloadButton: { backgroundColor: '#ff3b30', color: '#ffffff', border: 'none', borderRadius: '6px', padding: '12px 24px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' },
};
