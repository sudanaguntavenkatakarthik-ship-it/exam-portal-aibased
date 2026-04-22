// AI Service - Uses Groq API (FREE - No credit card, works in India)
// Get your free key at: https://console.groq.com
// Free limit: 14,400 requests/day - No card needed

const GROQ_API = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = 'llama-3.3-70b-versatile'; // Best free model on Groq

async function callGroq(prompt, systemPrompt = '') {
  const apiKey = process.env.REACT_APP_GROQ_API_KEY;
  if (!apiKey || apiKey === 'your_groq_api_key_here') {
    throw new Error(
      'Groq API key not set. Add REACT_APP_GROQ_API_KEY to your .env file.\n' +
      'Get your FREE key at: https://console.groq.com (no credit card needed!)'
    );
  }

  const messages = [];
  if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
  messages.push({ role: 'user', content: prompt });

  const response = await fetch(GROQ_API, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      max_tokens: 4096,
      temperature: 0.7,
    })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || `Groq API error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

export async function analyzeResume(resumeText) {
  const system = 'You are an expert resume analyzer. Always respond with valid JSON only. No markdown, no backticks, no explanation - just the raw JSON object.';

  const prompt = `Analyze this resume. Return ONLY this JSON (no markdown, no backticks):
{
  "name": "candidate full name",
  "topSkills": ["skill1","skill2","skill3","skill4","skill5"],
  "experienceLevel": "Junior",
  "yearsExperience": 2,
  "domains": ["Web Development","Backend"],
  "resumeScore": 75,
  "scoreBreakdown": {"skills":80,"experience":70,"education":75,"presentation":75},
  "strengths": ["strength 1","strength 2","strength 3"],
  "improvements": ["area to improve 1","area to improve 2"],
  "summary": "2-3 sentence summary of the candidate"
}

Resume text:
${resumeText.slice(0, 3500)}`;

  const raw = await callGroq(prompt, system);
  const clean = raw.replace(/```json|```/g, '').trim();
  try {
    return JSON.parse(clean);
  } catch (e) {
    // Try to extract JSON if there's extra text
    const match = clean.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
    throw new Error('Failed to parse resume analysis. Please try again.');
  }
}

export async function generateQuestions(resumeAnalysis, count = 20) {
  const system = 'You are an expert technical interviewer. Always respond with a valid JSON array only. No markdown, no backticks, no explanation - just the raw JSON array starting with [ and ending with ].';

  const prompt = `Generate exactly ${count} multiple-choice technical interview questions for this candidate.

Candidate:
- Skills: ${resumeAnalysis.topSkills.join(', ')}
- Level: ${resumeAnalysis.experienceLevel} with ${resumeAnalysis.yearsExperience} years experience
- Domains: ${(resumeAnalysis.domains || []).join(', ')}

Return ONLY a JSON array (no markdown, no backticks) of exactly ${count} objects:
[
  {
    "id": 1,
    "question": "Clear practical question here?",
    "options": ["Correct answer", "Wrong option B", "Wrong option C", "Wrong option D"],
    "correctAnswer": 0,
    "explanation": "Why option A is correct",
    "difficulty": "easy",
    "topic": "React",
    "timeLimit": 45
  }
]

IMPORTANT RULES:
- Exactly ${count} questions total
- Each must have exactly 4 options
- correctAnswer is the 0-based index of the correct option
- Difficulty mix: ${Math.round(count*0.3)} easy, ${Math.round(count*0.5)} medium, ${Math.round(count*0.2)} hard
- timeLimit: easy=45, medium=75, hard=120
- Cover ALL listed skills proportionally
- Mix conceptual and practical/scenario questions`;

  const raw = await callGroq(prompt, system);
  const clean = raw.replace(/```json|```/g, '').trim();
  
  try {
    // Try direct parse first
    const questions = JSON.parse(clean);
    if (Array.isArray(questions) && questions.length >= 15) return questions;
    throw new Error('Too few questions');
  } catch {
    // Try extracting array from response
    const match = clean.match(/\[[\s\S]*\]/);
    if (match) {
      const questions = JSON.parse(match[0]);
      if (Array.isArray(questions) && questions.length >= 15) return questions;
    }
    throw new Error('Failed to generate questions. Please try again.');
  }
}

export async function analyzeExamPerformance(questions, answers, resumeAnalysis) {
  const correct = answers.filter((a, i) => a === questions[i].correctAnswer).length;
  const percentage = Math.round((correct / questions.length) * 100);

  const topicMap = {};
  questions.forEach((q, i) => {
    if (!topicMap[q.topic]) topicMap[q.topic] = { correct: 0, total: 0 };
    topicMap[q.topic].total++;
    if (answers[i] === q.correctAnswer) topicMap[q.topic].correct++;
  });
  const topicScores = {};
  Object.entries(topicMap).forEach(([t, d]) => {
    topicScores[t] = Math.round((d.correct / d.total) * 100);
  });

  const system = 'You are an expert talent assessor. Respond with valid JSON only. No markdown, no backticks.';

  const prompt = `Candidate scored ${correct}/${questions.length} (${percentage}%) on technical assessment.
Level: ${resumeAnalysis?.experienceLevel}, Skills: ${resumeAnalysis?.topSkills?.join(', ')}
Topic performance: ${JSON.stringify(topicScores)}

Return ONLY this JSON:
{
  "overallRating": "${percentage>=80?'Excellent':percentage>=65?'Good':percentage>=50?'Average':'Needs Improvement'}",
  "hiringRecommendation": "${percentage>=80?'Strong Hire':percentage>=65?'Hire':percentage>=50?'Maybe':'No Hire'}",
  "topicScores": ${JSON.stringify(topicScores)},
  "strengths": ["specific strength 1 based on their score","strength 2","strength 3"],
  "weaknesses": ["specific weakness 1","weakness 2"],
  "detailedFeedback": "Write 2-3 paragraphs of personalized feedback addressing their ${percentage}% score, what they did well, and what needs improvement.",
  "nextSteps": ["concrete next step 1","step 2","step 3"],
  "skillGaps": ["gap 1","gap 2"]
}`;

  try {
    const raw = await callGroq(prompt, system);
    const clean = raw.replace(/```json|```/g, '').trim();
    try {
      return JSON.parse(clean);
    } catch {
      const match = clean.match(/\{[\s\S]*\}/);
      if (match) return JSON.parse(match[0]);
      throw new Error('parse failed');
    }
  } catch {
    return {
      overallRating: percentage>=80?'Excellent':percentage>=65?'Good':percentage>=50?'Average':'Needs Improvement',
      hiringRecommendation: percentage>=80?'Strong Hire':percentage>=65?'Hire':percentage>=50?'Maybe':'No Hire',
      topicScores,
      strengths: ['Assessment completed', 'Technical knowledge demonstrated'],
      weaknesses: ['Some areas need improvement'],
      detailedFeedback: `You scored ${percentage}% (${correct}/${questions.length} correct). ${percentage>=60?'Well done, you passed!':'Keep practicing to improve your score.'}`,
      nextSteps: ['Review incorrect answers', 'Practice weak topics', 'Retake the assessment'],
      skillGaps: []
    };
  }
}
