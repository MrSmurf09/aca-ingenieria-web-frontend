import type { JSX } from 'react';

export type TStatusProgress = 'normal' | 'success' | 'exception';

export type ValidStatusReturn = {
  color: string;
  state: TStatusProgress;
  component: JSX.Element;
};

export type ValidateCodeState = {
  error: string;
  isTimeUp: boolean;
  timeLeft: number;
  progressPercent: number;
  statusProgress: TStatusProgress;
  timeInitial: number;
};
