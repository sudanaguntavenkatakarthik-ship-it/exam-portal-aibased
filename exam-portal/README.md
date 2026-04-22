# ⚡ ExamAI – AI-Powered Exam Portal

A full-featured, production-ready AI assessment platform that generates personalized exam questions from candidate resumes using Claude AI.

---

## 🚀 Features

| Feature | Details |
|---|---|
| 🔐 Login / Register | Local auth with role-based access (Admin / User) |
| 📄 Resume Upload | PDF, DOCX, TXT or paste resume text |
| 🤖 AI Resume Analysis | Skill extraction, score breakdown, strengths |
| ⚡ AI Question Generation | 20 personalized MCQ questions from resume |
| ⏱️ Smart Timer | Per-question + total countdown, auto-submit |
| 👤 Face Anti-Cheat | Webcam face presence detection |
| 🚫 Tab-Switch Detection | 3 violations = auto-submit |
| 📊 Dashboard | Stats, charts, exam history |
| 🏆 Leaderboard | Global ranking by best score |
| 🎯 Difficulty Levels | Easy / Medium / Hard questions |
| 🤖 AI Performance Analysis | Hiring recommendation, topic scores, feedback |
| 📄 PDF Report | Download full exam report as PDF |
| 🛡️ Admin Panel | All results, candidates, leaderboard management |

---

## 🛠️ Tech Stack

- **Frontend:** React 18, React Router 6, Recharts, Framer Motion
- **AI:** Anthropic Claude API (claude-sonnet-4-20250514)
- **Webcam:** react-webcam
- **PDF:** jsPDF + jspdf-autotable
- **Storage:** localStorage (no backend needed!)
- **Styling:** Custom CSS with Google Fonts (Syne + JetBrains Mono)

---

## 📦 Quick Start

### Step 1 – Clone & Install
```bash
git clone https://github.com/YOUR_USERNAME/ai-exam-portal.git
cd ai-exam-portal
npm install
```

### Step 2 – Get Free Anthropic API Key
1. Go to **https://console.anthropic.com**
2. Sign up (free account gets $5 credits ≈ 500+ exams)
3. Create an API key

### Step 3 – Configure Environment
```bash
cp .env.example .env
# Edit .env and add your API key:
# REACT_APP_ANTHROPIC_API_KEY=sk-ant-...your-key...
```

### Step 4 – Run Locally
```bash
npm start
# Opens at http://localhost:3000
```

---

## 🔑 Demo Login Credentials

| Role | Email | Password |
|---|---|---|
| Admin | admin@exam.com | admin123 |
| User | alex@exam.com | pass123 |

---

## 🌐 Deployment

### Option A – Vercel (Recommended, Free)
```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel

# Set environment variable in Vercel dashboard:
# REACT_APP_ANTHROPIC_API_KEY = your_key
```
➡️ **Live URL:** https://your-app.vercel.app

### Option B – Netlify (Free)
```bash
# Build the app
npm run build

# Install Netlify CLI
npm install -g netlify-cli

# Deploy
netlify deploy --prod --dir=build
```
Then add `REACT_APP_ANTHROPIC_API_KEY` in Netlify → Site Settings → Environment Variables.

### Option C – GitHub Pages (Free)
```bash
# Add to package.json: "homepage": "https://USERNAME.github.io/ai-exam-portal"
npm install gh-pages --save-dev

# Add to package.json scripts:
# "predeploy": "npm run build"
# "deploy": "gh-pages -d build"

npm run deploy
```

---

## 📁 Project Structure

```
ai-exam-portal/
├── public/
│   └── index.html
├── src/
│   ├── context/
│   │   ├── AuthContext.js       # Login/register/session
│   │   └── ExamContext.js       # Exam state
│   ├── pages/
│   │   ├── LoginPage.js         # Login + Register
│   │   ├── LoginPage.css
│   │   ├── Dashboard.js         # Main hub + upload modal
│   │   ├── Dashboard.css
│   │   ├── ExamPage.js          # Exam + webcam + timer
│   │   ├── ExamPage.css
│   │   ├── ResultPage.js        # Score + AI analysis
│   │   ├── ResultPage.css
│   │   ├── AdminPanel.js        # Admin management
│   │   └── AdminPanel.css
│   ├── utils/
│   │   ├── aiService.js         # Claude API integration
│   │   ├── storage.js           # localStorage helpers
│   │   └── pdfGenerator.js      # PDF report generator
│   ├── App.js                   # Routes + providers
│   ├── App.css                  # Global design system
│   └── index.js                 # React entry point
├── .env.example                 # Environment template
├── .env                         # Your keys (DO NOT COMMIT)
├── .gitignore
└── package.json
```

---

## 🔧 Git Commands (Full Workflow)

```bash
# Initial setup
git init
git add .
git commit -m "feat: initial commit - AI exam portal"

# Connect to GitHub
git remote add origin https://github.com/YOUR_USERNAME/ai-exam-portal.git
git branch -M main
git push -u origin main

# Day-to-day workflow
git add .
git commit -m "feat: add feature description"
git push

# Create feature branch
git checkout -b feature/my-feature
git add .
git commit -m "feat: my new feature"
git push origin feature/my-feature
git checkout main
git merge feature/my-feature

# Undo last commit (keep changes)
git reset --soft HEAD~1

# See status / history
git status
git log --oneline
```

---

## ⚙️ Customization

### Change passing score
In `.env`:
```
REACT_APP_PASS_SCORE=70
```

### Change number of questions
In `Dashboard.js` find:
```js
const questions = await generateQuestions(resumeAnalysis, 20);
```
Change `20` to any number ≥ 20.

### Add more demo users
In `AuthContext.js`, add entries to the `defaultUsers` array.

---

## 🔐 Security Notes

- API key is used in the browser (client-side). For production, proxy calls through a backend.
- All data stored in localStorage (clears on browser clear).
- For production: use Firebase, Supabase, or a Node.js backend.

---

## 🆓 Free Tier Limits

| Service | Free Tier |
|---|---|
| Anthropic Claude | $5 free credits (~500 exam sessions) |
| Vercel | Unlimited hobby deployments |
| Netlify | 100GB bandwidth/month |
| GitHub Pages | Unlimited public repos |

---

## 📧 Support

For issues, open a GitHub issue or contact the maintainer.

**Built with ❤️ using React + Anthropic Claude AI**
