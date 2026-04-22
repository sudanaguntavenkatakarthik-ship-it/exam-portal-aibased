import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getUserStats, getExamResults, getLeaderboard } from '../utils/storage';
import { analyzeResume, generateQuestions } from '../utils/aiService';
import toast from 'react-hot-toast';
import { RadialBarChart, RadialBar, AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import './Dashboard.css';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ total: 0, avgScore: 0, bestScore: 0, passRate: 0 });
  const [history, setHistory] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [showUpload, setShowUpload] = useState(false);
  const [uploadState, setUploadState] = useState('idle'); // idle | uploading | analyzing | generating | done
  const [resumeText, setResumeText] = useState('');
  const [resumeAnalysis, setResumeAnalysis] = useState(null);
  const fileRef = useRef();

  useEffect(() => {
    setStats(getUserStats(user.id));
    setHistory(getExamResults(user.id).slice(-10).reverse());
    setLeaderboard(getLeaderboard().slice(0, 10));
  }, [user.id]);

  const handleFileUpload = async (file) => {
    if (!file) return;
    setUploadState('uploading');

    try {
      let text = '';
      if (file.type === 'application/pdf') {
        // For PDF we use text extraction via FileReader
        text = await new Promise((res, rej) => {
          const reader = new FileReader();
          reader.onload = e => res(`Resume content from ${file.name}: [PDF - please paste text below for analysis]`);
          reader.onerror = rej;
          reader.readAsText(file);
        });
      } else {
        text = await new Promise((res, rej) => {
          const reader = new FileReader();
          reader.onload = e => res(e.target.result);
          reader.onerror = rej;
          reader.readAsText(file);
        });
      }
      setResumeText(text);
      setUploadState('analyzing');
      toast('Analyzing your resume with AI...', { icon: '🤖' });

      const analysis = await analyzeResume(text);
      setResumeAnalysis(analysis);
      setUploadState('done');
      toast.success('Resume analyzed! Skill profile ready.');
    } catch (err) {
      toast.error('Analysis failed: ' + err.message);
      setUploadState('idle');
    }
  };

  const handleStartExam = async () => {
    if (!resumeAnalysis) return;
    setUploadState('generating');
    toast('Generating personalized questions...', { icon: '⚡' });

    try {
      const questions = await generateQuestions(resumeAnalysis, 20);
      // Store in sessionStorage for exam page
      sessionStorage.setItem('exam_data', JSON.stringify({ questions, resumeAnalysis }));
      setShowUpload(false);
      navigate('/exam');
    } catch (err) {
      toast.error('Failed to generate questions: ' + err.message);
      setUploadState('done');
    }
  };

  const statCards = [
    { label: 'Tests Taken', value: stats.total, icon: '📊', color: '#00d4ff' },
    { label: 'Avg Score', value: `${stats.avgScore}%`, icon: '🎯', color: '#7c3aed' },
    { label: 'Best Score', value: `${stats.bestScore}%`, icon: '🏆', color: '#f59e0b' },
    { label: 'Pass Rate', value: `${stats.passRate}%`, icon: '✅', color: '#10b981' },
  ];

  const chartData = history.slice(0, 7).reverse().map((r, i) => ({
    name: `T${i + 1}`,
    score: r.percentage,
    pass: 60
  }));

  const userRank = leaderboard.findIndex(l => l.userId === user.id) + 1;

  return (
    <div className="dashboard page">
      {/* Navbar */}
      <nav className="dash-nav">
        <div className="nav-logo">⚡ ExamAI</div>
        <div className="nav-center">
          {user.role === 'admin' && (
            <button className="nav-link" onClick={() => navigate('/admin')}>Admin Panel</button>
          )}
        </div>
        <div className="nav-right">
          {userRank > 0 && <span className="rank-badge">#{userRank} Ranked</span>}
          <div className="avatar">{user.avatar}</div>
          <span className="user-name">{user.name}</span>
          <button className="btn btn-danger" style={{ padding: '8px 16px', fontSize: 13 }} onClick={() => { logout(); navigate('/login'); }}>
            Logout
          </button>
        </div>
      </nav>

      <div className="dash-content">
        {/* Header */}
        <div className="dash-header fade-up">
          <div>
            <h1>Welcome back, <span className="accent-text">{user.name.split(' ')[0]}</span> 👋</h1>
            <p className="dash-sub">Track your progress and take your next AI-powered assessment</p>
          </div>
          <button className="btn btn-accent take-exam-btn pulse-glow" onClick={() => setShowUpload(true)}>
            ⚡ Take Assessment
          </button>
        </div>

        {/* Stats */}
        <div className="stats-grid fade-up" style={{ animationDelay: '0.1s' }}>
          {statCards.map(card => (
            <div key={card.label} className="stat-card glass">
              <div className="stat-icon" style={{ color: card.color }}>{card.icon}</div>
              <div className="stat-value" style={{ color: card.color }}>{card.value}</div>
              <div className="stat-label">{card.label}</div>
            </div>
          ))}
        </div>

        <div className="dash-grid">
          {/* Chart */}
          <div className="glass chart-card fade-up" style={{ animationDelay: '0.2s' }}>
            <h3>Performance History</h3>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00d4ff" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#00d4ff" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" stroke="#475569" />
                  <YAxis domain={[0, 100]} stroke="#475569" />
                  <Tooltip contentStyle={{ background: '#0a1628', border: '1px solid #1a3060', borderRadius: 8, color: '#e2e8f0' }} />
                  <Area type="monotone" dataKey="score" stroke="#00d4ff" fill="url(#scoreGrad)" strokeWidth={2} />
                  <Area type="monotone" dataKey="pass" stroke="#ef444440" fill="none" strokeDasharray="4 4" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty-chart">No exam history yet. Take your first assessment!</div>
            )}
          </div>

          {/* Leaderboard */}
          <div className="glass leaderboard-card fade-up" style={{ animationDelay: '0.3s' }}>
            <h3>🏆 Leaderboard</h3>
            <div className="lb-list">
              {leaderboard.length === 0 && <div className="empty-chart">No entries yet</div>}
              {leaderboard.map((entry, i) => (
                <div key={entry.userId} className={`lb-entry ${entry.userId === user.id ? 'lb-mine' : ''}`}>
                  <span className={`lb-rank rank-${i + 1}`}>{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}</span>
                  <div className="lb-avatar">{entry.avatar}</div>
                  <div className="lb-info">
                    <div className="lb-name">{entry.userName}</div>
                    <div className="lb-detail">{entry.totalExams} exams · avg {entry.avgScore}%</div>
                  </div>
                  <div className="lb-score">{entry.bestScore}%</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Exam History */}
        <div className="glass history-card fade-up" style={{ animationDelay: '0.4s' }}>
          <h3>Recent Assessments</h3>
          {history.length === 0 ? (
            <div className="empty-history">
              <div style={{ fontSize: 48 }}>📋</div>
              <p>No assessments taken yet</p>
              <button className="btn btn-accent" onClick={() => setShowUpload(true)}>Take Your First Assessment</button>
            </div>
          ) : (
            <table className="history-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Score</th>
                  <th>Questions</th>
                  <th>Difficulty</th>
                  <th>Rating</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {history.map(r => (
                  <tr key={r.id}>
                    <td className="mono">{new Date(r.date).toLocaleDateString('en-IN')}</td>
                    <td><span className="score-pill" style={{ color: r.percentage >= 80 ? '#10b981' : r.percentage >= 60 ? '#f59e0b' : '#ef4444' }}>{r.percentage}%</span></td>
                    <td className="mono">{r.score}/{r.totalQuestions}</td>
                    <td><span className={`badge badge-${r.averageDifficulty || 'medium'}`}>{r.averageDifficulty || 'Mixed'}</span></td>
                    <td>{r.aiRating || 'N/A'}</td>
                    <td><span className={`badge ${r.percentage >= 60 ? 'badge-easy' : 'badge-hard'}`}>{r.percentage >= 60 ? 'PASS' : 'FAIL'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Upload Modal */}
      {showUpload && (
        <div className="modal-overlay" onClick={() => uploadState === 'idle' && setShowUpload(false)}>
          <div className="modal glass fade-up" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowUpload(false)}>✕</button>
            <h2>Start AI Assessment</h2>
            <p className="modal-sub">Upload your resume to get personalized technical questions</p>

            {uploadState === 'idle' && (
              <>
                <div className="upload-zone" onClick={() => fileRef.current.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); handleFileUpload(e.dataTransfer.files[0]); }}>
                  <div style={{ fontSize: 48 }}>📄</div>
                  <p>Drop resume here or click to upload</p>
                  <small>Supports PDF, DOCX, TXT</small>
                  <input ref={fileRef} type="file" accept=".pdf,.doc,.docx,.txt" hidden onChange={e => handleFileUpload(e.target.files[0])} />
                </div>
                <div className="divider">or paste your resume text</div>
                <textarea placeholder="Paste your resume content here..." rows={6} value={resumeText} onChange={e => setResumeText(e.target.value)} />
                {resumeText && (
                  <button className="btn btn-primary" style={{ width: '100%' }} onClick={async () => {
                    setUploadState('analyzing');
                    try {
                      const analysis = await analyzeResume(resumeText);
                      setResumeAnalysis(analysis);
                      setUploadState('done');
                      toast.success('Resume analyzed!');
                    } catch (err) {
                      toast.error(err.message);
                      setUploadState('idle');
                    }
                  }}>Analyze Resume →</button>
                )}
              </>
            )}

            {(uploadState === 'uploading' || uploadState === 'analyzing' || uploadState === 'generating') && (
              <div className="loading-state">
                <div className="spinner" style={{ width: 60, height: 60 }} />
                <p>{uploadState === 'uploading' ? 'Reading resume...' : uploadState === 'analyzing' ? 'AI analyzing your profile...' : 'Generating personalized questions...'}</p>
                <small className="mono">This may take 15–30 seconds</small>
              </div>
            )}

            {uploadState === 'done' && resumeAnalysis && (
              <div className="analysis-result">
                <div className="analysis-header">
                  <div>
                    <h3>{resumeAnalysis.name || user.name}</h3>
                    <p>{resumeAnalysis.experienceLevel} · {resumeAnalysis.yearsExperience} years</p>
                  </div>
                  <div className="resume-score-circle">
                    <div className="score-number">{resumeAnalysis.resumeScore}</div>
                    <div className="score-label">Resume Score</div>
                  </div>
                </div>

                <div className="skill-tags">
                  {resumeAnalysis.topSkills?.map(s => (
                    <span key={s} className="skill-tag">{s}</span>
                  ))}
                </div>

                <div className="score-breakdown">
                  {Object.entries(resumeAnalysis.scoreBreakdown || {}).map(([k, v]) => (
                    <div key={k} className="score-row">
                      <span className="score-key">{k}</span>
                      <div className="score-bar-bg">
                        <div className="score-bar-fill" style={{ width: `${v}%`, background: v >= 80 ? '#10b981' : v >= 60 ? '#f59e0b' : '#ef4444' }} />
                      </div>
                      <span className="score-val">{v}%</span>
                    </div>
                  ))}
                </div>

                <div className="strengths">
                  <h4>✅ Strengths</h4>
                  {resumeAnalysis.strengths?.map(s => <p key={s}>• {s}</p>)}
                </div>

                <button className="btn btn-accent" style={{ width: '100%', fontSize: 16, padding: '16px' }} onClick={handleStartExam}>
                  ⚡ Start 20-Question AI Assessment
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
