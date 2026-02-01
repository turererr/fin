
export interface Challenge {
  id: string;
  title: string;
  description: string;
  target: string;
  difficulty: 'easy' | 'medium' | 'hard';
  points: number;
}

export interface GameState {
  score: number;
  currentChallengeIndex: number;
  isVerifying: boolean;
  lastResult: {
    found: boolean;
    message: string;
  } | null;
}

export type AppView = 'home' | 'instructions' | 'game' | 'result' | 'editor';
