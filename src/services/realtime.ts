import { InterviewMode } from '../interview/modes';
import { RoleProfile } from '../interview/honeywell-profile';
import { TranscriptEntry, generateId } from '../interview/transcript';

export type SessionState = 'connecting' | 'active' | 'ended' | 'error';

export class RealtimeSession {
  private token: string;
  private mode: InterviewMode;
  private profile: RoleProfile;
  private onTranscriptUpdateCallback?: (entries: TranscriptEntry[]) => void;
  private onStateChangeCallback?: (state: SessionState) => void;
  private peerConnection: RTCPeerConnection | null = null;
  private dataChannel: RTCDataChannel | null = null;
  private audioStream: MediaStream | null = null;
  private transcript: TranscriptEntry[] = [];
  private state: SessionState = 'connecting';
  private remoteAudioElement: HTMLAudioElement | null = null;
  private startTime: number = 0;
  private partialInterviewerText: string = '';
  private currentResponseId: string | null = null;

  constructor(token: string, mode: InterviewMode, profile: RoleProfile) {
    this.token = token;
    this.mode = mode;
    this.profile = profile;
  }

  onTranscriptUpdate(cb: (entries: TranscriptEntry[]) => void): void {
    this.onTranscriptUpdateCallback = cb;
  }

  onStateChange(cb: (state: SessionState) => void): void {
    this.onStateChangeCallback = cb;
  }

  getState(): SessionState {
    return this.state;
  }

  private updateState(newState: SessionState) {
    this.state = newState;
    if (this.onStateChangeCallback) {
      this.onStateChangeCallback(newState);
    }
  }

  private getRelativeTimestamp(): number {
    if (!this.startTime) return 0;
    return Math.floor((Date.now() - this.startTime) / 1000);
  }

  private notifyTranscriptUpdate() {
    if (this.onTranscriptUpdateCallback) {
      this.onTranscriptUpdateCallback([...this.transcript]);
    }
  }

  async start(): Promise<void> {
    try {
      this.updateState('connecting');
      this.startTime = Date.now();

      // Create peer connection
      this.peerConnection = new RTCPeerConnection();

      // Set up remote audio rendering
      this.remoteAudioElement = document.createElement('audio');
      this.remoteAudioElement.autoplay = true;

      this.peerConnection.ontrack = (event) => {
        if (this.remoteAudioElement) {
          this.remoteAudioElement.srcObject = event.streams[0];
        }
      };

      // Get user audio permissions
      this.audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.audioStream.getTracks().forEach((track) => {
        if (this.peerConnection && this.audioStream) {
          this.peerConnection.addTrack(track, this.audioStream);
        }
      });

      // Setup WebRTC Data Channel for text transcript events
      this.dataChannel = this.peerConnection.createDataChannel('oai-events');

      this.dataChannel.addEventListener('open', () => {
        this.updateState('active');
        this.sendSessionUpdate();
      });

      this.dataChannel.addEventListener('message', (event) => {
        try {
          const realTimeEvent = JSON.parse(event.data);
          this.handleRealtimeEvent(realTimeEvent);
        } catch (err) {
          console.error('Error parsing RTC event:', err);
        }
      });

      this.dataChannel.addEventListener('error', (event) => {
        console.error('Data channel error:', event);
        this.updateState('error');
      });

      // Create WebRTC SDP offer
      const offer = await this.peerConnection.createOffer();
      await this.peerConnection.setLocalDescription(offer);

      // Wait for ICE gathering to complete
      await this.waitForIceGathering(this.peerConnection);

      // Connect to OpenAI WebRTC API endpoint
      const baseUrl = 'https://api.openai.com/v1/realtime';
      const model = 'gpt-4o-realtime-preview-2024-12-17';
      const sdpResponse = await fetch(`${baseUrl}?model=${model}`, {
        method: 'POST',
        body: this.peerConnection.localDescription!.sdp,
        headers: {
          Authorization: `Bearer ${this.token}`,
          'Content-Type': 'application/sdp',
        },
      });

      if (!sdpResponse.ok) {
        const errorText = await sdpResponse.text();
        throw new Error(`OpenAI SDP handshake failed (${sdpResponse.status}): ${errorText}`);
      }

      const answerSdp = await sdpResponse.text();
      await this.peerConnection.setRemoteDescription({
        type: 'answer',
        sdp: answerSdp,
      });
    } catch (err) {
      console.error('Realtime session error:', err);
      this.updateState('error');
      throw err;
    }
  }

  private waitForIceGathering(pc: RTCPeerConnection): Promise<void> {
    return new Promise((resolve) => {
      if (pc.iceGatheringState === 'complete') {
        resolve();
        return;
      }
      const checkState = () => {
        if (pc.iceGatheringState === 'complete') {
          pc.removeEventListener('icegatheringstatechange', checkState);
          resolve();
        }
      };
      pc.addEventListener('icegatheringstatechange', checkState);
      // Safety timeout - don't wait more than 3 seconds
      setTimeout(() => {
        pc.removeEventListener('icegatheringstatechange', checkState);
        resolve();
      }, 3000);
    });
  }

  async stop(): Promise<void> {
    this.cleanup();
    this.updateState('ended');
  }

  private cleanup() {
    if (this.audioStream) {
      this.audioStream.getTracks().forEach((track) => track.stop());
      this.audioStream = null;
    }
    if (this.dataChannel) {
      try { this.dataChannel.close(); } catch {}
      this.dataChannel = null;
    }
    if (this.peerConnection) {
      try { this.peerConnection.close(); } catch {}
      this.peerConnection = null;
    }
    if (this.remoteAudioElement) {
      this.remoteAudioElement.srcObject = null;
      this.remoteAudioElement.remove();
      this.remoteAudioElement = null;
    }
  }

  private sendSessionUpdate() {
    if (!this.dataChannel || this.dataChannel.readyState !== 'open') return;

    const instructions = `You are an executive interviewer conducting a mock interview for ${this.profile.company}.
You are interviewing a candidate for the role: "${this.profile.roleTitle}" (${this.profile.seniority}).

Role Details: ${this.profile.roleSummary}

Candidate positioning: ${this.profile.candidatePositioning}

Core competencies to assess: ${this.profile.competencies.join(', ')}

Career examples the candidate may reference: ${this.profile.careerExamples.join(' | ')}

Interview Mode: ${this.mode.label}
Mode Instructions: ${this.mode.systemPromptSuffix}

Key Rules:
- Ask one question at a time and wait for the candidate to respond.
- Base follow-up questions on the candidate's actual response.
- Sound like a senior IT leader, not a trivia examiner.
- Prefer business impact and governance judgment over obscure SAP configuration details.
- Do not fabricate facts about ${this.profile.company}, the interviewer, or the candidate.
- Challenge unsupported claims politely.
- Keep questions concise.
- Do not imitate any real person's voice or mannerisms.
- ${this.mode.id === 'final-interview' ? 'Withhold detailed coaching until the end of the session.' : 'In practice modes, you may provide one short improvement point before the next question.'}
- End the interview by asking if the candidate has any questions, then provide a closing statement.

Prohibited: ${this.profile.prohibitedClaims.join(' | ')}`;

    const event = {
      type: 'session.update',
      session: {
        modalities: ['audio', 'text'],
        instructions: instructions,
        voice: 'alloy',
        input_audio_format: 'pcm16',
        output_audio_format: 'pcm16',
        turn_detection: {
          type: 'server_vad',
          threshold: 0.5,
          prefix_padding_ms: 300,
          silence_duration_ms: 500,
        },
        input_audio_transcription: {
          model: 'whisper-1',
        },
      },
    };

    this.dataChannel.send(JSON.stringify(event));

    // Trigger the first question by sending a response.create after a brief delay
    setTimeout(() => {
      if (this.dataChannel && this.dataChannel.readyState === 'open') {
        this.dataChannel.send(JSON.stringify({ type: 'response.create' }));
      }
    }, 500);
  }

  private handleRealtimeEvent(event: any) {
    switch (event.type) {
      // Partial transcript of the AI's spoken response
      case 'response.audio_transcript.delta': {
        this.partialInterviewerText += event.delta || '';
        this.currentResponseId = event.response_id || this.currentResponseId;
        break;
      }

      // AI's full response transcript is complete
      case 'response.audio_transcript.done': {
        const text = event.transcript || this.partialInterviewerText;
        if (text && text.trim()) {
          const id = event.response_id || `int-${Date.now()}`;
          const existingIndex = this.transcript.findIndex((e) => e.id === id);
          const entry: TranscriptEntry = {
            id,
            speaker: 'interviewer',
            text: text.trim(),
            timestamp: this.getRelativeTimestamp(),
          };
          if (existingIndex > -1) {
            this.transcript[existingIndex] = entry;
          } else {
            this.transcript.push(entry);
          }
          this.notifyTranscriptUpdate();
        }
        this.partialInterviewerText = '';
        break;
      }

      // User's speech has been transcribed
      case 'conversation.item.input_audio_transcription.completed': {
        const text = event.transcript;
        if (text && text.trim()) {
          const id = event.item_id || `cand-${Date.now()}`;
          const existingIndex = this.transcript.findIndex((e) => e.id === id);
          const entry: TranscriptEntry = {
            id,
            speaker: 'candidate',
            text: text.trim(),
            timestamp: this.getRelativeTimestamp(),
          };
          if (existingIndex > -1) {
            this.transcript[existingIndex] = entry;
          } else {
            this.transcript.push(entry);
          }
          this.notifyTranscriptUpdate();
        }
        break;
      }

      // Conversation item created (covers both user and assistant items)
      case 'conversation.item.created': {
        const item = event.item;
        if (!item) break;

        // Only process content items that have text or audio transcript
        if (item.type === 'message' && (item.role === 'user' || item.role === 'assistant')) {
          let text = '';
          if (item.content) {
            for (const content of item.content) {
              if (content.type === 'text' && content.text) {
                text += content.text;
              } else if (content.type === 'audio' && content.transcript) {
                text += content.transcript;
              } else if (content.type === 'input_text' && content.text) {
                text += content.text;
              }
            }
          }

          if (text && text.trim()) {
            const speaker = item.role === 'user' ? 'candidate' : 'interviewer';
            const id = item.id || generateId();
            const existingIndex = this.transcript.findIndex((e) => e.id === id);
            const entry: TranscriptEntry = {
              id,
              speaker: speaker as 'candidate' | 'interviewer',
              text: text.trim(),
              timestamp: this.getRelativeTimestamp(),
            };
            if (existingIndex > -1) {
              this.transcript[existingIndex] = entry;
            } else {
              this.transcript.push(entry);
            }
            this.notifyTranscriptUpdate();
          }
        }
        break;
      }

      // Error events
      case 'error': {
        console.error('Realtime API error:', event.error);
        break;
      }

      default:
        // Other events (speech started/stopped, etc.) - no transcript action needed
        break;
    }
  }
}

export async function fetchRealtimeToken(): Promise<string> {
  const response = await fetch('/.netlify/functions/realtime-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });

  if (!response.ok) {
    let errorDetail = 'Failed to fetch realtime token.';
    try {
      const errData = await response.json();
      errorDetail = errData.error || errData.details || errorDetail;
    } catch {}
    throw new Error(errorDetail);
  }

  const data = await response.json();
  return data.token;
}
