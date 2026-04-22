import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { saveExamResult } from '../utils/storage';
import { analyzeExamPerformance } from '../utils/aiService';
import Webcam from 'react-webcam';
import toast from 'react-hot-toast';
import './ExamPage.css';

export default function ExamPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const webcamRef = useRef(null);
  
  const [examData, setExamData] = useState(null);
  const [answers, setAnswers] = useState({});
  const [currentQ, setCurrentQ] = useState(0);
  const [questionTimeLeft, setQuestionTimeLeft] = useState(0);
  const [totalTimeLeft, setTotalTimeLeft] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [violations, setViolations] = useState([]);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [faceDetected, setFaceDetected] = useState(true);
  const [showWarning, setShowWarning] = useState(false);
  const [warningMsg, setWarningMsg] = useState('');
  const [phase, setPhase] = useState('intro'); // intro | exam | submitting
  const totalTimeRef = useRef(0);
  const startTimeRef = useRef(null);

  useEffect(() => {
    const data = sessionStorage.getItem('exam_data');
    if (!data) { navigate('/dashboard'); return; }
    const parsed = JSON.parse(data);
    setExamData(parsed);
    const totalTime = parsed.questions.reduce((s, q) => s + (q.timeLimit || 60), 0);
    setTotalTimeLeft(totalTime);
    totalTimeRef.current = totalTime;
  }, [navigate]);

  // Tab switch detection
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && phase === 'exam') {
        setTabSwitchCount(c => {
          const newCount = c + 1;
          addViolation(`Tab switch detected (${newCount})`);
          triggerWarning(`⚠️ Tab switch detected! ${3 - newCount} warnings remaining.`);
          if (newCount >= 3) handleSubmit(true);
          return newCount;
        });
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [phase]);

  // Right click / copy prevention
  useEffect(() => {
    if (phase !== 'exam') return;
    const prevent = e => e.preventDefault();
    document.addEventListener('contextmenu', prevent);
    document.addEventListener('copy', prevent);
    document.addEventListener('paste', prevent);
    return () => {
      document.removeEventListener('contextmenu', prevent);
      document.removeEventListener('copy', prevent);
      document.removeEventListener('paste', prevent);
    };
  }, [phase]);

  // Question timer
  useEffect(() => {
    if (phase !== 'exam' || !examData) return;
    const q = examData.questions[currentQ];
    setQuestionTimeLeft(q.timeLimit || 60);
  }, [currentQ, phase, examData]);

  useEffect(() => {
    if (phase !== 'exam') return;
    const t = setInterval(() => {
      setQuestionTimeLeft(prev => {
        if (prev <= 1) {
          // Auto advance
          if (examData && currentQ < examData.questions.length - 1) {
            setCurrentQ(c => c + 1);
          } else {
            handleSubmit(false);
          }
          return 0;
        }
        return prev - 1;
      });
      setTotalTimeLeft(prev => {
        if (prev <= 1) {
          handleSubmit(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [phase, currentQ, examData]);

  // Face detection simulation (every 5 seconds check webcam)
  useEffect(() => {
    if (phase !== 'exam') return;
    const interval = setInterval(() => {
      // Simulate face detection (in production, use TensorFlow.js face detection)
      const hasVideo = webcamRef.current?.video?.readyState === 4;
      if (hasVideo) {
        // Random simulation: 95% of the time face is detected
        const detected = Math.random() > 0.05;
        setFaceDetected(detected);
        if (!detected) {
          addViolation('Face not detected');
          triggerWarning('👤 Face not detected! Please stay in frame.');
        }
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [phase]);

  const addViolation = (msg) => {
    setViolations(v => [...v, { msg, time: new Date().toISOString() }]);
  };

  const triggerWarning = (msg) => {
    setWarningMsg(msg);
    setShowWarning(true);
    setTimeout(() => setShowWarning(false), 3000);
  };

  const handleAnswer = (answerIndex) => {
    setAnswers(prev => ({ ...prev, [currentQ]: answerIndex }));
  };

  const handleSubmit = useCallback(async (forced = false) => {
    if (submitted || submitting) return;
    setSubmitted(true);
    setSubmitting(true);
    setPhase('submitting');

    const questions = examData.questions;
    const answersArr = questions.map((_, i) => answers[i] ?? -1);
    const score = answersArr.filter((a, i) => a === questions[i].correctAnswer).length;
    const percentage = Math.round((score / questions.length) * 100);
    const timeTaken = new Date(Date.now() - startTimeRef.current);
    const timeStr = `${String(Math.floor((Date.now() - startTimeRef.current) / 60000)).padStart(2, '0')}:${String(Math.floor((Date.now() - startTimeRef.current) / 1000) % 60).padStart(2, '0')}`;

    toast('Analyzing performance with AI...', { icon: '🤖' });

    try {
      const aiAnalysis = await analyzeExamPerformance(questions, answersArr, examData.resumeAnalysis);
      
      const result = {
        score, percentage,
        totalQuestions: questions.length,
        answersArr,
        aiAnalysis,
        aiRating: aiAnalysis.overallRating,
        averageDifficulty: 'medium',
        violations,
        timeTaken: timeStr,
        forced,
        resumeAnalysis: examData.resumeAnalysis,
        questions
      };

      const savedResult = saveExamResult(user.id, user.name, result);
      sessionStorage.setItem('exam_result', JSON.stringify({ ...result, id: savedResult.id }));
      sessionStorage.removeItem('exam_data');
      
      setTimeout(() => navigate('/result'), 1500);
    } catch (err) {
      toast.error('Submission error, saving locally...');
      const result = { score, percentage, totalQuestions: questions.length, answersArr, timeTaken: timeStr, questions, resumeAnalysis: examData.resumeAnalysis };
      sessionStorage.setItem('exam_result', JSON.stringify(result));
      setTimeout(() => navigate('/result'), 1000);
    }
  }, [answers, examData, user, violations, submitted, submitting, navigate]);

  const startExam = () => {
    setPhase('exam');
    startTimeRef.current = Date.now();
  };

  if (!examData) return <div className="loading-page"><div className="spinner" /></div>;

  const questions = examData.questions;
  const question = questions[currentQ];
  const progress = ((currentQ + 1) / questions.length) * 100;
  const answered = Object.keys(answers).length;

  const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  const timerDanger = questionTimeLeft <= 15;
  const totalTimeDanger = totalTimeLeft <= 120;

  // INTRO PHASE
  if (phase === 'intro') {
    return (
      <div className="exam-page page">
        <div className="intro-container glass fade-up">
          <h1>⚡ Assessment Starting</h1>
          <p className="intro-sub">Please read the instructions carefully before proceeding</p>
          
          <div className="instructions-grid">
            {[
              { icon: '📷', title: 'Camera Required', desc: 'Keep your face visible throughout the exam' },
              { icon: '🚫', title: 'No Tab Switching', desc: '3 tab switches will auto-submit your exam' },
              { icon: '⏱️', title: 'Per-Question Timer', desc: 'Each question has its own time limit' },
              { icon: '🤖', title: 'AI Questions', desc: `${questions.length} personalized questions await you` },
            ].map(item => (
              <div key={item.title} className="instruction-card">
                <div className="inst-icon">{item.icon}</div>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="exam-meta">
            <div className="meta-item"><span>Questions</span><strong>{questions.length}</strong></div>
            <div className="meta-item"><span>Total Time</span><strong>{formatTime(totalTimeLeft)}</strong></div>
            <div className="meta-item"><span>Passing Score</span><strong>60%</strong></div>
          </div>

          <button className="btn btn-accent" style={{ width: '100%', padding: '16px', fontSize: 16 }} onClick={startExam}>
            Begin Assessment →
          </button>
        </div>
      </div>
    );
  }

  // SUBMITTING PHASE
  if (phase === 'submitting') {
    return (
      <div className="exam-page page">
        <div className="submitting-container">
          <div className="spinner" style={{ width: 80, height: 80 }} />
          <h2>Analyzing Your Performance</h2>
          <p className="mono">AI is evaluating your answers...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="exam-page page">
      {/* Warning Banner */}
      {showWarning && (
        <div className="warning-banner">{warningMsg}</div>
      )}

      {/* Header */}
      <div className="exam-header">
        <div className="exam-logo">⚡ ExamAI</div>
        
        <div className="exam-progress-bar">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>

        <div className="exam-timers">
          <div className={`timer-box ${timerDanger ? 'danger' : ''}`}>
            <span className="timer-label">This Q</span>
            <span className="timer-val">{formatTime(questionTimeLeft)}</span>
          </div>
          <div className={`timer-box total ${totalTimeDanger ? 'danger' : ''}`}>
            <span className="timer-label">Total</span>
            <span className="timer-val">{formatTime(totalTimeLeft)}</span>
          </div>
        </div>
      </div>

      <div className="exam-body">
        {/* Sidebar */}
        <div className="exam-sidebar">
          {/* Webcam */}
          <div className="webcam-container">
            <Webcam ref={webcamRef} audio={false} width={200} height={150}
              style={{ borderRadius: 8, width: '100%', objectFit: 'cover' }}
              onUserMediaError={() => toast.error('Camera access denied')} />
            <div className={`face-indicator ${faceDetected ? 'ok' : 'error'}`}>
              {faceDetected ? '✓ Face detected' : '✗ Face not detected'}
            </div>
          </div>

          {/* Stats */}
          <div className="sidebar-stats">
            <div className="sstat"><span>Question</span><strong>{currentQ + 1}/{questions.length}</strong></div>
            <div className="sstat"><span>Answered</span><strong>{answered}</strong></div>
            <div className="sstat"><span>Remaining</span><strong>{questions.length - answered}</strong></div>
            <div className="sstat"><span>Violations</span><strong style={{ color: violations.length > 0 ? '#ef4444' : '#10b981' }}>{violations.length}</strong></div>
          </div>

          {/* Question map */}
          <div className="q-map">
            {questions.map((_, i) => (
              <button
                key={i}
                className={`q-dot ${i === currentQ ? 'current' : ''} ${answers[i] !== undefined ? 'answered' : ''}`}
                onClick={() => setCurrentQ(i)}
              >{i + 1}</button>
            ))}
          </div>

          <button className="btn btn-danger" style={{ width: '100%', marginTop: 'auto' }}
            onClick={() => { if (window.confirm('Submit exam?')) handleSubmit(false); }}>
            Submit Exam
          </button>
        </div>

        {/* Main question area */}
        <div className="question-area">
          <div className="q-header">
            <div className="q-meta">
              <span className={`badge badge-${question.difficulty}`}>{question.difficulty}</span>
              <span className="q-topic">{question.topic}</span>
              <span className="q-number">Q{currentQ + 1} of {questions.length}</span>
            </div>
            <div className={`q-timer-ring ${timerDanger ? 'danger' : ''}`}>
              <svg viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="16" fill="none" stroke="var(--border)" strokeWidth="2" />
                <circle cx="18" cy="18" r="16" fill="none"
                  stroke={timerDanger ? '#ef4444' : '#00d4ff'}
                  strokeWidth="2"
                  strokeDasharray={`${(questionTimeLeft / (question.timeLimit || 60)) * 100} 100`}
                  strokeLinecap="round"
                  transform="rotate(-90 18 18)" />
              </svg>
              <span>{questionTimeLeft}s</span>
            </div>
          </div>

          <div className="question-text">{question.question}</div>

          <div className="options-grid">
            {question.options.map((opt, i) => (
              <button
                key={i}
                className={`option-btn ${answers[currentQ] === i ? 'selected' : ''}`}
                onClick={() => handleAnswer(i)}
              >
                <span className="option-letter">{String.fromCharCode(65 + i)}</span>
                <span className="option-text">{opt}</span>
                {answers[currentQ] === i && <span className="option-check">✓</span>}
              </button>
            ))}
          </div>

          <div className="q-nav">
            <button className="btn btn-primary" disabled={currentQ === 0} onClick={() => setCurrentQ(c => c - 1)}>← Previous</button>
            <div className="q-progress-text">{answered} of {questions.length} answered</div>
            {currentQ < questions.length - 1 ? (
              <button className="btn btn-accent" onClick={() => setCurrentQ(c => c + 1)}>Next →</button>
            ) : (
              <button className="btn btn-danger" onClick={() => { if (window.confirm('Submit exam now?')) handleSubmit(false); }}>
                Submit ✓
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
