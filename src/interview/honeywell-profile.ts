export interface RoleProfile {
  company: string;
  roleTitle: string;
  roleSummary: string;
  seniority: string;
  duration: number;
  competencies: string[];
  candidatePositioning: string;
  careerExamples: string[];
  likelyQuestions: string[];
  candidateQuestions: string[];
  prohibitedClaims: string[];
}

export const honeywellProfile: RoleProfile = {
  company: "Honeywell",
  roleTitle: "Principal IT Analyst, SAP S/4HANA PMO Lead",
  roleSummary: "Senior enterprise transformation leader responsible for SAP S/4HANA PMO governance, executive reporting, and global delivery coordination.",
  seniority: "Principal / Director level",
  duration: 1800,
  competencies: [
    "SAP S/4HANA PMO Governance & Stage-Gate Processes",
    "Executive Reporting & Dashboarding for C-suite Stakeholders",
    "Global Delivery Coordination across Multi-Regional Teams",
    "Implementation Methodology Management (SAP Activate, Agile, Waterfall, Hybrid)",
    "PMO Management Tools (SAP Cloud ALM, SolMan, Jira, ServiceNow, MS Project)",
    "AI-enabled Project Delivery & Automation (Predictive Risk Modeling, Automated Status Gathering)",
    "Coaching, Mentoring & High-Performing Team Development",
    "Cross-functional Stakeholder Management & Conflict Resolution",
    "Enterprise Risk Mitigation & Escalation Frameworks",
    "Financial & Resource Optimization (Budget Management, CapEx/OpEx Optimization)",
    "System Cutover, Transition & Business Readiness Planning"
  ],
  candidatePositioning: "Position Dapo Oguntola as a strategic, visionary, and execution-oriented digital transformation leader who seamlessly bridges the gap between deep technical SAP S/4HANA delivery mechanics and high-level executive communication, positioning himself as a trusted advisor to senior leadership.",
  careerExamples: [
    "S/4HANA Migration Leadership: Successfully spearheaded the PMO transition of a legacy ERP footprint to SAP S/4HANA for a multi-billion dollar business unit, implementing a robust, unified milestone tracking system that ensured zero downtime for critical shipping lines during Go-Live.",
    "PMO Governance Implementation: Designed and established a standardized, rigorous Stage-Gate governance framework across a global portfolio of SAP initiatives, reducing project milestone slippage by 25% and ensuring high-fidelity alignment with corporate compliance standards.",
    "Cross-Functional Stakeholder Management: Successfully aligned conflicting expectations between regional operational business heads, central IT leadership, and systemic integration partners to lock down critical blueprint scope for a multi-site global S/4HANA rollout.",
    "Risk Mitigation in Large ERP Programs: Formulated an early-warning risk monitoring framework utilizing key risk indicators (KRIs) that identified critical data migration and custom object custom-code bottlenecks 6 weeks prior to cutover, preventing a projected 2-week launch delay.",
    "AI-Enabled Delivery Optimization: Championed and implemented an AI-driven predictive risk assessment tool and automated status reporting assistant within the PMO, reducing administrative overhead for project managers by 30% and improving executive forecast accuracy.",
    "Team Coaching and Development: Mentored and upskilled a diverse team of 15+ PMO analysts and project managers in advanced SAP Activate methodologies, resulting in 3 internal promotions and establishing a highly self-sufficient delivery team.",
    "Budget & Resource Optimization: Audited a stalling $40M ERP rollout portfolio, refactoring resource allocation and vendor engagement terms to recover $3.5M in redundant contractor costs while maintaining schedule integrity.",
    "Cutover Management & Transition: Orchestrated a multi-regional, complex cutover rehearsal matrix and Go-Live sequence involving 120+ technical and business personnel, executing a flawless, low-impact transition over a single holiday weekend."
  ],
  likelyQuestions: [
    "Can you walk me through your experience leading PMO governance for large-scale SAP S/4HANA global transformations?",
    "As a Principal IT Analyst, how do you approach establishing stage-gate criteria that balance rapid delivery with strict compliance?",
    "In Honeywell's complex matrixed environment, how would you gain buy-in from reluctant regional business leaders who resist standardized SAP S/4HANA PMO methodologies?",
    "Describe a time you discovered a major risk in an SAP rollout late in the cycle. How did you mitigate it, and how did you communicate it to the executive steering committee?",
    "How have you integrated AI-enabled tools or automation platforms to improve delivery forecasting, resource allocation, or project status reporting within a PMO?",
    "What is your philosophy on coaching and developing junior IT analysts and PMs under pressure to deliver critical ERP modules?",
    "Can you share an experience where you had to manage vendor partners (like system integrators) who were failing to meet deliverables, without impacting the project budget?",
    "How do you approach S/4HANA cutover and transition planning to ensure business continuity in a high-volume manufacturing environment like Honeywell?",
    "How do you tailor your program health dashboards when presenting to a technical lead versus a non-technical senior VP of Operations?",
    "When a project budget faces unexpected overruns due to scope creep, how do you audit, restructure, and optimize resources to bring it back on track?",
    "Which SAP Activate phases do you consider the most critical for a global Greenfield versus a Brownfield S/4HANA migration, and why?",
    "Tell me about a time you had to make a tough call to halt a project at a stage-gate. What was the trigger, and how did you manage the political fallout?",
    "How do you ensure data migration governance and data quality are kept as top priorities rather than secondary considerations during the realization phase?",
    "Describe a situation where a conflict between your PMO team and the engineering delivery team threatened the project timeline. How did you resolve it?",
    "What specific KPI dashboards and metrics do you track daily to evaluate the true operational health of a global SAP delivery team?",
    "Why are you interested in joining Honeywell in this SAP S/4HANA PMO Lead capacity, and how do your past career achievements prepare you to succeed here?",
    "How do you balance Agile sprint cycles at the team level with strict waterfall milestone reporting at the corporate steering committee level?"
  ],
  candidateQuestions: [
    "Gina, given that this role leads the SAP S/4HANA PMO team, what are the top 2-3 strategic milestones you expect this lead to achieve in the first 90 days to support Honeywell's broader digital roadmap?",
    "How does Honeywell currently manage the friction between standardized global SAP templates and localized operational or manufacturing requirements, and how involved is the PMO in resolving these design conflicts?",
    "What automated PMO tools or tracking platforms (like SAP Cloud ALM, ServiceNow, or proprietary systems) are currently utilized at Honeywell, and is there an appetite for pioneering more AI-enabled predictive reporting?",
    "Can you describe the dynamic of the leadership team I would be collaborating with, and how success is measured for a Principal IT Analyst at your level?",
    "Given Honeywell's commitment to continuous improvement, what is the biggest challenge the S/4HANA PMO team faced in recent rollouts, and how can the incoming lead help address it?"
  ],
  prohibitedClaims: [
    "Do not invent specific Honeywell internal metrics, financial values, or proprietary system configurations that are not publicly documented.",
    "Do not fabricate specific Honeywell team sizes, localized budget figures, or internal departmental structures.",
    "Do not claim specific professional certifications or academic degrees that have not been verified as part of the candidate's actual credentials."
  ]
};
