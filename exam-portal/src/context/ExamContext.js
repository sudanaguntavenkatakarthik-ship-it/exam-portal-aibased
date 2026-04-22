import React, { createContext, useContext, useState } from 'react';

const ExamContext = createContext(null);

export const ExamProvider = ({ children }) => {
  const [currentExam, setCurrentExam] = useState(null);
  const [examResult, setExamResult] = useState(null);

  return (
    <ExamContext.Provider value={{ currentExam, setCurrentExam, examResult, setExamResult }}>
      {children}
    </ExamContext.Provider>
  );
};

export const useExam = () => useContext(ExamContext);
