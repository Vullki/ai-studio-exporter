import React from 'react';

const THREAD = 'M3 20C12 20 14 6 30 4';

/**
 * Opens the VULLKI feedback page in a new tab. The link carries the app's name
 * and version, nothing else.
 */
export const FeedbackLink: React.FC<{ version: string }> = ({ version }) => (
  <a
    href={`https://vullki.com/feedback/?tool=ai-studio-exporter&v=${version}`}
    target="_blank"
    rel="noopener noreferrer"
    title="Praise, a bug, an idea or a concern. Opens vullki.com in a new tab."
    className="feedback"
  >
    <svg viewBox="0 0 36 24" width="21" height="14" aria-hidden="true">
      <path className="feedback-thread" d={THREAD} />
      <path className="feedback-glint" d={THREAD} pathLength={50} />
      <circle cx="31" cy="4" r="2.6" />
    </svg>
    <span>Feedback</span>
  </a>
);
