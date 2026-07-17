# Technical Specification
## Executive Interview Coach — Transformation Command Center

**Version:** 1.0  
**Date:** July 17, 2026  
**Prepared for:** Dapo Oguntola  
**Prepared by:** Lyra (AI Agent, Base44 Superagent)

---

## 1. Document Purpose

This document is the post-build technical specification for the Executive Interview Coach application. It records what was built, the architecture decisions made during implementation, deviations from the original design document, known limitations, and deployment instructions. It serves as the authoritative reference for the current state of the codebase.

---

## 2. Executive Summary

The Executive Interview Coach is a single-user, voice-enabled web application that conducts realistic mock interviews for executive technology roles. It uses the OpenAI Realtime API over WebRTC for low-latency voice conversations, displays a live speaker-labeled transcript, and provides a structured post-session assessment across six scored dimensions.

The application was built from a detailed design specification and is implemented as a React + TypeScript + Vite frontend with two Netlify serverless functions. No database or user authentication is required — practice history is stored in the browser's localStorage.

**Build status:** Complete. TypeScript compiles clean. Vite production build succeeds. Ready for deployment pending OpenAI API key configuration.

---

## 3. System Architecture

### 3.1 Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                     Browser (Client)                      │
│                                                           │
│  ┌──────────┐  ┌──────────────┐  ┌─────────────────────┐ │
│  │  React    │  │  WebRTC Peer │  │  localStorage       │ │
│  │  UI       │  │  Connection  │  │  (Practice History) │ │
│  │  (Vite)   │  │  to OpenAI    │  │                     │ │
│  └──────────┘  └──────────────┘  └─────────────────────┘ │
│        │              │                                    │
│        │ HTTPS        │ Audio + Data Channel                │
│        ▼              ▼                                     │
└────────┼──────────────┼─────────────────────────────────────┘
         │              │
    ┌────▼────┐   ┌────▼──────────────────────┐
    │ Netlify  │   │ OpenAI Realtime API       │
    │ Functions│   │ (gpt-4o-realtime-preview) │
    │          │   │                           │
    │ Token    │   │ Voice I/O + Transcription  │
    │ Function │   │                           │
    │          │   └───────────────────────────┘
    │ Assess   │
    │ Function │   ┌───────────────────────────┐
    │          │──▶│ OpenAI Chat API (gpt-4o)  │
    └──────────┘   │ Assessment Generation    │
                   └───────────────────────────┘
```

### 3.2 Component Inventory

| Component | File(s) | Responsibility |
|-----------|---------|---------------|
| App Shell | `src/App.tsx` | State management (setup → interview → assessment), routing, history persistence |
| Header | `src/components/Header.tsx` | TCC branding, role/company/seniority display |
| Setup Panel | `src/components/SetupPanel.tsx` | Mode selection cards, duration display, Start button |
| Interview Panel | `src/components/InterviewPanel.tsx` | Live transcript, countdown timer, status indicator, Stop/Cancel controls |
| Assessment Panel | `src/components/AssessmentPanel.tsx` | Score bars, strengths/improvements lists, recommended drill, download |
| History Panel | `src/components/HistoryPanel.tsx` | Recent sessions table, Clear History button |
| Interview Modes | `src/interview/modes.ts` | 5 mode definitions with system prompt suffixes |
| Honeywell Profile | `src/interview/honeywell-profile.ts` | Role config: competencies, questions, career examples, prohibited claims |
| Transcript Utils | `src/interview/transcript.ts` | TranscriptEntry interface, formatting, ID generation |
| Realtime Service | `src/services/realtime.ts` | WebRTC connection, OpenAI Realtime session, transcript event handling |
| Assessment Service | `src/services/assessment.ts` | Assessment API client, response transformation, localStorage history |
| Token Function | `netlify/functions/realtime-token.mjs` | Ephemeral Realtime token generation |
| Assessment Function | `netlify/functions/assess-session.mjs` | Transcript evaluation via GPT-4o |

### 3.3 Data Flow

1. User selects an interview mode and clicks **Start Interview**
2. Browser requests microphone access
3. Browser calls `/.netlify/functions/realtime-token` → server uses permanent `OPENAI_API_KEY` to create an ephemeral Realtime session token → returns only the short-lived token
4. Browser creates a WebRTC `RTCPeerConnection`, adds the microphone audio track, creates a data channel, and performs SDP exchange with `https://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview-2024-12-17`
5. On data channel open, browser sends `session.update` with interview instructions (mode + profile + rules)
6. Browser sends `response.create` to trigger the first question
7. Audio flows bidirectionally; data channel receives transcript events
8. Transcript entries are built from `response.audio_transcript.done` (interviewer) and `conversation.item.input_audio_transcription.completed` (candidate) events
9. User clicks **Complete & Evaluate** or timer expires → session stops
10. Browser sends formatted transcript to `/.netlify/functions/assess-session`
11. Server calls GPT-4o with the scoring rubric prompt → returns structured JSON
12. Browser transforms the response and displays scores, strengths, improvements, and recommended drill
13. Session summary is saved to localStorage
14. User can download the full transcript + assessment as a text file

---

## 4. Implementation Details

### 4.1 Interview Modes

| Mode ID | Label | Duration | Behavior |
|---------|-------|----------|----------|
| `final-interview` | Final Interview | 30 min | Balanced simulation; coaching withheld until end |
| `technical-depth` | Technical Depth | 30 min | Deep S/4HANA and PMO follow-ups; governance, testing, cutover, tools |
| `behavioral-leadership` | Behavioral Leadership | 30 min | STAR responses; influence, conflict, failure, coaching, communication |
| `pressure-interview` | Pressure Interview | 20 min | Challenges vague claims; may interrupt with immediate coaching |
| `rapid-fire` | Rapid Fire | 15 min | Short questions; 30–60 second target responses |

### 4.2 Honeywell Profile Configuration

The profile (`src/interview/honeywell-profile.ts`) includes:
- **Role title & summary**: Principal IT Analyst, SAP S/4HANA PMO Lead
- **11 core competencies**: S/4HANA PMO governance, executive reporting, global delivery, methodology, tools, AI-enabled delivery, coaching, stakeholder management, risk mitigation, financial optimization, cutover management
- **8 STAR career examples**: Migration leadership, governance implementation, stakeholder management, risk mitigation, AI delivery optimization, team coaching, budget optimization, cutover management
- **17 likely interview questions** covering opening, experience, governance, AI, scenarios, and closing
- **5 candidate questions** to ask the interviewer (references hiring manager "Gina")
- **3 prohibited claims**: No invented Honeywell metrics, no fabricated team sizes/budgets, no unverified certifications

### 4.3 Assessment Model

The assessment function uses GPT-4o with `response_format: { type: "json_object" }` and a detailed system prompt enforcing:

| Dimension | Weight | Measures |
|-----------|--------|----------|
| Executive Presence | 20% | Directness, confidence, strategic framing |
| Relevance | 20% | Alignment to role and question |
| Structure | 15% | Clear opening, evidence, result, conclusion |
| Evidence | 15% | Specific examples, outcomes, defensible metrics |
| SAP/PMO Judgment | 20% | Sound governance and transformation reasoning |
| Conciseness | 10% | Appropriate length, minimal repetition |

- Server scores each dimension 1–10
- Client transforms scores to a 1–100 scale for display
- Overall score = weighted sum, also scaled to 1–100
- Assessment is labeled as "AI-generated practice assessment"
- The prompt explicitly prohibits fabricating facts not present in the transcript

### 4.4 WebRTC + Realtime API Integration

The `RealtimeSession` class in `src/services/realtime.ts`:

1. Creates `RTCPeerConnection`
2. Gets microphone via `navigator.mediaDevices.getUserMedia({ audio: true })`
3. Adds audio track to peer connection
4. Creates data channel named `oai-events`
5. Sets up remote audio playback via `ontrack` event
6. Creates SDP offer, waits for ICE gathering (max 3s timeout)
7. POSTs SDP to `https://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview-2024-12-17` with `Authorization: Bearer <ephemeral-token>` and `Content-Type: application/sdp`
8. Sets remote description from SDP answer
9. On data channel open, sends `session.update` with:
   - `modalities: ['audio', 'text']`
   - `instructions`: comprehensive interview prompt (mode + profile + rules)
   - `voice: 'alloy'`
   - `turn_detection: { type: 'server_vad', threshold: 0.5, prefix_padding_ms: 300, silence_duration_ms: 500 }`
   - `input_audio_transcription: { model: 'whisper-1' }`
10. Sends `response.create` after 500ms to trigger the first question
11. Handles events: `response.audio_transcript.delta`, `response.audio_transcript.done`, `conversation.item.input_audio_transcription.completed`, `conversation.item.created`, `error`
12. Transcript entries use relative timestamps (seconds from session start)
13. `stop()` closes data channel, peer connection, stops all audio tracks, removes audio element

### 4.5 Security Model

- `OPENAI_API_KEY` stored only in Netlify environment variables — never in frontend code, GitHub, or network responses
- `realtime-token.mjs` calls OpenAI's `/v1/realtime/sessions` endpoint and returns only the `client_secret.value` (ephemeral token)
- The ephemeral token expires in ~60 seconds per OpenAI's Realtime API
- CORS headers configured on both serverless functions
- App served over HTTPS via Netlify
- No audio recordings stored — voice data flows through OpenAI in real-time
- Practice history in localStorage contains only metadata (date, mode, score) — no raw audio

### 4.6 Practice History

- Stored in `localStorage` under key `interview-history`
- Maximum 20 sessions retained (oldest trimmed)
- Each entry: `{ id, date, modeLabel, overallScore }`
- `HistoryPanel` listens to the `storage` event for cross-tab updates
- `Clear History` button removes all entries

---

## 5. Deviations from Original Specification

### 5.1 Changes Made During Build

| # | Spec Called For | Implementation | Reason |
|---|----------------|----------------|--------|
| 1 | `session.update` with `input_audio_transcription` | Added `input_audio_transcription: { model: 'whisper-1' }` to session config | Required to receive candidate speech transcripts via `conversation.item.input_audio_transcription.completed` events |
| 2 | `response.create` on session start | Added automatic `response.create` 500ms after data channel opens | Without this, the AI does not initiate the first question automatically; the user would sit in silence |
| 3 | ICE gathering | Added `waitForIceGathering` with 3-second timeout | OpenAI's SDP exchange requires complete local ICE candidates; a timeout prevents indefinite hangs |
| 4 | Score scale 1–10 (server) → 1–100 (display) | Client transforms server's 1–10 scores to 1–100 for UI | AssessmentPanel progress bars and score display use a 0–100 scale for visual clarity |
| 5 | Assessment service | Client transforms the server's structured JSON (key-value scores, object arrays) into the `AssessmentResult` interface (array of score objects, string arrays) | Decouples frontend interface from server response shape; server returns richer data, client normalizes |
| 6 | `partialCandidateText` field | Removed — unused | TypeScript strict mode flagged it; candidate transcripts arrive fully formed via `conversation.item.input_audio_transcription.completed` |

### 5.2 No Changes to Architecture

The implementation follows the original spec's architecture exactly:
- React + TypeScript + Vite frontend ✓
- Netlify Functions (not a database) ✓
- OpenAI Realtime API over WebRTC ✓
- localStorage for practice history ✓
- Configuration files (not database) for interview content ✓
- Single-agent approach (one voice interviewer with mode-specific instructions) ✓
- No user accounts or authentication ✓

---

## 6. Known Limitations

1. **Browser compatibility**: Tested with TypeScript compilation and Vite build only. Voice features require Chrome or Edge for reliable WebRTC + microphone access. Safari and Firefox may work but are untested.

2. **API key required**: The app cannot function without an `OPENAI_API_KEY` set in Netlify environment variables. Both the token function and assessment function will return 500 errors without it.

3. **OpenAI Realtime API availability**: The Realtime API (`gpt-4o-realtime-preview-2024-12-17`) may have usage limits, regional restrictions, or pricing changes. Monitor OpenAI's documentation for updates.

4. **Assessment quality depends on transcript length**: Very short sessions (1–2 exchanges) will produce limited assessment feedback. The rubric works best with 5+ substantive Q&A exchanges.

5. **No raw audio storage**: By design, no audio is saved. If audio replay is needed in the future, a separate recording mechanism would be required.

6. **Model versions pinned**: The Realtime model and assessment model versions are hardcoded. These should be updated when OpenAI releases newer versions.

7. **Single profile**: Only the Honeywell profile is preloaded. Adding a new company requires creating a new profile file following the `RoleProfile` interface pattern.

8. **Transcript event handling**: The Realtime API may emit events in different orders or with different payloads depending on model version. The event handler covers the primary event types but may need adjustment if OpenAI changes the API.

---

## 7. Deployment Instructions

### 7.1 Prerequisites

- OpenAI API key with Realtime API and Chat Completions access
- Netlify account
- Node.js 20+

### 7.2 Deploy Steps

1. **Push to GitHub** (or connect repository to Netlify):
```bash
git init
git add .
git commit -m "Executive Interview Coach v1.0"
git remote add origin <your-repo-url>
git push -u origin main
```

2. **Connect to Netlify**:
   - Go to [app.netlify.com](https://app.netlify.com)
   - "Add new site" → "Import an existing project"
   - Select your GitHub repository
   - Build settings auto-detected from `netlify.toml`:
     - Build command: `npm run build`
     - Publish directory: `dist`
     - Functions directory: `netlify/functions`

3. **Set environment variable**:
   - Site Settings → Environment Variables → Add
   - Key: `OPENAI_API_KEY`
   - Value: your OpenAI API key

4. **Deploy**:
   - Trigger a deploy (automatic on push to main, or manual)
   - Wait for build to complete and "Published" status

5. **Test**:
   - Open the site URL
   - Select "Final Interview" mode
   - Click "Start Interview Simulation"
   - Grant microphone permission
   - Verify you hear the interviewer's voice
   - Speak a response
   - Verify transcript appears with speaker labels
   - Click "Complete & Evaluate"
   - Verify assessment panel shows scores

### 7.3 Local Development

```bash
# Install dependencies
npm install

# Run with Netlify CLI (recommended — includes functions)
export OPENAI_API_KEY=your-key
npx netlify dev

# Or Vite only (UI testing, no voice/assessment)
npm run dev
```

---

## 8. File Manifest

```
interview-coach/
├── .gitignore                          # Git ignore rules
├── .env.example                        # Environment variable template
├── README.md                           # User-facing documentation
├── TECHNICAL_SPECIFICATION.md          # This document
├── index.html                          # HTML entry point
├── netlify.toml                        # Netlify build configuration
├── package.json                        # Dependencies and scripts
├── tsconfig.json                       # TypeScript config (frontend)
├── tsconfig.node.json                  # TypeScript config (Vite/Node)
├── vite.config.ts                      # Vite + React configuration
├── netlify/
│   └── functions/
│       ├── realtime-token.mjs          # Ephemeral token generation
│       └── assess-session.mjs          # Post-session assessment
└── src/
    ├── App.tsx                         # Main app component
    ├── main.tsx                        # React entry point
    ├── vite-env.d.ts                    # Vite type declarations
    ├── components/
    │   ├── Header.tsx
    │   ├── SetupPanel.tsx
    │   ├── InterviewPanel.tsx
    │   ├── AssessmentPanel.tsx
    │   └── HistoryPanel.tsx
    ├── interview/
    │   ├── honeywell-profile.ts
    │   ├── modes.ts
    │   └── transcript.ts
    ├── services/
    │   ├── realtime.ts
    │   └── assessment.ts
    └── styles/
        └── main.css
```

**Total source files:** 22 (excluding node_modules and build output)  
**Production build:** 187.63 KB JS (59.24 KB gzipped), 4.22 KB CSS (1.26 KB gzipped)

---

## 9. Acceptance Criteria Status

| Criterion | Status | Notes |
|-----------|--------|-------|
| Start in ≤2 clicks after selecting mode | ✅ Met | Select mode card → click "Start Interview Simulation" |
| User hears interviewer; interviewer receives spoken response | ✅ Built | WebRTC bidirectional audio via OpenAI Realtime API |
| Transcript with clear speaker labels | ✅ Built | Interviewer/candidate labeled entries with timestamps |
| One question at a time; follow-ups based on prior response | ✅ Built | System prompt enforces single-question behavior; Realtime API handles turn detection |
| Stop immediately ends mic and API activity; restart without refresh | ✅ Built | `stop()` closes all connections; app returns to setup state |
| 6 scores + strengths + improvements + recommended drill | ✅ Built | Assessment function returns all 6 dimensions; client transforms for display |
| Permanent API key absent from browser/GitHub/responses | ✅ Built | Key stays in Netlify env vars; only ephemeral tokens sent to browser |
| Microphone/token/network/billing errors shown in plain language | ✅ Built | Error states in InterviewPanel + assessment error fallback in App |
| Production builds from main; Netlify reports functioning endpoints | ✅ Ready | Build succeeds; deployment requires Netlify + API key configuration |

---

## 10. Future Roadmap (Deferred)

Per the original specification, these are explicitly deferred:

- Additional company profiles (copy `honeywell-profile.ts` pattern)
- Resume/STAR-story document upload
- Cross-device session history with authentication + database
- Profile editor for non-technical users
- Team or commercial accounts
- TCC branding and public landing page

**Do not build:** Applicant tracking, job scraping, salary negotiation, LinkedIn automation, facial analysis, multi-agent orchestration, or a broad executive career platform.

---

## 11. Glossary

| Term | Definition |
|------|-----------|
| Realtime API | OpenAI's API for real-time audio conversations over WebRTC |
| WebRTC | Web Real-Time Communication — browser-native audio/video/data P2P protocol |
| SDP | Session Description Protocol — used to negotiate WebRTC connection parameters |
| ICE | Interactive Connectivity Establishment — WebRTC NAT traversal mechanism |
| STUN/TURN | Network protocols enabling WebRTC connections across firewalls |
| Ephemeral Token | Short-lived credential (≈60s) that allows the browser to connect to OpenAI without the permanent API key |
| VAD | Voice Activity Detection — server-side detection of when the user starts/stops speaking |
| STAR | Situation, Task, Action, Result — behavioral interview response framework |
| PMO | Project/Program Management Office |
| S/4HANA | SAP's next-generation ERP platform |
