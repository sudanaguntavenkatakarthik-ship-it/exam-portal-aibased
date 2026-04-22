import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { generatePDFReport } from '../utils/pdfGenerator';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import toast from 'react-hot-toast';
import './ResultPage.css';

export default function ResultPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [countdown, setCountdown] = useState(15);

  useEffect(() => {
    const data = sessionStorage.getItem('exam_result');
    if (!data) { navigate('/dashboard'); return; }
    setResult(JSON.parse(data));
  }, [navigate]);

  useEffect(() => {
    if (!result) return;
    const t = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) { navigate('/dashboard'); return 0; }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [result, navigate]);

  const handleDownloadPDF = () => {
    try {
      generatePDFReport({
        userName: user.name,
        resumeAnalysis: result.resumeAnalysis,
        questions: result.questions,
        answers: result.answersArr,
        score: result.score,
        percentage: result.percentage,
        aiAnalysis: result.aiAnalysis,
        date: new Date().toISOString(),
        timeTaken: result.timeTaken
      });
      toast.success('PDF report downloaded!');
    } catch (err) {
      toast.error('PDF error: ' + err.message);
    }
  };

  if (!result) return <div className="loading-page"><div className="spinner" /></div>;

  const { score, percentage, totalQuestions, answersArr, aiAnalysis, questions } = result;
  const passed = percentage >= 60;

  // Prepare chart data
  const topicScores = aiAnalysis?.topicScores || {};
  const radarData = Object.entries(topicScores).map(([key, val]) => ({ topic: key, score: val }));

  const difficultyBreakdown = questions?.reduce((acc, q, i) => {
    const correct = answersArr[i] === q.correctAnswer;
    const d = q.difficulty || 'medium';
    if (!acc[d]) acc[d] = { correct: 0, total: 0 };
    acc[d].total++;
    if (correct) acc[d].correct++;
    return acc;
  }, {});

  const pieData = Object.entries(difficultyBreakdown || {}).map(([name, data]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    value: data.correct,
    total: data.total,
    pct: Math.round((data.correct / data.total) * 100)
  }));

  const COLORS = { Easy: '#10b981', Medium: '#f59e0b', Hard: '#ef4444' };

  const ratingColor = {
    'Excellent': '#10b981',
    'Good': '#00d4ff',
    'Average': '#f59e0b',
    'Needs Improvement': '#ef4444'
  }[aiAnalysis?.overallRating] || '#00d4ff';

  const recColor = {
    'Strong Hire': '#10b981',
    'Hire': '#00d4ff',
    'Maybe': '#f59e0b',
    'No Hire': '#ef4444'
  }[aiAnalysis?.hiringRecommendation] || '#94a3b8';

  return (
    <div className="result-page page">
      <div className="result-header">
        <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>← Dashboard</button>
        <div className="result-logo">⚡ ExamAI — Assessment Complete</div>
        <button className="btn btn-accent" onClick={handleDownloadPDF}>📄 Download PDF</button>
      </div>

      <div className="result-content">
        {/* Score Hero */}
        <div className={`score-hero glass fade-up ${passed ? 'pass' : 'fail'}`}>
          <div className="score-circle">
            <svg viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="54" fill="none" stroke="var(--border)" strokeWidth="8" />
              <circle cx="60" cy="60" r="54" fill="none"
                stroke={passed ? '#10b981' : '#ef4444'}
                strokeWidth="8"
                strokeDasharray={`${(percentage / 100) * 339} 339`}
                strokeLinecap="round"
                transform="rotate(-90 60 60)"
                style={{ transition: 'stroke-dasharray 1.5s ease' }}
              />
            </svg>
            <div className="score-inside">
              <div className="score-pct" style={{ color: passed ? '#10b981' : '#ef4444' }}>{percentage}%</div>
              <div className="score-fraction">{score}/{totalQuestions}</div>
            </div>
          </div>

          <div className="score-info">
            <div className={`pass-badge ${passed ? 'pass' : 'fail'}`}>
              {passed ? '🎉 PASSED' : '❌ FAILED'}
            </div>
            <h1>{user.name}</h1>
            <p className="score-desc">
              You answered {score} out of {totalQuestions} questions correctly
            </p>
            
            {aiAnalysis && (
              <div className="ai-badges">
                <div className="ai-badge" style={{ borderColor: ratingColor, color: ratingColor }}>
                  ⭐ {aiAnalysis.overallRating}
                </div>
                <div className="ai-badge" style={{ borderColor: recColor, color: recColor }}>
                  🤝 {aiAnalysis.hiringRecommendation}
                </div>
              </div>
            )}

            <div className="meta-row">
              <span>⏱ {result.timeTaken}</span>
              <span>📅 {new Date().toLocaleDateString('en-IN')}</span>
              {result.violations?.length > 0 && <span style={{ color: '#ef4444' }}>⚠️ {result.violations.length} violations</span>}
            </div>

            <div className="auto-nav">
              Auto-returning to dashboard in <strong>{countdown}s</strong>
              <div className="countdown-bar"><div className="countdown-fill" style={{ width: `${(countdown / 15) * 100}%` }} /></div>
            </div>
          </div>
        </div>

        <div className="result-grid">
          {/* AI Analysis */}
          {aiAnalysis && (
            <div className="glass analysis-card fade-up">
              <h3>🤖 AI Performance Analysis</h3>
              <p className="analysis-text">{aiAnalysis.detailedFeedback}</p>

              {aiAnalysis.strengths && (
                <div className="analysis-section">
                  <h4>✅ Strengths</h4>
                  {aiAnalysis.strengths.map(s => <div key={s} className="analysis-item strength">• {s}</div>)}
                </div>
              )}

              {aiAnalysis.weaknesses && (
                <div className="analysis-section">
                  <h4>⚠️ Areas to Improve</h4>
                  {aiAnalysis.weaknesses.map(s => <div key={s} className="analysis-item weakness">• {s}</div>)}
                </div>
              )}

              {aiAnalysis.nextSteps && (
                <div className="analysis-section">
                  <h4>🚀 Next Steps</h4>
                  {aiAnalysis.nextSteps.map(s => <div key={s} className="analysis-item">{s}</div>)}
                </div>
              )}
            </div>
          )}

          {/* Charts */}
          <div className="charts-column">
            {radarData.length > 0 && (
              <div className="glass chart-section fade-up">
                <h3>Topic Performance</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="var(--border)" />
                    <PolarAngleAxis dataKey="topic" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                    <PolarRadiusAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 8 }} />
                    <Radar dataKey="score" stroke="#00d4ff" fill="#00d4ff" fillOpacity={0.2} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            )}

            <div className="glass chart-section fade-up">
              <h3>Difficulty Breakdown</h3>
              {pieData.map(item => (
                <div key={item.name} className="diff-row">
                  <div className="diff-label">
                    <span className={`badge badge-${item.name.toLowerCase()}`}>{item.name}</span>
                    <span className="diff-fraction">{item.value}/{item.total}</span>
                  </div>
                  <div className="diff-bar-bg">
                    <div className="diff-bar-fill" style={{ width: `${item.pct}%`, background: COLORS[item.name] }} />
                  </div>
                  <span className="diff-pct">{item.pct}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Question Review */}
        <div className="glass review-card fade-up">
          <h3>📋 Question Review</h3>
          <div className="review-list">
            {questions?.map((q, i) => {
              const correct = answersArr[i] === q.correctAnswer;
              const notAnswered = answersArr[i] === -1;
              return (
                <div key={i} className={`review-item ${correct ? 'correct' : 'wrong'}`}>
                  <div className="review-header">
                    <span className="review-num">{i + 1}</span>
                    <span className={`badge badge-${q.difficulty}`}>{q.difficulty}</span>
                    <span className="review-topic">{q.topic}</span>
                    <span className={`review-result ${correct ? 'c' : 'w'}`}>
                      {correct ? '✓ Correct' : notAnswered ? '— Skipped' : '✗ Wrong'}
                    </span>
                  </div>
                  <p className="review-q">{q.question}</p>
                  {!correct && (
                    <div className="review-answers">
                      {!notAnswered && <div className="your-ans">Your answer: {q.options[answersArr[i]]}</div>}
                      <div className="correct-ans">Correct: {q.options[q.correctAnswer]}</div>
                      {q.explanation && <div className="explanation">💡 {q.explanation}</div>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="result-actions">
          <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>← Return to Dashboard</button>
          <button className="btn btn-accent" onClick={handleDownloadPDF}>📄 Download PDF Report</button>
        </div>
      </div>
    </div>
  );
}
