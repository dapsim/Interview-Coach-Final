import React, { useEffect, useState, useRef } from 'react';
import { InterviewMode } from '../interview/modes';
import { RoleProfile } from '../interview/honeywell-profile';
import { TranscriptEntry } from '../interview/transcript';
import { RealtimeSession, fetchRealtimeToken } from '../services/realtime';

interface InterviewPanelProps {
  mode: InterviewMode;
  profile: RoleProfile;
  onEnd: (transcript: TranscriptEntry[]) => void;
  onCancel: () => void;
}

export const InterviewPanel: React.FC<InterviewPanelProps> = ({
  mode,
  profile,
  onEnd,
  onCancel,
}) => {
  const [session, setSession] = useState<RealtimeSession | null>(null);
  const [status, setStatus] = useState<'connecting' | 'active' | 'ended' | 'error'>('connecting');
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [timeLeft, setTimeLeft] = useState<number>(mode.duration);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const timerRef = useRef<any>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  // Initialize and start OpenAI Realtime Session
  useEffect(() => {
    let activeSession: RealtimeSession | null = null;

    async function initSession() {
      try {
        setStatus('connecting');
        const token = await fetchRealtimeToken();
        activeSession = new RealtimeSession(token, mode, profile);

        activeSession.onStateChange((state) => {
          setStatus(state);
          if (state === 'ended') {
            // End state handled in UI
          } else if (state === 'error') {
            setErrorMsg('Realtime communication error. Please check audio permissions or API configurations.');
          }
        });

        activeSession.onTranscriptUpdate((entries) => {
          setTranscript(entries);
        });

        await activeSession.start();
        setSession(activeSession);
      } catch (err: any) {
        console.error(err);
        setStatus('error');
        setErrorMsg(err.message || 'Failed to establish executive voice connection.');
      }
    }

    initSession();

    return () => {
      if (activeSession) {
        activeSession.stop().catch(console.error);
      }
    };
  }, [mode, profile]);

  // Countdown timer when session is active
  useEffect(() => {
    if (status === 'active') {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            handleComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [status]);

  // Auto-scroll transcript container
  useEffect(() => {
    if (transcriptEndRef.current) {
      transcriptEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [transcript]);

  const handleStop = async () => {
    if (session) {
      await session.stop();
    }
    onEnd(transcript);
  };

  const handleComplete = async () => {
    if (session) {
      await session.stop();
    }
    onEnd(transcript);
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const getStatusBadgeStyle = () => {
    switch (status) {
      case 'active':
        return styles.badgeActive;
      case 'connecting':
        return styles.badgeConnecting;
      case 'error':
        return styles.badgeError;
      default:
        return styles.badgeEnded;
    }
  };

  return (
    <div style={styles.panel}>
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <div style={{ ...styles.statusBadge, ...getStatusBadgeStyle() }}>
            {status.toUpperCase()}
          </div>
          <span style={styles.modeLabel}>{mode.label}</span>
        </div>
        <div style={styles.timerContainer}>
          <span style={styles.timerLabel}>Time Remaining</span>
          <span style={styles.timerValue}>{formatTime(timeLeft)}</span>
        </div>
      </div>

      {status === 'error' && (
        <div style={styles.errorBox}>
          <span style={styles.errorText}>{errorMsg || 'An unexpected connection error occurred.'}</span>
          <button style={styles.cancelButton} onClick={onCancel}>
            Return to Setup
          </button>
        </div>
      )}

      {status !== 'error' && (
        <div style={styles.mainContent}>
          <div style={styles.transcriptContainer}>
            <div style={styles.transcriptHeader}>
              <span style={styles.transcriptTitle}>Live Session Transcript</span>
              <span style={styles.transcriptIndicator}>Audio Streaming Active</span>
            </div>
            
            <div style={styles.transcriptScrollArea}>
              {transcript.length === 0 ? (
                <div style={styles.emptyState}>
                  <p style={styles.emptyText}>
                    {status === 'connecting'
                      ? 'Establishing secure WebRTC channel with executive AI...'
                      : 'Connection established. Start speaking to begin your interview.'}
                  </p>
                </div>
              ) : (
                transcript.map((entry) => {
                  const isInterviewer = entry.speaker === 'interviewer';
                  return (
                    <div
                      key={entry.id}
                      style={{
                        ...styles.speechBubbleContainer,
                        justifyContent: isInterviewer ? 'flex-start' : 'flex-end',
                      }}
                    >
                      <div
                        style={{
                          ...styles.speechBubble,
                          ...(isInterviewer ? styles.interviewerBubble : styles.candidateBubble),
                        }}
                      >
                        <span style={styles.speakerLabel}>
                          {isInterviewer ? 'Executive Interviewer' : 'Candidate (You)'}
                        </span>
                        <p style={styles.speechText}>{entry.text}</p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={transcriptEndRef} />
            </div>
          </div>

          <div style={styles.controlBar}>
            <button style={styles.cancelButton} onClick={onCancel}>
              Cancel Session
            </button>
            <button
              style={styles.stopButton}
              onClick={handleStop}
              disabled={status === 'connecting'}
            >
              Complete & Evaluate
            </button>
          </div>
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
    maxWidth: '900px',
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
    height: '600px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid #2c2c2e',
    paddingBottom: '16px',
    marginBottom: '20px',
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  statusBadge: {
    fontSize: '11px',
    fontWeight: 700,
    padding: '4px 10px',
    borderRadius: '4px',
    letterSpacing: '0.5px',
  },
  badgeConnecting: {
    backgroundColor: 'rgba(255, 159, 10, 0.2)',
    color: '#ff9f0a',
  },
  badgeActive: {
    backgroundColor: 'rgba(48, 209, 88, 0.2)',
    color: '#30d158',
  },
  badgeEnded: {
    backgroundColor: 'rgba(142, 142, 147, 0.2)',
    color: '#8e8e93',
  },
  badgeError: {
    backgroundColor: 'rgba(255, 69, 58, 0.2)',
    color: '#ff453a',
  },
  modeLabel: {
    fontSize: '15px',
    fontWeight: 600,
    color: '#eaeaea',
  },
  timerContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
  },
  timerLabel: {
    fontSize: '9px',
    color: '#8e8e93',
    textTransform: 'uppercase',
    letterSpacing: '1px',
    marginBottom: '2px',
  },
  timerValue: {
    fontSize: '18px',
    fontWeight: 700,
    color: '#ff3b30',
    fontFamily: 'monospace',
  },
  errorBox: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '16px',
    backgroundColor: 'rgba(255, 69, 58, 0.05)',
    border: '1px dashed #ff453a',
    borderRadius: '8px',
    padding: '32px',
  },
  errorText: {
    color: '#ff453a',
    fontSize: '14px',
    textAlign: 'center',
    maxWidth: '450px',
  },
  mainContent: {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    minHeight: 0,
  },
  transcriptContainer: {
    flex: 1,
    backgroundColor: '#0d0d0d',
    borderRadius: '8px',
    border: '1px solid #2d2d30',
    display: 'flex',
    flexDirection: 'column',
    minHeight: 0,
    marginBottom: '20px',
  },
  transcriptHeader: {
    padding: '12px 16px',
    borderBottom: '1px solid #2d2d30',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  transcriptTitle: {
    fontSize: '13px',
    fontWeight: 600,
    color: '#8e8e93',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  transcriptIndicator: {
    fontSize: '11px',
    color: '#30d158',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  transcriptScrollArea: {
    flex: 1,
    overflowY: 'auto',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  emptyState: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  emptyText: {
    color: '#8e8e93',
    fontSize: '13px',
    textAlign: 'center',
  },
  speechBubbleContainer: {
    display: 'flex',
    width: '100%',
  },
  speechBubble: {
    maxWidth: '75%',
    borderRadius: '8px',
    padding: '12px 16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  interviewerBubble: {
    backgroundColor: '#1c1c1e',
    color: '#eaeaea',
    border: '1px solid #2d2d30',
  },
  candidateBubble: {
    backgroundColor: 'rgba(255, 59, 48, 0.1)',
    color: '#ffffff',
    border: '1px solid rgba(255, 59, 48, 0.3)',
  },
  speakerLabel: {
    fontSize: '10px',
    fontWeight: 700,
    color: '#8e8e93',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  speechText: {
    fontSize: '14px',
    lineHeight: '1.5',
    margin: 0,
  },
  controlBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: 'transparent',
    color: '#8e8e93',
    border: '1px solid #3a3a3c',
    borderRadius: '6px',
    padding: '10px 20px',
    fontSize: '13px',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  stopButton: {
    backgroundColor: '#ff3b30',
    color: '#ffffff',
    border: 'none',
    borderRadius: '6px',
    padding: '12px 24px',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'background-color 0.2s ease',
  },
};
