import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getAllResults, getLeaderboard } from '../utils/storage';
import './AdminPanel.css';

export default function AdminPanel() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [results, setResults] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedResult, setSelectedResult] = useState(null);

  useEffect(() => {
    setResults(getAllResults());
    setLeaderboard(getLeaderboard());
  }, []);

  const totalExams = results.length;
  const avgScore = totalExams ? Math.round(results.reduce((s, r) => s + r.percentage, 0) / totalExams) : 0;
  const passRate = totalExams ? Math.round((results.filter(r => r.percentage >= 60).length / totalExams) * 100) : 0;
  const uniqueUsers = [...new Set(results.map(r => r.userId))].length;

  const tabs = ['overview', 'candidates', 'results', 'leaderboard'];

  return (
    <div className="admin-page page">
      <nav className="admin-nav">
        <div className="nav-logo">⚡ ExamAI Admin</div>
        <div className="tab-nav">
          {tabs.map(t => (
            <button key={t} className={`tab-btn ${activeTab === t ? 'active' : ''}`} onClick={() => setActiveTab(t)}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <button className="btn btn-primary" onClick={() => navigate('/dashboard')} style={{ fontSize: 13, padding: '8px 16px' }}>User View</button>
          <button className="btn btn-danger" onClick={() => { logout(); navigate('/login'); }} style={{ fontSize: 13, padding: '8px 16px' }}>Logout</button>
        </div>
      </nav>

      <div className="admin-content">
        {activeTab === 'overview' && (
          <div className="fade-up">
            <h1>Admin Dashboard</h1>
            <p className="dash-sub">Platform analytics and management</p>
            
            <div className="stats-grid" style={{ marginTop: 24 }}>
              {[
                { label: 'Total Exams', value: totalExams, icon: '📊', color: '#00d4ff' },
                { label: 'Unique Candidates', value: uniqueUsers, icon: '👥', color: '#7c3aed' },
                { label: 'Avg Score', value: `${avgScore}%`, icon: '🎯', color: '#f59e0b' },
                { label: 'Pass Rate', value: `${passRate}%`, icon: '✅', color: '#10b981' },
              ].map(s => (
                <div key={s.label} className="stat-card glass">
                  <div className="stat-icon" style={{ color: s.color }}>{s.icon}</div>
                  <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
                  <div className="stat-label">{s.label}</div>
                </div>
              ))}
            </div>

            <div className="glass" style={{ padding: 24, marginTop: 24 }}>
              <h3 style={{ marginBottom: 16, fontWeight: 700, textTransform: 'uppercase', fontSize: 14, letterSpacing: '0.5px' }}>Recent Activity</h3>
              <table className="admin-table">
                <thead>
                  <tr><th>Candidate</th><th>Score</th><th>Rating</th><th>Date</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {results.slice(0, 10).map(r => (
                    <tr key={r.id} style={{ cursor: 'pointer' }} onClick={() => { setSelectedResult(r); setActiveTab('results'); }}>
                      <td>{r.userName}</td>
                      <td className="mono" style={{ color: r.percentage >= 80 ? '#10b981' : r.percentage >= 60 ? '#f59e0b' : '#ef4444', fontWeight: 800 }}>{r.percentage}%</td>
                      <td>{r.aiRating || 'N/A'}</td>
                      <td className="mono">{new Date(r.date).toLocaleDateString('en-IN')}</td>
                      <td><span className={`badge ${r.percentage >= 60 ? 'badge-easy' : 'badge-hard'}`}>{r.percentage >= 60 ? 'PASS' : 'FAIL'}</span></td>
                    </tr>
                  ))}
                  {results.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text3)', padding: 32 }}>No exam data yet</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'leaderboard' && (
          <div className="fade-up">
            <h1>🏆 Global Leaderboard</h1>
            <div className="glass" style={{ padding: 24, marginTop: 24 }}>
              <table className="admin-table">
                <thead>
                  <tr><th>Rank</th><th>Candidate</th><th>Best Score</th><th>Avg Score</th><th>Total Exams</th><th>Last Exam</th></tr>
                </thead>
                <tbody>
                  {leaderboard.map((entry, i) => (
                    <tr key={entry.userId}>
                      <td style={{ fontWeight: 800 }}>{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}</td>
                      <td style={{ fontWeight: 600 }}>{entry.userName}</td>
                      <td className="mono" style={{ color: '#10b981', fontWeight: 800 }}>{entry.bestScore}%</td>
                      <td className="mono">{entry.avgScore}%</td>
                      <td className="mono">{entry.totalExams}</td>
                      <td className="mono">{new Date(entry.lastExam).toLocaleDateString('en-IN')}</td>
                    </tr>
                  ))}
                  {leaderboard.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text3)', padding: 32 }}>No candidates yet</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'results' && (
          <div className="fade-up">
            <h1>All Exam Results</h1>
            <div className="glass" style={{ padding: 24, marginTop: 24 }}>
              <table className="admin-table">
                <thead>
                  <tr><th>Candidate</th><th>Score</th><th>Questions</th><th>Rating</th><th>Recommendation</th><th>Violations</th><th>Date</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {results.map(r => (
                    <tr key={r.id}>
                      <td style={{ fontWeight: 600 }}>{r.userName}</td>
                      <td className="mono" style={{ fontWeight: 800, color: r.percentage >= 80 ? '#10b981' : r.percentage >= 60 ? '#f59e0b' : '#ef4444' }}>{r.percentage}%</td>
                      <td className="mono">{r.score}/{r.totalQuestions}</td>
                      <td>{r.aiAnalysis?.overallRating || r.aiRating || 'N/A'}</td>
                      <td style={{ color: r.aiAnalysis?.hiringRecommendation === 'Strong Hire' ? '#10b981' : r.aiAnalysis?.hiringRecommendation === 'No Hire' ? '#ef4444' : 'inherit' }}>
                        {r.aiAnalysis?.hiringRecommendation || 'N/A'}
                      </td>
                      <td className="mono" style={{ color: r.violations?.length > 0 ? '#ef4444' : '#10b981' }}>{r.violations?.length || 0}</td>
                      <td className="mono">{new Date(r.date).toLocaleDateString('en-IN')}</td>
                      <td><span className={`badge ${r.percentage >= 60 ? 'badge-easy' : 'badge-hard'}`}>{r.percentage >= 60 ? 'PASS' : 'FAIL'}</span></td>
                    </tr>
                  ))}
                  {results.length === 0 && <tr><td colSpan={8} style={{ textAlign: 'center', color: 'var(--text3)', padding: 32 }}>No results yet</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'candidates' && (
          <div className="fade-up">
            <h1>Candidates Overview</h1>
            <div className="glass" style={{ padding: 24, marginTop: 24 }}>
              <table className="admin-table">
                <thead>
                  <tr><th>Candidate</th><th>Total Exams</th><th>Best Score</th><th>Avg Score</th><th>Pass Rate</th></tr>
                </thead>
                <tbody>
                  {leaderboard.map(entry => (
                    <tr key={entry.userId}>
                      <td style={{ fontWeight: 600 }}>{entry.userName}</td>
                      <td className="mono">{entry.totalExams}</td>
                      <td className="mono" style={{ color: '#10b981', fontWeight: 700 }}>{entry.bestScore}%</td>
                      <td className="mono">{entry.avgScore}%</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ flex: 1, height: 6, background: 'var(--bg2)', borderRadius: 3, overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${entry.avgScore}%`, background: entry.avgScore >= 60 ? '#10b981' : '#ef4444', borderRadius: 3 }} />
                          </div>
                          <span className="mono" style={{ fontSize: 12 }}>{entry.avgScore}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {leaderboard.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text3)', padding: 32 }}>No candidates yet</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
