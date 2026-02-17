'use client'

import { useState, useEffect, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { useLyzrAgentEvents } from '@/lib/lyzrAgentEvents'
import { AgentActivityPanel } from '@/components/AgentActivityPanel'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import {
  FiFileText,
  FiMessageSquare,
  FiBarChart2,
  FiClock,
  FiSend,
  FiMic,
  FiMicOff,
  FiPhone,
  FiPhoneOff,
  FiChevronDown,
  FiChevronUp,
  FiChevronRight,
  FiCheck,
  FiAlertTriangle,
  FiLoader,
  FiTrash2,
  FiPlay,
  FiX,
  FiActivity,
  FiTarget,
  FiAward,
  FiBookOpen,
  FiUser,
  FiZap
} from 'react-icons/fi'

// --- Constants ---
const QUESTION_GENERATOR_ID = '69941c8dbf6a1ccb93d2ae15'
const TEXT_INTERVIEW_ID = '69941cae64ccde78b22a74bc'
const VOICE_INTERVIEW_ID = '69941c8e64ccde78b22a74ba'
const PERFORMANCE_EVALUATOR_ID = '69941caee42942da64fac4f5'

const AGENTS = [
  { id: QUESTION_GENERATOR_ID, name: 'Question Generator', purpose: 'Generates structured interview questions' },
  { id: TEXT_INTERVIEW_ID, name: 'Text Interviewer', purpose: 'Conducts text-based mock interviews' },
  { id: VOICE_INTERVIEW_ID, name: 'Voice Interviewer', purpose: 'Conducts voice-based mock interviews' },
  { id: PERFORMANCE_EVALUATOR_ID, name: 'Performance Evaluator', purpose: 'Evaluates interview performance' },
]

// --- Types ---
interface QuestionItem {
  question_number: number
  question: string
  follow_up_probes: string[]
  difficulty?: string
  competency?: string
  domain_area?: string
}

interface GeneratedQuestions {
  technical_questions: QuestionItem[]
  behavioral_questions: QuestionItem[]
  domain_specific_questions: QuestionItem[]
  total_questions: number
  role_summary: string
}

interface ChatMessage {
  role: 'user' | 'interviewer'
  content: string
  timestamp: string
  questionCategory?: string
  questionNum?: number
  totalQuestions?: number
  isFollowUp?: boolean
}

interface VoiceTranscriptEntry {
  role: string
  text: string
}

interface EvaluationDimension {
  dimension_name: string
  score: number
  observations: string[]
  improvement_tips: string[]
}

interface EvaluationResult {
  overall_score: number
  performance_tier: string
  dimensions: EvaluationDimension[]
  key_strengths: string[]
  priority_improvements: string[]
  overall_feedback: string
}

interface HistoryEntry {
  id: number
  date: string
  jobRole: string
  companyName: string
  mode: 'text' | 'voice'
  transcript: ChatMessage[] | VoiceTranscriptEntry[]
  evaluation: EvaluationResult | null
  overallScore: number | null
}

// --- Sample Data ---
const SAMPLE_QUESTIONS: GeneratedQuestions = {
  technical_questions: [
    { question_number: 1, question: 'Describe the differences between React Server Components and Client Components. When would you choose one over the other?', follow_up_probes: ['How do you handle state management across server and client boundaries?', 'What are the performance implications?'], difficulty: 'Advanced' },
    { question_number: 2, question: 'Explain your approach to optimizing a Next.js application for Core Web Vitals.', follow_up_probes: ['Which metrics do you prioritize?', 'How do you measure improvements?'], difficulty: 'Intermediate' },
    { question_number: 3, question: 'How would you implement a real-time collaborative editing feature in a web application?', follow_up_probes: ['What conflict resolution strategies would you use?', 'How do you handle offline scenarios?'], difficulty: 'Advanced' },
  ],
  behavioral_questions: [
    { question_number: 1, question: 'Tell me about a time you had to make a difficult technical decision under time pressure. What was the outcome?', follow_up_probes: ['What alternatives did you consider?', 'How did you communicate the decision to stakeholders?'], competency: 'Decision Making' },
    { question_number: 2, question: 'Describe a situation where you had to mentor a junior developer through a challenging project.', follow_up_probes: ['How did you balance teaching with project deadlines?', 'What was the long-term impact?'], competency: 'Leadership' },
  ],
  domain_specific_questions: [
    { question_number: 1, question: 'How do you approach building accessible web applications that meet WCAG 2.1 AA standards?', follow_up_probes: ['What tools do you use for accessibility testing?', 'How do you handle complex interactive components?'], domain_area: 'Accessibility' },
    { question_number: 2, question: 'Explain your experience with CI/CD pipelines for frontend applications.', follow_up_probes: ['How do you handle preview deployments?', 'What testing strategies do you integrate?'], domain_area: 'DevOps' },
  ],
  total_questions: 7,
  role_summary: 'Senior Frontend Engineer at Google, focusing on React/Next.js, performance optimization, and team leadership.'
}

const SAMPLE_CHAT: ChatMessage[] = [
  { role: 'interviewer', content: 'Welcome! I\'m excited to interview you for the Senior Frontend Engineer position at Google. Let\'s start with a technical question. Describe the differences between React Server Components and Client Components. When would you choose one over the other?', timestamp: '10:00 AM', questionCategory: 'Technical', questionNum: 1, totalQuestions: 7 },
  { role: 'user', content: 'Server Components render on the server and don\'t include JavaScript in the client bundle. They\'re ideal for data fetching and static content. Client Components handle interactivity and state. I choose Server Components by default and only use Client Components when I need useState, useEffect, or event handlers.', timestamp: '10:02 AM' },
  { role: 'interviewer', content: 'Good foundation. How do you handle state management across server and client boundaries? For instance, when a Server Component needs to pass dynamic data to an interactive Client Component?', timestamp: '10:03 AM', questionCategory: 'Technical', questionNum: 1, totalQuestions: 7, isFollowUp: true },
]

const SAMPLE_EVALUATION: EvaluationResult = {
  overall_score: 78,
  performance_tier: 'Strong',
  dimensions: [
    { dimension_name: 'Technical Accuracy', score: 82, observations: ['Demonstrated solid understanding of React architecture', 'Correctly explained server vs client component trade-offs'], improvement_tips: ['Dive deeper into edge cases for streaming SSR', 'Explore more advanced patterns like parallel routes'] },
    { dimension_name: 'Communication Skills', score: 85, observations: ['Clear and structured responses', 'Used appropriate technical terminology'], improvement_tips: ['Use more concrete examples from past projects', 'Practice the STAR method for behavioral questions'] },
    { dimension_name: 'Behavioral Competencies', score: 72, observations: ['Showed leadership potential', 'Could provide more specific examples'], improvement_tips: ['Prepare 5-6 strong STAR stories before interviews', 'Focus on quantifiable outcomes'] },
    { dimension_name: 'Domain Knowledge', score: 80, observations: ['Strong understanding of accessibility standards', 'Good awareness of CI/CD best practices'], improvement_tips: ['Stay current with latest WCAG updates', 'Explore more advanced deployment strategies'] },
    { dimension_name: 'Confidence & Presentation', score: 75, observations: ['Generally composed throughout', 'Occasional hesitation on deeper follow-ups'], improvement_tips: ['Practice mock interviews regularly', 'Pause and structure thoughts before answering'] },
    { dimension_name: 'Problem Solving', score: 74, observations: ['Good analytical approach', 'Could explore edge cases more thoroughly'], improvement_tips: ['Practice system design questions', 'Think aloud more to show reasoning process'] },
  ],
  key_strengths: ['Strong React/Next.js technical knowledge', 'Clear and articulate communication style', 'Good understanding of web accessibility', 'Methodical approach to problem-solving'],
  priority_improvements: ['Provide more specific examples with quantifiable results', 'Deepen knowledge of advanced architecture patterns', 'Practice behavioral questions using STAR method', 'Build confidence in handling follow-up probes'],
  overall_feedback: 'A strong candidate with solid technical foundations and clear communication skills. The main areas for improvement are around providing more specific, quantifiable examples from past experience and deepening knowledge of advanced architectural patterns. With focused practice on behavioral questions and system design, this candidate could move from Strong to Exceptional tier.'
}

// --- Helpers ---
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

function getTierColor(tier: string): string {
  const t = tier?.toLowerCase() ?? ''
  if (t.includes('exceptional')) return 'text-green-400'
  if (t.includes('strong')) return 'text-blue-400'
  if (t.includes('competent')) return 'text-amber-400'
  if (t.includes('developing')) return 'text-orange-400'
  return 'text-red-400'
}

function getTierBorderColor(tier: string): string {
  const t = tier?.toLowerCase() ?? ''
  if (t.includes('exceptional')) return '#22c55e'
  if (t.includes('strong')) return '#3b82f6'
  if (t.includes('competent')) return '#f59e0b'
  if (t.includes('developing')) return '#f97316'
  return '#ef4444'
}

function getScoreColor(score: number): string {
  if (score >= 90) return '#22c55e'
  if (score >= 75) return '#3b82f6'
  if (score >= 60) return '#f59e0b'
  if (score >= 40) return '#f97316'
  return '#ef4444'
}

function parseAgentData(data: any): any {
  if (typeof data === 'string') {
    try { return JSON.parse(data) } catch { return data }
  }
  return data
}

function getTimestamp(): string {
  const now = new Date()
  return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

// --- Score Circle SVG ---
function ScoreCircle({ score, tier, size = 180 }: { score: number; tier: string; size?: number }) {
  const radius = (size - 20) / 2
  const circumference = 2 * Math.PI * radius
  const safeScore = typeof score === 'number' ? score : 0
  const strokeDashoffset = circumference - (safeScore / 100) * circumference
  const color = getTierBorderColor(tier)

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="transform -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} stroke="hsl(20 18% 15%)" strokeWidth="8" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={radius} stroke={color} strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} className="transition-all duration-1000" />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-4xl font-bold font-serif" style={{ color }}>{safeScore}</span>
        <span className={`text-sm font-medium ${getTierColor(tier)}`}>{tier ?? 'Unknown'}</span>
      </div>
    </div>
  )
}

// --- Dimension Progress Bar ---
function DimensionBar({ name, score }: { name: string; score: number }) {
  const safeScore = typeof score === 'number' ? score : 0
  const color = getScoreColor(safeScore)
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-foreground">{name}</span>
        <span className="text-sm font-semibold" style={{ color }}>{safeScore}/100</span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${safeScore}%`, backgroundColor: color }} />
      </div>
    </div>
  )
}

// --- Sidebar Nav Item ---
function NavItem({ icon, label, active, onClick, visible = true, badge }: { icon: React.ReactNode; label: string; active: boolean; onClick: () => void; visible?: boolean; badge?: string }) {
  if (!visible) return null
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-sans transition-all duration-200 ${active ? 'bg-accent/20 text-accent-foreground border border-accent/30' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'}`}>
      {icon}
      <span className="flex-1 text-left">{label}</span>
      {badge && <Badge variant="secondary" className="text-xs">{badge}</Badge>}
    </button>
  )
}

// --- Question Card ---
function QuestionCard({ q, index, categoryLabel }: { q: QuestionItem; index: number; categoryLabel?: string }) {
  const [expanded, setExpanded] = useState(false)
  const probes = Array.isArray(q?.follow_up_probes) ? q.follow_up_probes : []

  return (
    <Card className="bg-card border-border">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center text-sm font-semibold" style={{ color: 'hsl(36 60% 31%)' }}>
            {q?.question_number ?? index + 1}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground leading-relaxed">{q?.question ?? 'No question text'}</p>
            {categoryLabel && (
              <Badge variant="outline" className="mt-2 text-xs">{categoryLabel}</Badge>
            )}
            {probes.length > 0 && (
              <button onClick={() => setExpanded(!expanded)} className="mt-2 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors font-sans">
                {expanded ? <FiChevronUp className="w-3 h-3" /> : <FiChevronDown className="w-3 h-3" />}
                {probes.length} follow-up probe{probes.length !== 1 ? 's' : ''}
              </button>
            )}
            {expanded && probes.length > 0 && (
              <div className="mt-2 pl-3 border-l-2 border-accent/30 space-y-1">
                {probes.map((probe, pi) => (
                  <p key={pi} className="text-xs text-muted-foreground leading-relaxed">{probe}</p>
                ))}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// --- Typing Indicator ---
function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 px-4 py-3 bg-secondary rounded-lg max-w-[80px]">
      <div className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '0ms' }} />
      <div className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '150ms' }} />
      <div className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '300ms' }} />
    </div>
  )
}

// --- Voice Visualizer ---
function VoiceVisualizer({ isActive, isMuted }: { isActive: boolean; isMuted: boolean }) {
  return (
    <div className="relative flex items-center justify-center" style={{ width: 220, height: 220 }}>
      <div className={`absolute w-[220px] h-[220px] rounded-full border-2 border-accent/10 ${isActive && !isMuted ? 'animate-ping' : ''}`} style={{ animationDuration: '2s' }} />
      <div className={`absolute w-[180px] h-[180px] rounded-full border-2 border-accent/20 ${isActive && !isMuted ? 'animate-ping' : ''}`} style={{ animationDuration: '2.5s' }} />
      <div className={`absolute w-[140px] h-[140px] rounded-full border-2 border-accent/30 ${isActive && !isMuted ? 'animate-pulse' : ''}`} />
      <div className="relative w-[100px] h-[100px] rounded-full bg-accent/20 flex items-center justify-center border border-accent/40">
        {isMuted ? <FiMicOff className="w-8 h-8 text-red-400" /> : <FiMic className="w-8 h-8" style={{ color: 'hsl(36 60% 31%)' }} />}
      </div>
    </div>
  )
}


// ========================
// MAIN PAGE COMPONENT
// ========================
export default function Page() {
  // --- Navigation ---
  const [activeScreen, setActiveScreen] = useState<'setup' | 'text-interview' | 'voice-interview' | 'results' | 'history'>('setup')
  const [sampleDataOn, setSampleDataOn] = useState(false)

  // --- Setup ---
  const [jobRole, setJobRole] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [generatedQuestions, setGeneratedQuestions] = useState<GeneratedQuestions | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generateError, setGenerateError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState('technical')

  // --- Text Interview ---
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [isInterviewerTyping, setIsInterviewerTyping] = useState(false)
  const [textSessionId, setTextSessionId] = useState<string>('')
  const [currentQuestionNum, setCurrentQuestionNum] = useState(0)
  const [totalQuestions, setTotalQuestions] = useState(0)
  const [isInterviewComplete, setIsInterviewComplete] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)

  // --- Voice Interview ---
  const [isVoiceConnected, setIsVoiceConnected] = useState(false)
  const [isVoiceActive, setIsVoiceActive] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const isMutedRef = useRef(false)
  const [voiceTranscript, setVoiceTranscript] = useState<VoiceTranscriptEntry[]>([])
  const [showTranscript, setShowTranscript] = useState(true)
  const [voiceThinking, setVoiceThinking] = useState(false)
  const [voiceError, setVoiceError] = useState<string | null>(null)
  const wsRef = useRef<WebSocket | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const micContextRef = useRef<AudioContext | null>(null)
  const micStreamRef = useRef<MediaStream | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const nextPlayTimeRef = useRef(0)

  // --- Results ---
  const [evaluationResult, setEvaluationResult] = useState<EvaluationResult | null>(null)
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [evalError, setEvalError] = useState<string | null>(null)
  const [interviewMode, setInterviewMode] = useState<'text' | 'voice'>('text')

  // --- History ---
  const [interviewHistory, setInterviewHistory] = useState<HistoryEntry[]>([])
  const [expandedHistoryId, setExpandedHistoryId] = useState<number | null>(null)

  // --- Agent Activity ---
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [agentSessionId, setAgentSessionId] = useState<string | null>(null)
  const [showActivityPanel, setShowActivityPanel] = useState(false)
  const agentActivity = useLyzrAgentEvents(agentSessionId)

  // --- Load history from localStorage ---
  useEffect(() => {
    try {
      const stored = localStorage.getItem('interview_history')
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) setInterviewHistory(parsed)
      }
    } catch { /* ignore */ }
  }, [])

  // --- Scroll chat to bottom ---
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages, isInterviewerTyping])

  // --- Sample Data Toggle ---
  useEffect(() => {
    if (sampleDataOn) {
      setJobRole('Senior Frontend Engineer')
      setCompanyName('Google')
      setJobDescription('We are looking for a Senior Frontend Engineer to join our team. You will lead the development of complex web applications using React and Next.js. Requirements include 5+ years of experience with modern JavaScript frameworks, strong understanding of web performance optimization, experience with CI/CD pipelines, and a passion for accessibility and inclusive design.')
      setGeneratedQuestions(SAMPLE_QUESTIONS)
      setChatMessages(SAMPLE_CHAT)
      setCurrentQuestionNum(1)
      setTotalQuestions(7)
      setEvaluationResult(SAMPLE_EVALUATION)
    } else {
      setJobRole('')
      setCompanyName('')
      setJobDescription('')
      setGeneratedQuestions(null)
      setChatMessages([])
      setCurrentQuestionNum(0)
      setTotalQuestions(0)
      setEvaluationResult(null)
      setIsInterviewComplete(false)
    }
  }, [sampleDataOn])

  // --- Generate Questions ---
  const handleGenerateQuestions = async () => {
    if (!jobRole.trim()) return
    setIsGenerating(true)
    setGenerateError(null)
    setActiveAgentId(QUESTION_GENERATOR_ID)
    const sid = 'session_' + Date.now()
    setAgentSessionId(sid)
    agentActivity.setProcessing(true)
    setShowActivityPanel(true)

    try {
      const message = `Generate interview questions for the role of ${jobRole}${companyName ? ` at ${companyName}` : ''}. ${jobDescription ? `Job Description: ${jobDescription}` : ''}`
      const result = await callAIAgent(message, QUESTION_GENERATOR_ID, { session_id: sid })

      if (result.success) {
        let data = parseAgentData(result?.response?.result)
        if (data) {
          const questions: GeneratedQuestions = {
            technical_questions: Array.isArray(data?.technical_questions) ? data.technical_questions : [],
            behavioral_questions: Array.isArray(data?.behavioral_questions) ? data.behavioral_questions : [],
            domain_specific_questions: Array.isArray(data?.domain_specific_questions) ? data.domain_specific_questions : [],
            total_questions: data?.total_questions ?? 0,
            role_summary: data?.role_summary ?? '',
          }
          setGeneratedQuestions(questions)
        } else {
          setGenerateError('Received empty response from agent.')
        }
      } else {
        setGenerateError(result?.error ?? 'Failed to generate questions.')
      }
    } catch {
      setGenerateError('Network error. Please try again.')
    } finally {
      setIsGenerating(false)
      agentActivity.setProcessing(false)
      setActiveAgentId(null)
    }
  }

  // --- Start Text Interview ---
  const handleStartTextInterview = async () => {
    const sessionId = 'session_' + Date.now()
    setTextSessionId(sessionId)
    setChatMessages([])
    setChatInput('')
    setIsInterviewComplete(false)
    setCurrentQuestionNum(0)
    setTotalQuestions(generatedQuestions?.total_questions ?? 0)
    setActiveScreen('text-interview')
    setInterviewMode('text')
    setIsInterviewerTyping(true)
    setActiveAgentId(TEXT_INTERVIEW_ID)
    setAgentSessionId(sessionId)
    agentActivity.setProcessing(true)
    setShowActivityPanel(true)

    try {
      const contextMessage = `You are interviewing a candidate for the role of ${jobRole}${companyName ? ` at ${companyName}` : ''}. ${jobDescription ? `Here is the job description: ${jobDescription}.` : ''} Here are the interview questions to use: ${JSON.stringify(generatedQuestions)}. Please begin the interview now by greeting the candidate and asking the first question.`
      const result = await callAIAgent(contextMessage, TEXT_INTERVIEW_ID, { session_id: sessionId })

      if (result.success) {
        let data = parseAgentData(result?.response?.result)
        const msg = data?.message ?? result?.response?.message ?? 'Welcome! Let us begin the interview.'
        setChatMessages([{
          role: 'interviewer',
          content: msg,
          timestamp: getTimestamp(),
          questionCategory: data?.question_category,
          questionNum: data?.current_question_number,
          totalQuestions: data?.total_questions,
          isFollowUp: data?.is_follow_up,
        }])
        setCurrentQuestionNum(data?.current_question_number ?? 1)
        setTotalQuestions(data?.total_questions ?? generatedQuestions?.total_questions ?? 0)
      }
    } catch { /* ignore */ } finally {
      setIsInterviewerTyping(false)
      agentActivity.setProcessing(false)
      setActiveAgentId(null)
    }
  }

  // --- Send Chat Message ---
  const handleSendChat = async () => {
    if (!chatInput.trim() || isInterviewerTyping) return
    const userMsg: ChatMessage = { role: 'user', content: chatInput.trim(), timestamp: getTimestamp() }
    setChatMessages(prev => [...prev, userMsg])
    const currentInput = chatInput.trim()
    setChatInput('')
    setIsInterviewerTyping(true)
    setActiveAgentId(TEXT_INTERVIEW_ID)
    agentActivity.setProcessing(true)

    try {
      const result = await callAIAgent(currentInput, TEXT_INTERVIEW_ID, { session_id: textSessionId })
      if (result.success) {
        let data = parseAgentData(result?.response?.result)
        const msg = data?.message ?? result?.response?.message ?? ''
        const interviewerMsg: ChatMessage = {
          role: 'interviewer',
          content: msg,
          timestamp: getTimestamp(),
          questionCategory: data?.question_category,
          questionNum: data?.current_question_number,
          totalQuestions: data?.total_questions,
          isFollowUp: data?.is_follow_up,
        }
        setChatMessages(prev => [...prev, interviewerMsg])
        setCurrentQuestionNum(data?.current_question_number ?? currentQuestionNum)
        setTotalQuestions(data?.total_questions ?? totalQuestions)
        if (data?.interview_complete) {
          setIsInterviewComplete(true)
        }
      }
    } catch { /* ignore */ } finally {
      setIsInterviewerTyping(false)
      agentActivity.setProcessing(false)
      setActiveAgentId(null)
    }
  }

  // --- Voice Interview ---
  const handleStartVoiceInterview = async () => {
    setActiveScreen('voice-interview')
    setInterviewMode('voice')
    setVoiceTranscript([])
    setVoiceError(null)
    setIsVoiceActive(false)
    setIsVoiceConnected(false)
    setIsMuted(false)
    isMutedRef.current = false
    setVoiceThinking(false)
    nextPlayTimeRef.current = 0
  }

  const handleConnectVoice = async () => {
    setVoiceError(null)
    try {
      const res = await fetch('https://voice-sip.studio.lyzr.ai/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: VOICE_INTERVIEW_ID }),
      })
      const data = await res.json()
      if (!data?.wsUrl) {
        setVoiceError('Failed to start voice session. No WebSocket URL received.')
        return
      }

      const sampleRate = data.audioConfig?.sampleRate || 24000
      const ws = new WebSocket(data.wsUrl)
      wsRef.current = ws

      const audioCtx = new AudioContext({ sampleRate })
      audioContextRef.current = audioCtx
      nextPlayTimeRef.current = audioCtx.currentTime

      ws.onopen = () => {
        setIsVoiceConnected(true)
        setIsVoiceActive(true)
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)
          if (msg.type === 'audio' && msg.audio) {
            const raw = atob(msg.audio)
            const bytes = new Uint8Array(raw.length)
            for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
            const pcm16 = new Int16Array(bytes.buffer)
            const float32 = new Float32Array(pcm16.length)
            for (let i = 0; i < pcm16.length; i++) float32[i] = pcm16[i] / 32768

            const buffer = audioCtx.createBuffer(1, float32.length, sampleRate)
            buffer.getChannelData(0).set(float32)
            const source = audioCtx.createBufferSource()
            source.buffer = buffer
            source.connect(audioCtx.destination)

            const now = audioCtx.currentTime
            if (nextPlayTimeRef.current < now) nextPlayTimeRef.current = now
            source.start(nextPlayTimeRef.current)
            nextPlayTimeRef.current += buffer.duration
          } else if (msg.type === 'transcript') {
            setVoiceTranscript(prev => [...prev, { role: msg.role ?? 'unknown', text: msg.text ?? '' }])
            setVoiceThinking(false)
          } else if (msg.type === 'thinking') {
            setVoiceThinking(true)
          } else if (msg.type === 'clear') {
            nextPlayTimeRef.current = 0
          } else if (msg.type === 'error') {
            setVoiceError(msg.message ?? 'Voice error occurred.')
          }
        } catch { /* ignore parse errors */ }
      }

      ws.onerror = () => {
        setVoiceError('WebSocket connection error.')
        setIsVoiceConnected(false)
      }

      ws.onclose = () => {
        setIsVoiceConnected(false)
        setIsVoiceActive(false)
      }

      // Setup microphone
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { sampleRate, channelCount: 1 } })
      micStreamRef.current = stream
      const micCtx = new AudioContext({ sampleRate })
      micContextRef.current = micCtx
      const micSource = micCtx.createMediaStreamSource(stream)
      const processor = micCtx.createScriptProcessor(4096, 1, 1)
      processorRef.current = processor

      const silentGain = micCtx.createGain()
      silentGain.gain.value = 0
      silentGain.connect(micCtx.destination)
      micSource.connect(processor)
      processor.connect(silentGain)

      processor.onaudioprocess = (e) => {
        if (isMutedRef.current) return
        const inputData = e.inputBuffer.getChannelData(0)
        const pcm16 = new Int16Array(inputData.length)
        for (let i = 0; i < inputData.length; i++) {
          pcm16[i] = Math.max(-32768, Math.min(32767, Math.round(inputData[i] * 32768)))
        }
        const uint8 = new Uint8Array(pcm16.buffer)
        let binary = ''
        for (let i = 0; i < uint8.length; i++) binary += String.fromCharCode(uint8[i])
        const base64 = btoa(binary)

        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'audio', audio: base64, sampleRate }))
        }
      }
    } catch {
      setVoiceError('Failed to start voice interview. Please check microphone permissions.')
    }
  }

  const handleToggleMute = () => {
    setIsMuted(prev => {
      isMutedRef.current = !prev
      return !prev
    })
  }

  const handleEndVoiceInterview = () => {
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach(t => t.stop())
      micStreamRef.current = null
    }
    if (processorRef.current) {
      processorRef.current.disconnect()
      processorRef.current = null
    }
    if (micContextRef.current) {
      micContextRef.current.close()
      micContextRef.current = null
    }
    if (audioContextRef.current) {
      audioContextRef.current.close()
      audioContextRef.current = null
    }
    setIsVoiceActive(false)
    setIsVoiceConnected(false)
    nextPlayTimeRef.current = 0
  }

  // --- Evaluate Performance ---
  const handleEvaluate = async () => {
    setIsEvaluating(true)
    setEvalError(null)
    setActiveAgentId(PERFORMANCE_EVALUATOR_ID)
    const sid = 'session_' + Date.now()
    setAgentSessionId(sid)
    agentActivity.setProcessing(true)
    setShowActivityPanel(true)

    try {
      let transcriptText = ''
      if (interviewMode === 'text') {
        transcriptText = chatMessages.map(m => `${m.role === 'user' ? 'Candidate' : 'Interviewer'}: ${m.content}`).join('\n')
      } else {
        transcriptText = voiceTranscript.map(t => `${t.role === 'user' ? 'Candidate' : 'Interviewer'}: ${t.text}`).join('\n')
      }
      const evalMessage = `Please evaluate this interview transcript for the role of ${jobRole}${companyName ? ` at ${companyName}` : ''}. ${jobDescription ? `Job Description: ${jobDescription}` : ''}\n\nInterview Transcript:\n${transcriptText}`
      const result = await callAIAgent(evalMessage, PERFORMANCE_EVALUATOR_ID, { session_id: sid })

      if (result.success) {
        let data = parseAgentData(result?.response?.result)
        if (data) {
          const evalResult: EvaluationResult = {
            overall_score: data?.overall_score ?? 0,
            performance_tier: data?.performance_tier ?? 'Unknown',
            dimensions: Array.isArray(data?.dimensions) ? data.dimensions : [],
            key_strengths: Array.isArray(data?.key_strengths) ? data.key_strengths : [],
            priority_improvements: Array.isArray(data?.priority_improvements) ? data.priority_improvements : [],
            overall_feedback: data?.overall_feedback ?? '',
          }
          setEvaluationResult(evalResult)

          // Save to history
          const session: HistoryEntry = {
            id: Date.now(),
            date: new Date().toISOString(),
            jobRole,
            companyName,
            mode: interviewMode,
            transcript: interviewMode === 'text' ? chatMessages : voiceTranscript,
            evaluation: evalResult,
            overallScore: evalResult.overall_score,
          }
          const existingHistory = [...interviewHistory]
          existingHistory.unshift(session)
          setInterviewHistory(existingHistory)
          try { localStorage.setItem('interview_history', JSON.stringify(existingHistory)) } catch { /* ignore */ }
        } else {
          setEvalError('Received empty evaluation response.')
        }
      } else {
        setEvalError(result?.error ?? 'Failed to evaluate performance.')
      }
    } catch {
      setEvalError('Network error during evaluation.')
    } finally {
      setIsEvaluating(false)
      agentActivity.setProcessing(false)
      setActiveAgentId(null)
    }
  }

  // --- Practice Again ---
  const handlePracticeAgain = () => {
    setGeneratedQuestions(null)
    setChatMessages([])
    setVoiceTranscript([])
    setEvaluationResult(null)
    setIsInterviewComplete(false)
    setActiveScreen('setup')
    setSampleDataOn(false)
  }

  // --- Clear History ---
  const handleClearHistory = () => {
    setInterviewHistory([])
    try { localStorage.removeItem('interview_history') } catch { /* ignore */ }
  }

  // --- Determine visible nav items ---
  const hasQuestions = generatedQuestions !== null
  const hasTranscript = chatMessages.length > 0 || voiceTranscript.length > 0

  return (
    <div className="flex h-screen bg-background font-sans">
      {/* --- Sidebar --- */}
      <aside className="w-64 flex-shrink-0 border-r border-border flex flex-col" style={{ backgroundColor: 'hsl(20 28% 6%)' }}>
        <div className="p-6">
          <h1 className="text-lg font-serif font-bold tracking-wide text-foreground flex items-center gap-2">
            <FiTarget className="w-5 h-5" style={{ color: 'hsl(36 60% 31%)' }} />
            Interview Coach
          </h1>
          <p className="text-xs text-muted-foreground mt-1">AI-Powered Practice Platform</p>
        </div>

        <Separator />

        <nav className="flex-1 p-4 space-y-1">
          <NavItem icon={<FiFileText className="w-4 h-4" />} label="Setup" active={activeScreen === 'setup'} onClick={() => setActiveScreen('setup')} />
          <NavItem icon={<FiMessageSquare className="w-4 h-4" />} label="Text Interview" active={activeScreen === 'text-interview'} onClick={() => setActiveScreen('text-interview')} visible={hasQuestions || chatMessages.length > 0} badge={isInterviewComplete ? 'Done' : undefined} />
          <NavItem icon={<FiMic className="w-4 h-4" />} label="Voice Interview" active={activeScreen === 'voice-interview'} onClick={() => setActiveScreen('voice-interview')} visible={hasQuestions || voiceTranscript.length > 0} />
          <NavItem icon={<FiBarChart2 className="w-4 h-4" />} label="Results" active={activeScreen === 'results'} onClick={() => setActiveScreen('results')} visible={hasTranscript} />
          <NavItem icon={<FiClock className="w-4 h-4" />} label="History" active={activeScreen === 'history'} onClick={() => setActiveScreen('history')} badge={interviewHistory.length > 0 ? String(interviewHistory.length) : undefined} />
        </nav>

        <Separator />

        {/* Agent Status */}
        <div className="p-4">
          <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">Agents</p>
          <div className="space-y-1.5">
            {AGENTS.map(agent => (
              <div key={agent.id} className="flex items-center gap-2">
                <div className={`w-1.5 h-1.5 rounded-full ${activeAgentId === agent.id ? 'bg-green-400 animate-pulse' : 'bg-muted-foreground/30'}`} />
                <span className="text-xs text-muted-foreground truncate" title={agent.purpose}>{agent.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Agent Activity Toggle */}
        <div className="p-4 pt-0">
          <button onClick={() => setShowActivityPanel(!showActivityPanel)} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors font-sans">
            <FiActivity className="w-3 h-3" />
            <span>{showActivityPanel ? 'Hide' : 'Show'} Activity</span>
          </button>
        </div>
      </aside>

      {/* --- Main Content --- */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="flex items-center justify-between px-8 py-4 border-b border-border bg-card/50">
          <div>
            <h2 className="text-base font-serif font-semibold text-foreground">
              {activeScreen === 'setup' && 'Interview Setup'}
              {activeScreen === 'text-interview' && 'Text Interview'}
              {activeScreen === 'voice-interview' && 'Voice Interview'}
              {activeScreen === 'results' && 'Performance Results'}
              {activeScreen === 'history' && 'Interview History'}
            </h2>
            {activeScreen === 'text-interview' && totalQuestions > 0 && (
              <p className="text-xs text-muted-foreground mt-0.5">Question {currentQuestionNum} of {totalQuestions}</p>
            )}
          </div>
          <div className="flex items-center gap-4">
            {activeScreen === 'text-interview' && !isInterviewComplete && chatMessages.length > 0 && (
              <Button variant="outline" size="sm" onClick={() => { setIsInterviewComplete(true); setActiveScreen('results') }} className="text-xs">
                <FiX className="w-3 h-3 mr-1" /> End Interview
              </Button>
            )}
            {activeScreen === 'voice-interview' && isVoiceActive && (
              <Button variant="outline" size="sm" onClick={() => { handleEndVoiceInterview(); setActiveScreen('results') }} className="text-xs border-red-400/30 hover:bg-red-400/10">
                <FiPhoneOff className="w-3 h-3 mr-1" /> End Interview
              </Button>
            )}
            <div className="flex items-center gap-2">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground font-sans">Sample Data</Label>
              <Switch id="sample-toggle" checked={sampleDataOn} onCheckedChange={setSampleDataOn} />
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 flex overflow-hidden">
          <ScrollArea className="flex-1">
            <div className="p-8">
              {/* ============= SETUP SCREEN ============= */}
              {activeScreen === 'setup' && (
                <div className="max-w-4xl mx-auto space-y-8">
                  {/* Input Form */}
                  <Card className="bg-card border-border shadow-md">
                    <CardHeader>
                      <CardTitle className="font-serif text-lg flex items-center gap-2">
                        <FiBookOpen className="w-5 h-5" style={{ color: 'hsl(36 60% 31%)' }} />
                        Job Details
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-5">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div className="space-y-2">
                          <Label htmlFor="jobRole" className="text-sm font-sans">Job Role *</Label>
                          <Input id="jobRole" placeholder="e.g., Senior Frontend Engineer" value={jobRole} onChange={(e) => setJobRole(e.target.value)} className="bg-input border-border" />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="companyName" className="text-sm font-sans">Company Name</Label>
                          <Input id="companyName" placeholder="e.g., Google" value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="bg-input border-border" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="jobDescription" className="text-sm font-sans">Job Description</Label>
                        <Textarea id="jobDescription" placeholder="Paste the full JD here..." value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} rows={6} className="bg-input border-border resize-none" />
                      </div>
                      <Button onClick={handleGenerateQuestions} disabled={isGenerating || !jobRole.trim()} className="w-full bg-primary text-primary-foreground hover:opacity-90 font-sans">
                        {isGenerating ? (
                          <><FiLoader className="w-4 h-4 mr-2 animate-spin" /> Generating Questions...</>
                        ) : (
                          <><FiZap className="w-4 h-4 mr-2" /> Generate Interview Questions</>
                        )}
                      </Button>
                      {generateError && (
                        <p className="text-sm text-red-400 flex items-center gap-1"><FiAlertTriangle className="w-4 h-4" /> {generateError}</p>
                      )}
                    </CardContent>
                  </Card>

                  {/* Loading Skeleton */}
                  {isGenerating && !generatedQuestions && (
                    <Card className="bg-card border-border shadow-md">
                      <CardContent className="p-6 space-y-4">
                        <Skeleton className="h-6 w-48" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-20 w-full" />
                      </CardContent>
                    </Card>
                  )}

                  {/* Generated Questions */}
                  {generatedQuestions && (
                    <div className="space-y-6">
                      {/* Role Summary */}
                      {generatedQuestions.role_summary && (
                        <Card className="bg-card border-border shadow-md">
                          <CardContent className="p-5">
                            <div className="flex items-start gap-3">
                              <FiUser className="w-5 h-5 mt-0.5 flex-shrink-0" style={{ color: 'hsl(36 60% 31%)' }} />
                              <div>
                                <p className="text-sm font-medium text-foreground mb-1">Role Summary</p>
                                <p className="text-sm text-muted-foreground leading-relaxed">{generatedQuestions.role_summary}</p>
                                <Badge variant="secondary" className="mt-2 text-xs">{generatedQuestions.total_questions} total questions</Badge>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {/* Questions Tabs */}
                      <Card className="bg-card border-border shadow-md">
                        <CardContent className="p-0">
                          <Tabs value={activeTab} onValueChange={setActiveTab}>
                            <div className="border-b border-border px-4 pt-4">
                              <TabsList className="bg-secondary">
                                <TabsTrigger value="technical" className="text-xs font-sans">Technical ({generatedQuestions.technical_questions.length})</TabsTrigger>
                                <TabsTrigger value="behavioral" className="text-xs font-sans">Behavioral ({generatedQuestions.behavioral_questions.length})</TabsTrigger>
                                <TabsTrigger value="domain" className="text-xs font-sans">Domain ({generatedQuestions.domain_specific_questions.length})</TabsTrigger>
                              </TabsList>
                            </div>
                            <div className="p-4">
                              <TabsContent value="technical" className="mt-0 space-y-3">
                                {generatedQuestions.technical_questions.map((q, i) => (
                                  <QuestionCard key={i} q={q} index={i} categoryLabel={q.difficulty} />
                                ))}
                                {generatedQuestions.technical_questions.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No technical questions generated.</p>}
                              </TabsContent>
                              <TabsContent value="behavioral" className="mt-0 space-y-3">
                                {generatedQuestions.behavioral_questions.map((q, i) => (
                                  <QuestionCard key={i} q={q} index={i} categoryLabel={q.competency} />
                                ))}
                                {generatedQuestions.behavioral_questions.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No behavioral questions generated.</p>}
                              </TabsContent>
                              <TabsContent value="domain" className="mt-0 space-y-3">
                                {generatedQuestions.domain_specific_questions.map((q, i) => (
                                  <QuestionCard key={i} q={q} index={i} categoryLabel={q.domain_area} />
                                ))}
                                {generatedQuestions.domain_specific_questions.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No domain-specific questions generated.</p>}
                              </TabsContent>
                            </div>
                          </Tabs>
                        </CardContent>
                      </Card>

                      {/* Interview CTAs */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Card className="bg-card border-border shadow-md hover:border-accent/30 transition-colors cursor-pointer" onClick={handleStartTextInterview}>
                          <CardContent className="p-6 flex items-center gap-4">
                            <div className="w-12 h-12 rounded-lg bg-accent/20 flex items-center justify-center">
                              <FiMessageSquare className="w-6 h-6" style={{ color: 'hsl(36 60% 31%)' }} />
                            </div>
                            <div>
                              <p className="font-serif font-semibold text-foreground">Start Text Interview</p>
                              <p className="text-xs text-muted-foreground mt-0.5">Practice with a typed conversation</p>
                            </div>
                            <FiChevronRight className="w-5 h-5 text-muted-foreground ml-auto" />
                          </CardContent>
                        </Card>
                        <Card className="bg-card border-border shadow-md hover:border-accent/30 transition-colors cursor-pointer" onClick={handleStartVoiceInterview}>
                          <CardContent className="p-6 flex items-center gap-4">
                            <div className="w-12 h-12 rounded-lg bg-accent/20 flex items-center justify-center">
                              <FiMic className="w-6 h-6" style={{ color: 'hsl(36 60% 31%)' }} />
                            </div>
                            <div>
                              <p className="font-serif font-semibold text-foreground">Start Voice Interview</p>
                              <p className="text-xs text-muted-foreground mt-0.5">Practice with spoken conversation</p>
                            </div>
                            <FiChevronRight className="w-5 h-5 text-muted-foreground ml-auto" />
                          </CardContent>
                        </Card>
                      </div>
                    </div>
                  )}

                  {/* Empty state */}
                  {!generatedQuestions && !isGenerating && (
                    <div className="text-center py-12">
                      <FiTarget className="w-12 h-12 mx-auto mb-4" style={{ color: 'hsl(36 60% 31%)', opacity: 0.5 }} />
                      <p className="text-muted-foreground text-sm max-w-md mx-auto">Enter a job role and description above to generate tailored interview questions. You can then practice with a text or voice interview.</p>
                    </div>
                  )}
                </div>
              )}

              {/* ============= TEXT INTERVIEW SCREEN ============= */}
              {activeScreen === 'text-interview' && (
                <div className="max-w-3xl mx-auto flex flex-col" style={{ height: 'calc(100vh - 200px)' }}>
                  {/* Progress */}
                  {totalQuestions > 0 && (
                    <div className="mb-4 flex items-center gap-3">
                      <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${totalQuestions > 0 ? (currentQuestionNum / totalQuestions) * 100 : 0}%`, backgroundColor: 'hsl(36 60% 31%)' }} />
                      </div>
                      <span className="text-xs text-muted-foreground font-sans whitespace-nowrap">{currentQuestionNum}/{totalQuestions}</span>
                    </div>
                  )}

                  {isInterviewComplete && (
                    <div className="mb-4 p-3 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-between">
                      <p className="text-sm text-foreground flex items-center gap-2"><FiCheck className="w-4 h-4" style={{ color: 'hsl(36 60% 31%)' }} /> Interview complete!</p>
                      <Button size="sm" onClick={() => setActiveScreen('results')} className="text-xs font-sans">View Results <FiChevronRight className="w-3 h-3 ml-1" /></Button>
                    </div>
                  )}

                  {/* Chat Messages */}
                  <div className="flex-1 overflow-y-auto mb-4 pr-2">
                    <div className="space-y-4">
                      {chatMessages.map((msg, i) => (
                        <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[80%] rounded-lg p-4 ${msg.role === 'user' ? 'bg-accent/20 border border-accent/30' : 'bg-secondary'}`}>
                            {msg.role === 'interviewer' && msg.questionCategory && (
                              <div className="flex items-center gap-2 mb-2">
                                <Badge variant="outline" className="text-[10px]">{msg.questionCategory}</Badge>
                                {msg.isFollowUp && <Badge variant="secondary" className="text-[10px]">Follow-up</Badge>}
                              </div>
                            )}
                            <div className="text-sm leading-relaxed">{renderMarkdown(msg.content)}</div>
                            <p className="text-[10px] text-muted-foreground mt-2">{msg.timestamp}</p>
                          </div>
                        </div>
                      ))}
                      {isInterviewerTyping && (
                        <div className="flex justify-start">
                          <TypingIndicator />
                        </div>
                      )}
                      <div ref={chatEndRef} />
                    </div>
                  </div>

                  {/* Chat Input */}
                  {!isInterviewComplete && (
                    <div className="flex gap-3">
                      <Input value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendChat() } }} placeholder="Type your answer..." className="flex-1 bg-input border-border font-sans" disabled={isInterviewerTyping} />
                      <Button onClick={handleSendChat} disabled={!chatInput.trim() || isInterviewerTyping} className="bg-primary text-primary-foreground">
                        <FiSend className="w-4 h-4" />
                      </Button>
                    </div>
                  )}

                  {chatMessages.length === 0 && !isInterviewerTyping && (
                    <div className="flex-1 flex items-center justify-center">
                      <div className="text-center">
                        <FiMessageSquare className="w-12 h-12 mx-auto mb-4" style={{ color: 'hsl(36 60% 31%)', opacity: 0.5 }} />
                        <p className="text-muted-foreground text-sm">Starting interview... The interviewer will greet you shortly.</p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ============= VOICE INTERVIEW SCREEN ============= */}
              {activeScreen === 'voice-interview' && (
                <div className="max-w-5xl mx-auto">
                  <div className="flex gap-6">
                    {/* Main Voice Area */}
                    <div className="flex-1 flex flex-col items-center justify-center py-8">
                      {!isVoiceActive && !isVoiceConnected && (
                        <div className="text-center space-y-6">
                          <VoiceVisualizer isActive={false} isMuted={false} />
                          <div>
                            <p className="text-foreground font-serif font-semibold mb-2">Ready to Start Voice Interview</p>
                            <p className="text-sm text-muted-foreground mb-6 max-w-sm">Your microphone will be activated. Speak naturally and the AI interviewer will respond.</p>
                            <Button onClick={handleConnectVoice} className="bg-primary text-primary-foreground font-sans">
                              <FiPhone className="w-4 h-4 mr-2" /> Start Voice Session
                            </Button>
                          </div>
                          {voiceError && <p className="text-sm text-red-400 flex items-center justify-center gap-1"><FiAlertTriangle className="w-4 h-4" /> {voiceError}</p>}
                        </div>
                      )}

                      {isVoiceActive && (
                        <div className="text-center space-y-6">
                          <VoiceVisualizer isActive={isVoiceActive} isMuted={isMuted} />

                          {/* Connection status */}
                          <div className="flex items-center justify-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${isVoiceConnected ? 'bg-green-400' : 'bg-red-400'}`} />
                            <span className="text-xs text-muted-foreground">{isVoiceConnected ? 'Connected' : 'Disconnected'}</span>
                            {voiceThinking && <Badge variant="secondary" className="text-xs animate-pulse">Thinking...</Badge>}
                          </div>

                          {/* Controls */}
                          <div className="flex items-center justify-center gap-4">
                            <Button variant={isMuted ? 'destructive' : 'outline'} size="lg" className="rounded-full w-14 h-14" onClick={handleToggleMute}>
                              {isMuted ? <FiMicOff className="w-6 h-6" /> : <FiMic className="w-6 h-6" />}
                            </Button>
                            <Button variant="destructive" size="lg" className="rounded-full w-14 h-14" onClick={() => { handleEndVoiceInterview(); setActiveScreen('results') }}>
                              <FiPhoneOff className="w-6 h-6" />
                            </Button>
                          </div>
                          <p className="text-xs text-muted-foreground">{isMuted ? 'Muted - Click to unmute' : 'Listening - Speak your answer'}</p>

                          {voiceError && <p className="text-sm text-red-400 flex items-center justify-center gap-1"><FiAlertTriangle className="w-4 h-4" /> {voiceError}</p>}
                        </div>
                      )}
                    </div>

                    {/* Transcript Panel */}
                    {(isVoiceActive || voiceTranscript.length > 0) && (
                      <div className="w-80 flex-shrink-0">
                        <Card className="bg-card border-border shadow-md">
                          <CardHeader className="pb-2 flex flex-row items-center justify-between">
                            <CardTitle className="text-sm font-serif">Transcript</CardTitle>
                            <Button variant="ghost" size="sm" onClick={() => setShowTranscript(!showTranscript)} className="text-xs h-8 w-8 p-0">
                              {showTranscript ? <FiChevronDown className="w-3 h-3" /> : <FiChevronUp className="w-3 h-3" />}
                            </Button>
                          </CardHeader>
                          {showTranscript && (
                            <CardContent>
                              <ScrollArea className="h-[400px]">
                                <div className="space-y-3 pr-2">
                                  {voiceTranscript.map((entry, i) => (
                                    <div key={i}>
                                      <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-0.5">{entry.role === 'user' ? 'You' : 'Interviewer'}</p>
                                      <p className="text-xs text-foreground leading-relaxed">{entry.text}</p>
                                    </div>
                                  ))}
                                  {voiceTranscript.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">Transcript will appear here...</p>}
                                </div>
                              </ScrollArea>
                            </CardContent>
                          )}
                        </Card>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ============= RESULTS SCREEN ============= */}
              {activeScreen === 'results' && (
                <div className="max-w-4xl mx-auto space-y-8">
                  {!evaluationResult && !isEvaluating && (
                    <Card className="bg-card border-border shadow-md">
                      <CardContent className="p-8 text-center space-y-4">
                        <FiBarChart2 className="w-12 h-12 mx-auto" style={{ color: 'hsl(36 60% 31%)', opacity: 0.5 }} />
                        <div>
                          <p className="text-foreground font-serif font-semibold mb-1">Ready to Evaluate</p>
                          <p className="text-sm text-muted-foreground max-w-md mx-auto">Click below to analyze your interview performance across six key dimensions and receive personalized feedback.</p>
                        </div>
                        <Button onClick={handleEvaluate} disabled={!hasTranscript} className="bg-primary text-primary-foreground font-sans">
                          <FiActivity className="w-4 h-4 mr-2" /> Evaluate Performance
                        </Button>
                        {!hasTranscript && <p className="text-xs text-muted-foreground">Complete an interview first to enable evaluation.</p>}
                        {evalError && <p className="text-sm text-red-400 flex items-center justify-center gap-1"><FiAlertTriangle className="w-4 h-4" /> {evalError}</p>}
                      </CardContent>
                    </Card>
                  )}

                  {isEvaluating && (
                    <Card className="bg-card border-border shadow-md">
                      <CardContent className="p-8 space-y-4">
                        <div className="flex items-center justify-center gap-3">
                          <FiLoader className="w-6 h-6 animate-spin" style={{ color: 'hsl(36 60% 31%)' }} />
                          <p className="text-foreground font-serif font-semibold">Analyzing your interview...</p>
                        </div>
                        <div className="space-y-3">
                          <Skeleton className="h-4 w-full" />
                          <Skeleton className="h-4 w-3/4" />
                          <Skeleton className="h-20 w-full" />
                          <Skeleton className="h-20 w-full" />
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {evaluationResult && (
                    <div className="space-y-6">
                      {/* Overall Score */}
                      <Card className="bg-card border-border shadow-md">
                        <CardContent className="p-8">
                          <div className="flex flex-col md:flex-row items-center gap-8">
                            <ScoreCircle score={evaluationResult.overall_score} tier={evaluationResult.performance_tier} />
                            <div className="flex-1 space-y-3">
                              <h3 className="font-serif text-xl font-bold text-foreground">Overall Performance</h3>
                              <Badge variant="outline" className={`text-sm ${getTierColor(evaluationResult.performance_tier)}`}>{evaluationResult.performance_tier} Tier</Badge>
                              {evaluationResult.overall_feedback && (
                                <div className="mt-3">{renderMarkdown(evaluationResult.overall_feedback)}</div>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Dimension Scores */}
                      <Card className="bg-card border-border shadow-md">
                        <CardHeader>
                          <CardTitle className="font-serif text-lg">Performance Dimensions</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-5">
                          {Array.isArray(evaluationResult.dimensions) && evaluationResult.dimensions.map((dim, i) => (
                            <DimensionBar key={i} name={dim?.dimension_name ?? `Dimension ${i + 1}`} score={dim?.score ?? 0} />
                          ))}
                        </CardContent>
                      </Card>

                      {/* Detailed Feedback Accordion */}
                      {Array.isArray(evaluationResult.dimensions) && evaluationResult.dimensions.length > 0 && (
                        <Card className="bg-card border-border shadow-md">
                          <CardHeader>
                            <CardTitle className="font-serif text-lg">Detailed Feedback</CardTitle>
                          </CardHeader>
                          <CardContent>
                            <Accordion type="single" collapsible>
                              {evaluationResult.dimensions.map((dim, i) => (
                                <AccordionItem key={i} value={`dim-${i}`}>
                                  <AccordionTrigger className="text-sm font-sans">
                                    <div className="flex items-center gap-3">
                                      <span>{dim?.dimension_name ?? `Dimension ${i + 1}`}</span>
                                      <Badge variant="secondary" className="text-xs">{dim?.score ?? 0}/100</Badge>
                                    </div>
                                  </AccordionTrigger>
                                  <AccordionContent>
                                    <div className="space-y-4 pt-2">
                                      {Array.isArray(dim?.observations) && dim.observations.length > 0 && (
                                        <div>
                                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Observations</p>
                                          <ul className="space-y-1">
                                            {dim.observations.map((obs, oi) => (
                                              <li key={oi} className="text-sm text-foreground flex items-start gap-2">
                                                <FiCheck className="w-3 h-3 mt-1 flex-shrink-0" style={{ color: 'hsl(36 60% 31%)' }} />
                                                {obs}
                                              </li>
                                            ))}
                                          </ul>
                                        </div>
                                      )}
                                      {Array.isArray(dim?.improvement_tips) && dim.improvement_tips.length > 0 && (
                                        <div>
                                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Improvement Tips</p>
                                          <ul className="space-y-1">
                                            {dim.improvement_tips.map((tip, ti) => (
                                              <li key={ti} className="text-sm text-foreground flex items-start gap-2">
                                                <FiAlertTriangle className="w-3 h-3 mt-1 flex-shrink-0 text-amber-400" />
                                                {tip}
                                              </li>
                                            ))}
                                          </ul>
                                        </div>
                                      )}
                                    </div>
                                  </AccordionContent>
                                </AccordionItem>
                              ))}
                            </Accordion>
                          </CardContent>
                        </Card>
                      )}

                      {/* Strengths & Improvements */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <Card className="bg-card border-border shadow-md">
                          <CardHeader>
                            <CardTitle className="font-serif text-base flex items-center gap-2">
                              <FiAward className="w-4 h-4" style={{ color: '#22c55e' }} />
                              Key Strengths
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <ul className="space-y-2">
                              {Array.isArray(evaluationResult.key_strengths) && evaluationResult.key_strengths.map((strength, i) => (
                                <li key={i} className="text-sm text-foreground flex items-start gap-2">
                                  <FiCheck className="w-4 h-4 mt-0.5 flex-shrink-0 text-green-400" />
                                  {strength}
                                </li>
                              ))}
                              {(!Array.isArray(evaluationResult.key_strengths) || evaluationResult.key_strengths.length === 0) && (
                                <p className="text-sm text-muted-foreground">No strengths identified.</p>
                              )}
                            </ul>
                          </CardContent>
                        </Card>
                        <Card className="bg-card border-border shadow-md">
                          <CardHeader>
                            <CardTitle className="font-serif text-base flex items-center gap-2">
                              <FiAlertTriangle className="w-4 h-4 text-amber-400" />
                              Priority Improvements
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <ul className="space-y-2">
                              {Array.isArray(evaluationResult.priority_improvements) && evaluationResult.priority_improvements.map((imp, i) => (
                                <li key={i} className="text-sm text-foreground flex items-start gap-2">
                                  <FiAlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0 text-amber-400" />
                                  {imp}
                                </li>
                              ))}
                              {(!Array.isArray(evaluationResult.priority_improvements) || evaluationResult.priority_improvements.length === 0) && (
                                <p className="text-sm text-muted-foreground">No improvements identified.</p>
                              )}
                            </ul>
                          </CardContent>
                        </Card>
                      </div>

                      {/* Practice Again */}
                      <div className="text-center pt-4">
                        <Button onClick={handlePracticeAgain} variant="outline" className="font-sans">
                          <FiPlay className="w-4 h-4 mr-2" /> Practice Again
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ============= HISTORY SCREEN ============= */}
              {activeScreen === 'history' && (
                <div className="max-w-4xl mx-auto space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-lg font-semibold text-foreground">Past Interviews</h3>
                    {interviewHistory.length > 0 && (
                      <Button variant="ghost" size="sm" onClick={handleClearHistory} className="text-xs text-muted-foreground hover:text-red-400">
                        <FiTrash2 className="w-3 h-3 mr-1" /> Clear History
                      </Button>
                    )}
                  </div>

                  {interviewHistory.length === 0 && (
                    <Card className="bg-card border-border shadow-md">
                      <CardContent className="p-8 text-center">
                        <FiClock className="w-12 h-12 mx-auto mb-4" style={{ color: 'hsl(36 60% 31%)', opacity: 0.5 }} />
                        <p className="text-muted-foreground text-sm">No interview history yet. Complete an interview and evaluation to see it here.</p>
                      </CardContent>
                    </Card>
                  )}

                  <div className="space-y-4">
                    {interviewHistory.map((entry) => {
                      const entryScore = typeof entry?.overallScore === 'number' ? entry.overallScore : 0
                      return (
                        <Card key={entry.id} className="bg-card border-border shadow-md">
                          <CardContent className="p-5">
                            <div className="flex items-center justify-between cursor-pointer" onClick={() => setExpandedHistoryId(expandedHistoryId === entry.id ? null : entry.id)}>
                              <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold font-serif" style={{ backgroundColor: getScoreColor(entryScore), color: 'hsl(20 30% 4%)' }}>
                                  {entryScore}
                                </div>
                                <div>
                                  <p className="font-serif font-semibold text-foreground">{entry?.jobRole ?? 'Unknown Role'}</p>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    {entry?.companyName && <span className="text-xs text-muted-foreground">{entry.companyName}</span>}
                                    <Badge variant="outline" className="text-[10px]">{entry?.mode === 'voice' ? 'Voice' : 'Text'}</Badge>
                                    <span className="text-[10px] text-muted-foreground">{entry?.date ? new Date(entry.date).toLocaleDateString() : ''}</span>
                                  </div>
                                </div>
                              </div>
                              {expandedHistoryId === entry.id ? <FiChevronUp className="w-4 h-4 text-muted-foreground" /> : <FiChevronDown className="w-4 h-4 text-muted-foreground" />}
                            </div>

                            {expandedHistoryId === entry.id && (
                              <div className="mt-4 pt-4 border-t border-border space-y-4">
                                {entry?.evaluation && (
                                  <div className="space-y-3">
                                    <div className="flex items-center gap-2">
                                      <Badge variant="outline" className={`text-xs ${getTierColor(entry.evaluation?.performance_tier ?? '')}`}>{entry.evaluation?.performance_tier ?? 'Unknown'} Tier</Badge>
                                      <span className="text-xs text-muted-foreground">Score: {entry.evaluation?.overall_score ?? 0}/100</span>
                                    </div>
                                    {entry.evaluation?.overall_feedback && (
                                      <div className="text-sm text-muted-foreground">{renderMarkdown(entry.evaluation.overall_feedback)}</div>
                                    )}
                                    {Array.isArray(entry.evaluation?.dimensions) && entry.evaluation.dimensions.length > 0 && (
                                      <div className="space-y-2">
                                        {entry.evaluation.dimensions.map((dim, di) => (
                                          <DimensionBar key={di} name={dim?.dimension_name ?? `Dim ${di + 1}`} score={dim?.score ?? 0} />
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                )}
                                {Array.isArray(entry?.transcript) && entry.transcript.length > 0 && (
                                  <div>
                                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Transcript Preview</p>
                                    <div className="max-h-40 overflow-y-auto space-y-1 bg-secondary/50 rounded-lg p-3">
                                      {entry.transcript.slice(0, 6).map((t: any, ti: number) => (
                                        <p key={ti} className="text-xs text-foreground">
                                          <span className="font-medium">{t?.role === 'user' ? 'You' : 'Interviewer'}:</span>{' '}
                                          {String(t?.content ?? t?.text ?? '').slice(0, 150)}
                                          {String(t?.content ?? t?.text ?? '').length > 150 ? '...' : ''}
                                        </p>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

          {/* Agent Activity Panel (collapsible right panel) */}
          {showActivityPanel && (
            <div className="w-80 flex-shrink-0 border-l border-border overflow-hidden">
              <AgentActivityPanel
                isConnected={agentActivity.isConnected}
                events={agentActivity.events}
                thinkingEvents={agentActivity.thinkingEvents}
                lastThinkingMessage={agentActivity.lastThinkingMessage}
                activeAgentId={agentActivity.activeAgentId}
                activeAgentName={agentActivity.activeAgentName}
                isProcessing={agentActivity.isProcessing}
              />
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
