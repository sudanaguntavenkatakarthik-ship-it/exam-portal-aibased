const RESULTS_KEY = 'exam_results';
const LEADERBOARD_KEY = 'exam_leaderboard';

export const saveExamResult = (userId, userName, result) => {
  const results = getExamResults(userId);
  const entry = {
    id: Date.now().toString(),
    userId,
    userName,
    ...result,
    date: new Date().toISOString()
  };
  results.push(entry);
  
  const allResults = JSON.parse(localStorage.getItem(RESULTS_KEY) || '{}');
  allResults[userId] = results;
  localStorage.setItem(RESULTS_KEY, JSON.stringify(allResults));

  updateLeaderboard(userId, userName, result);
  return entry;
};

export const getExamResults = (userId) => {
  const all = JSON.parse(localStorage.getItem(RESULTS_KEY) || '{}');
  return all[userId] || [];
};

export const getAllResults = () => {
  const all = JSON.parse(localStorage.getItem(RESULTS_KEY) || '{}');
  return Object.values(all).flat().sort((a, b) => new Date(b.date) - new Date(a.date));
};

const updateLeaderboard = (userId, userName, result) => {
  const lb = JSON.parse(localStorage.getItem(LEADERBOARD_KEY) || '[]');
  const existing = lb.findIndex(e => e.userId === userId);
  const entry = {
    userId, userName,
    bestScore: result.percentage,
    totalExams: 1,
    avgScore: result.percentage,
    lastExam: new Date().toISOString(),
    avatar: userName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  };

  if (existing >= 0) {
    entry.totalExams = lb[existing].totalExams + 1;
    entry.bestScore = Math.max(lb[existing].bestScore, result.percentage);
    entry.avgScore = Math.round(
      (lb[existing].avgScore * lb[existing].totalExams + result.percentage) / entry.totalExams
    );
    lb[existing] = entry;
  } else {
    lb.push(entry);
  }

  lb.sort((a, b) => b.bestScore - a.bestScore);
  localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(lb));
};

export const getLeaderboard = () => {
  return JSON.parse(localStorage.getItem(LEADERBOARD_KEY) || '[]');
};

export const getUserStats = (userId) => {
  const results = getExamResults(userId);
  if (!results.length) return { total: 0, avgScore: 0, bestScore: 0, passRate: 0 };
  
  const total = results.length;
  const avgScore = Math.round(results.reduce((s, r) => s + r.percentage, 0) / total);
  const bestScore = Math.max(...results.map(r => r.percentage));
  const passRate = Math.round((results.filter(r => r.percentage >= 60).length / total) * 100);
  
  return { total, avgScore, bestScore, passRate };
};
