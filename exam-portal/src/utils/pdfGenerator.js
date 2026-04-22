import jsPDF from 'jspdf';
import 'jspdf-autotable';

export const generatePDFReport = (examData) => {
  const { userName, resumeAnalysis, questions, answers, score, percentage, aiAnalysis, date, timeTaken } = examData;
  
  const doc = new jsPDF();
  const W = doc.internal.pageSize.getWidth();
  
  // Header
  doc.setFillColor(6, 11, 20);
  doc.rect(0, 0, W, 45, 'F');
  
  doc.setTextColor(0, 212, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('AI EXAM PORTAL', 14, 18);
  
  doc.setTextColor(148, 163, 184);
  doc.setFontSize(11);
  doc.text('Technical Assessment Report', 14, 28);
  doc.text(`Generated: ${new Date(date).toLocaleDateString('en-IN')}`, 14, 37);

  // Score badge
  const scoreColor = percentage >= 80 ? [16, 185, 129] : percentage >= 60 ? [245, 158, 11] : [239, 68, 68];
  doc.setFillColor(...scoreColor);
  doc.roundedRect(W - 55, 8, 44, 30, 4, 4, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text(`${percentage}%`, W - 33, 26, { align: 'center' });
  doc.setFontSize(8);
  doc.text('SCORE', W - 33, 34, { align: 'center' });

  let y = 55;

  // Candidate Info
  doc.setTextColor(30, 48, 96);
  doc.setFillColor(240, 245, 255);
  doc.rect(14, y, W - 28, 35, 'F');
  
  doc.setTextColor(15, 32, 68);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(userName, 20, y + 10);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Experience Level: ${resumeAnalysis?.experienceLevel || 'N/A'}`, 20, y + 20);
  doc.text(`Questions: ${score}/${questions.length} correct  |  Time Taken: ${timeTaken}  |  Date: ${new Date(date).toLocaleDateString()}`, 20, y + 30);

  y += 45;

  // Performance Summary
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 32, 68);
  doc.text('Performance Summary', 14, y);
  y += 8;

  const summaryData = [
    ['Total Questions', questions.length, 'Score', `${score}/${questions.length}`],
    ['Percentage', `${percentage}%`, 'Rating', aiAnalysis?.overallRating || 'N/A'],
    ['Recommendation', aiAnalysis?.hiringRecommendation || 'N/A', 'Pass/Fail', percentage >= 60 ? 'PASS' : 'FAIL']
  ];

  doc.autoTable({
    startY: y,
    head: [],
    body: summaryData,
    theme: 'grid',
    styles: { fontSize: 10, cellPadding: 5 },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [240, 245, 255] },
      2: { fontStyle: 'bold', fillColor: [240, 245, 255] }
    },
    margin: { left: 14, right: 14 }
  });

  y = doc.lastAutoTable.finalY + 12;

  // Skills
  if (resumeAnalysis?.topSkills) {
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 32, 68);
    doc.text('Skills Assessed', 14, y);
    y += 8;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    const skillText = resumeAnalysis.topSkills.join('  •  ');
    doc.text(skillText, 14, y, { maxWidth: W - 28 });
    y += 12;
  }

  // AI Analysis
  if (aiAnalysis?.detailedFeedback) {
    if (y > 220) { doc.addPage(); y = 20; }
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 32, 68);
    doc.text('AI Performance Analysis', 14, y);
    y += 8;
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    const feedbackLines = doc.splitTextToSize(aiAnalysis.detailedFeedback, W - 28);
    doc.text(feedbackLines, 14, y);
    y += feedbackLines.length * 5 + 8;
  }

  // Question Details
  doc.addPage();
  y = 20;
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 32, 68);
  doc.text('Detailed Question Analysis', 14, y);
  y += 8;

  const qRows = questions.map((q, i) => [
    i + 1,
    q.question.length > 60 ? q.question.substring(0, 60) + '...' : q.question,
    q.difficulty.toUpperCase(),
    q.topic,
    answers[i] === q.correctAnswer ? '✓' : '✗',
    q.options[q.correctAnswer]
  ]);

  doc.autoTable({
    startY: y,
    head: [['#', 'Question', 'Difficulty', 'Topic', 'Result', 'Correct Answer']],
    body: qRows,
    theme: 'striped',
    headStyles: { fillColor: [15, 32, 68], textColor: 255, fontSize: 9 },
    styles: { fontSize: 8, cellPadding: 4 },
    columnStyles: {
      0: { cellWidth: 10 },
      1: { cellWidth: 65 },
      2: { cellWidth: 22 },
      3: { cellWidth: 30 },
      4: { cellWidth: 15, halign: 'center' }
    },
    didParseCell: (data) => {
      if (data.column.index === 4 && data.section === 'body') {
        data.cell.styles.textColor = data.cell.raw === '✓' ? [16, 185, 129] : [239, 68, 68];
        data.cell.styles.fontStyle = 'bold';
      }
    },
    margin: { left: 14, right: 14 }
  });

  // Footer on each page
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(`AI Exam Portal | Confidential | Page ${i} of ${totalPages}`, W / 2, doc.internal.pageSize.getHeight() - 8, { align: 'center' });
  }

  doc.save(`${userName.replace(/\s/g, '_')}_ExamReport_${Date.now()}.pdf`);
};
