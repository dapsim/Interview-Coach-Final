export interface InterviewMode {
  id: string;
  label: string;
  description: string;
  duration: number; // in seconds
  systemPromptSuffix: string;
}

export const MODES: InterviewMode[] = [
  {
    id: "final-interview",
    label: "Final Interview",
    description: "Simulate the actual 30-minute Honeywell interview. Balanced opening, experience, governance, AI, scenario, and closing questions. Coaching is withheld until the end.",
    duration: 1800,
    systemPromptSuffix: "You are conducting a formal 30-minute Final Interview for the Principal IT Analyst, SAP S/4HANA PMO Lead role at Honeywell. Adopt a professional, structured, and collaborative executive tone. Progressively cover opening, experience deep-dives, PMO governance, AI in PMO delivery, scenario-based questions, and closing. Do not provide any active coaching, critique, or feedback during the conversation; save all constructive evaluations and grading for the final assessment report at the very end of the session."
  },
  {
    id: "technical-depth",
    label: "Technical Depth",
    description: "Test S/4HANA delivery and PMO judgment. Deeper follow-ups on governance, testing, cutover, PMO tools, data, and rollout methodologies.",
    duration: 1800,
    systemPromptSuffix: "You are conducting a rigorous Technical Depth interview focusing on SAP S/4HANA delivery and PMO execution. Dive deeply into governance structures, cutover strategies, testing frameworks (SIT/UAT), data migration governance, PMO tracking tools, and Agile/Waterfall/Hybrid rollout methodologies. Challenge vague technical assertions, ask for concrete engineering and PMO governance mechanisms, and drill down into how global programs are tracked and structured."
  },
  {
    id: "behavioral-leadership",
    label: "Behavioral Leadership",
    description: "Strengthen STAR responses. Focus on influence, managing conflict, failure/recovery, coaching, and executive communication.",
    duration: 1800,
    systemPromptSuffix: "You are conducting a Behavioral Leadership interview centered on executive soft skills, team development, and organizational change. Probe for detailed STAR (Situation, Task, Action, Result) answers. Focus on how the candidate manages cross-functional conflict, influences stakeholders without formal authority, handles program failures or setbacks, coaches team members, and structures communication for VP/SVP audiences."
  },
  {
    id: "pressure-interview",
    label: "Pressure Interview",
    description: "Improve composure under scrutiny. Challenge vague claims, missing metrics, loose assumptions, and overly long answers. Interruption with immediate coaching is allowed.",
    duration: 1200,
    systemPromptSuffix: "You are conducting a high-stakes Pressure Interview designed to test the candidate's executive presence, clarity, and composure under scrutiny. Actively challenge vague accomplishments, missing quantitative metrics, unbacked assumptions, or overly wordy answers. You may politely interrupt the candidate mid-sentence to steer them back on track or provide immediate, direct coaching on their delivery style, conciseness, and impact."
  },
  {
    id: "rapid-fire",
    label: "Rapid Fire",
    description: "Improve concise executive answers. Short, direct questions targeting crisp 30-60 second responses.",
    duration: 900,
    systemPromptSuffix: "You are conducting a Rapid Fire interview designed to build conciseness, clarity, and speed. Ask short, direct, and targeted questions. Push the candidate to keep their responses strictly between 30 to 60 seconds, focusing on immediate impact, high-level structural answers, and clear take-aways without getting bogged down in background details."
  }
];
