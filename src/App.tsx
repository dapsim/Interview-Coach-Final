import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { SetupPanel } from './components/SetupPanel';
import { InterviewPanel } from './components/InterviewPanel';
import { AssessmentPanel } from './components/AssessmentPanel';
import { HistoryPanel, HistorySession } from './components/HistoryPanel';
import { AuthPanel } from './components/AuthPanel';
import { PaywallPanel } from './components/PaywallPanel';
import { InterviewMode } from './interview/modes';
import { honeywellProfile } from './interview/honeywell-profile';
import { TranscriptEntry, generateId } from './interview/transcript';
import { AssessmentResult, assessSession } from './services/assessment';
import { AuthUser, signUp, signIn, saveAuthUser, loadAuthUser, clearAuthUser, refreshAccess } from './services/auth';
import { createCheckoutSession, checkUpgradeRedirect, clearUpgradeRedirect } from './services/billing';

type AppState = 'auth' | 'setup' | 'interview' | 'assessment';

// Modes available in free trial
const TRIAL_MODE_IDS = new Set(['behavioral-leadership', 'rapid-fire']);

export const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>('auth');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authError, setAuthError] = useState('');
  const [selectedMode, setSelectedMode] = useState<InterviewMode | null>(null);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [assessment, setAssessment] = useState<AssessmentResult | null>(null);
  const [isAssessing, setIsAssessing] = useState(false);
  const [paywall, setPaywall] = useState<{ featureLabel: string; reason: string } | null>(null);

  // Inject keyframe animation once on mount
  useEffect(() => {
    const styleSheet = document.createElement('style');
    styleSheet.innerText = `
      @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
    `;
    document.head.appendChild(styleSheet);
    return () => { document.head.removeChild(styleSheet); };
  }, []);

  // Check for stored session on mount
  useEffect(() => {
    const stored = loadAuthUser();
    if (stored) {
      setUser(stored);
      setAppState('setup');
    }
  }, []);

  // Check for upgrade redirect on mount
  useEffect(() => {
    const redirect = checkUpgradeRedirect();
    if (redirect === 'success' && user) {
      // Refresh access to pick up new subscription
      refreshAccess(user).then((updated) => {
        setUser(updated);
        saveAuthUser(updated);
        clearUpgradeRedirect();
      });
    } else if (redirect) {
      clearUpgradeRedirect();
    }
  }, [user]);

  const isPaidUser = user?.tier === 'paid';

  const handleAuth = async (credentials: { email: string; password: string; mode: string }) => {
    setAuthError('');
    let authedUser: AuthUser;
    if (credentials.mode === 'signup') {
      authedUser = await signUp(credentials.email, credentials.password);
      // For signup, GoTrue might require email confirmation
      if (!authedUser.token) {
        // Try to auto-login
        try {
          authedUser = await signIn(credentials.email, credentials.password);
        } catch (err: any) {
          setAuthError(err.message);
          return;
        }
      }
    } else {
      authedUser = await signIn(credentials.email, credentials.password);
    }

    setUser(authedUser);
    saveAuthUser(authedUser);
    setAppState('setup');
  };

  const handleSignOut = () => {
    clearAuthUser();
    setUser(null);
    setSelectedMode(null);
    setTranscript([]);
    setAssessment(null);
    setAppState('auth');
  };

  const handleStartInterview = (mode: InterviewMode) => {
    // Check if mode is locked for trial users
    if (!isPaidUser && !TRIAL_MODE_IDS.has(mode.id)) {
      setPaywall({
        featureLabel: 'This Interview Mode',
        reason: 'This mode is available on the Premium plan. Your free trial includes Behavioral Leadership and Rapid Fire.',
      });
      return;
    }

    setSelectedMode(mode);
    setTranscript([]);
    setAssessment(null);
    setAppState('interview');
  };

  const handleEndInterview = async (finalTranscript: TranscriptEntry[]) => {
    setTranscript(finalTranscript);
    setIsAssessing(true);
    setAppState('assessment');

    try {
      const modeId = selectedMode?.id || 'final-interview';
      const result = await assessSession(finalTranscript, modeId);
      setAssessment(result);

      // Save to history — only for paid users
      if (isPaidUser && selectedMode) {
        const historyItem: HistorySession = {
          id: generateId(),
          date: new Date().toISOString(),
          modeLabel: selectedMode.label,
          overallScore: result.overallScore,
        };
        const existing = localStorage.getItem('interview-history');
        const history: HistorySession[] = existing ? JSON.parse(existing) : [];
        const updated = [historyItem, ...history].slice(0, 20);
        localStorage.setItem('interview-history', JSON.stringify(updated));
        window.dispatchEvent(new Event('storage'));
      }
    } catch (err) {
      console.error('Assessment failed:', err);
      setAssessment({
        scores: [
          { dimension: 'Executive Presence', score: 0, weight: 0.20, notes: 'Assessment failed.' },
          { dimension: 'Relevance', score: 0, weight: 0.20, notes: 'Assessment failed.' },
          { dimension: 'Structure', score: 0, weight: 0.15, notes: 'Assessment failed.' },
          { dimension: 'Evidence', score: 0, weight: 0.15, notes: 'Assessment failed.' },
          { dimension: 'SAP/PMO Judgment', score: 0, weight: 0.20, notes: 'Assessment failed.' },
          { dimension: 'Conciseness', score: 0, weight: 0.10, notes: 'Assessment failed.' },
        ],
        strengths: [],
        improvements: ['Assessment service error. Check API key and network.'],
        recommendedDrill: 'Retry after verifying configuration.',
        overallScore: 0,
      });
    } finally {
      setIsAssessing(false);
    }
  };

  const handleCancelInterview = () => {
    setSelectedMode(null);
    setTranscript([]);
    setAppState('setup');
  };

  const handleRestart = () => {
    setSelectedMode(null);
    setTranscript([]);
    setAssessment(null);
    setAppState('setup');
  };

  const handleUpgrade = async () => {
    if (!user) return;
    const url = await createCheckoutSession(user);
    window.location.href = url;
  };

  const handleDownloadRequest = () => {
    if (!isPaidUser) {
      setPaywall({
        featureLabel: 'Transcript Download',
        reason: 'Downloading your interview transcript and assessment report is a Premium feature.',
      });
      return true; // blocked
    }
    return false; // allowed
  };

  // Auth gate
  if (appState === 'auth' || !user) {
    return <AuthPanel onAuthSuccess={handleAuth} authError={authError} />;
  }

  return (
    <div style={styles.appContainer}>
      <Header onSignOut={handleSignOut} userEmail={user.email} isPaid={isPaidUser} />

      <main style={styles.mainContent}>
        {appState === 'setup' && (
          <SetupPanel
            onStart={handleStartInterview}
            isPaidUser={isPaidUser}
            trialModeIds={TRIAL_MODE_IDS}
          />
        )}

        {appState === 'interview' && selectedMode && (
          <InterviewPanel
            mode={selectedMode}
            profile={honeywellProfile}
            onEnd={handleEndInterview}
            onCancel={handleCancelInterview}
          />
        )}

        {appState === 'assessment' && (
          <div style={styles.assessmentWrapper}>
            {isAssessing ? (
              <div style={styles.loadingContainer}>
                <div style={styles.spinner} />
                <h3 style={styles.loadingTitle}>Analyzing Your Session...</h3>
                <p style={styles.loadingSubtitle}>
                  Evaluating executive presence, relevance, structure, evidence, SAP/PMO judgment, and conciseness.
                </p>
              </div>
            ) : (
              assessment && (
                <AssessmentPanel
                  assessment={assessment}
                  transcript={transcript}
                  onRestart={handleRestart}
                  isPaidUser={isPaidUser}
                  onUpgrade={() => setPaywall({
                    featureLabel: 'Full Assessment',
                    reason: 'Upgrade to see all 6 dimensions, detailed strengths, improvements, and your recommended drill.',
                  })}
                  onDownloadRequest={handleDownloadRequest}
                />
              )
            )}
          </div>
        )}

        {/* History only for paid users */}
        {isPaidUser && <HistoryPanel />}
      </main>

      {/* Paywall modal */}
      {paywall && (
        <PaywallPanel
          onUpgrade={handleUpgrade}
          reason={paywall.reason}
          featureLabel={paywall.featureLabel}
        />
      )}
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  appContainer: {
    minHeight: '100vh',
    backgroundColor: '#0d0d0d',
    color: '#ffffff',
    display: 'flex',
    flexDirection: 'column',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  },
  mainContent: {
    flex: 1,
    padding: '40px 24px',
    maxWidth: '1200px',
    width: '100%',
    margin: '0 auto',
    boxSizing: 'border-box',
  },
  assessmentWrapper: {
    minHeight: '400px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
  },
  loadingContainer: {
    textAlign: 'center',
    padding: '64px 32px',
    backgroundColor: '#1c1c1e',
    borderRadius: '12px',
    border: '1px solid #2c2c2e',
    maxWidth: '600px',
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '16px',
  },
  spinner: {
    width: '40px',
    height: '40px',
    border: '3px solid rgba(74, 158, 255, 0.15)',
    borderTop: '3px solid #4a9eff',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
  },
  loadingTitle: {
    fontSize: '18px',
    fontWeight: 600,
    margin: 0,
    color: '#ffffff',
  },
  loadingSubtitle: {
    fontSize: '13px',
    color: '#aeaeb2',
    lineHeight: 1.5,
    margin: 0,
    maxWidth: '400px',
  },
};

export default App;
