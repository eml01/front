import React from 'react';

export const HelpQuestion: React.FC<{ question: string; children: React.ReactNode }> = ({ question, children }) => (
  <div className="question-block">
    <div className="question-title">{question}</div>
    <p className="question-text">{children}</p>
  </div>
);
