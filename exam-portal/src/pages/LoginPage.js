import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import './LoginPage.css';

export default function LoginPage() {
  const [mode, setMode] = useState('login'); // login | register
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'login') {
        const user = login(form.email, form.password);
        toast.success(`Welcome back, ${user.name}!`);
        navigate(user.role === 'admin' ? '/admin' : '/dashboard');
      } else {
        if (!form.name.trim()) throw new Error('Name is required');
        const user = register(form.name, form.email, form.password);
        toast.success('Account created successfully!');
        navigate('/dashboard');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      {/* Animated background */}
      <div className="login-bg">
        {[...Array(20)].map((_, i) => (
          <div key={i} className="particle" style={{
            left: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 8}s`,
            animationDuration: `${6 + Math.random() * 6}s`,
            width: `${2 + Math.random() * 4}px`,
            height: `${2 + Math.random() * 4}px`,
          }} />
        ))}
      </div>

      <div className="login-container fade-up">
        {/* Left panel */}
        <div className="login-left">
          <div className="logo">
            <div className="logo-icon">⚡</div>
            <span>ExamAI</span>
          </div>
          <h1>AI-Powered<br />Assessment<br />Platform</h1>
          <p>Upload your resume, get personalized questions, and prove your skills with our intelligent exam system.</p>
          
          <div className="features-list">
            {['Resume-based AI questions', 'Anti-cheating detection', 'Instant AI feedback', 'PDF result reports'].map(f => (
              <div key={f} className="feature-item">
                <span className="check">✓</span> {f}
              </div>
            ))}
          </div>

          <div className="demo-creds">
            <div className="demo-title">Demo Accounts</div>
            <div className="demo-row"><span>Admin:</span> admin@exam.com / admin123</div>
            <div className="demo-row"><span>User:</span> alex@exam.com / pass123</div>
          </div>
        </div>

        {/* Right panel */}
        <div className="login-right">
          <div className="auth-tabs">
            <button className={`tab ${mode === 'login' ? 'active' : ''}`} onClick={() => setMode('login')}>Sign In</button>
            <button className={`tab ${mode === 'register' ? 'active' : ''}`} onClick={() => setMode('register')}>Register</button>
          </div>

          <h2>{mode === 'login' ? 'Welcome Back' : 'Create Account'}</h2>
          <p className="auth-sub">{mode === 'login' ? 'Sign in to continue your assessment journey' : 'Join thousands of candidates being assessed by AI'}</p>

          <form onSubmit={handleSubmit} className="auth-form">
            {mode === 'register' && (
              <div className="field">
                <label>Full Name</label>
                <input type="text" placeholder="John Doe" value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
            )}
            <div className="field">
              <label>Email Address</label>
              <input type="email" placeholder="you@example.com" value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div className="field">
              <label>Password</label>
              <input type="password" placeholder="••••••••" value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })} required />
            </div>

            <button type="submit" className="btn btn-primary submit-btn" disabled={loading}>
              {loading ? <><span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> Processing...</> : mode === 'login' ? 'Sign In →' : 'Create Account →'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
