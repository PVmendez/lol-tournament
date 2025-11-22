export interface Champion {
  id: string;
  key: string;
  name: string;
  title: string;
  image: string;
  imageUrl: string;
  splash: string;
  splashUrl: string;
  tags: string[];
  stats?: {
    hp: number;
    hpperlevel: number;
    mp: number;
    mpperlevel: number;
    movespeed: number;
    armor: number;
    armorperlevel: number;
    spellblock: number;
    spellblockperlevel: number;
    attackrange: number;
    hpregen: number;
    hpregenperlevel: number;
    mpregen: number;
    mpregenperlevel: number;
    crit: number;
    critperlevel: number;
    attackdamage: number;
    attackdamageperlevel: number;
    attackspeedperlevel: number;
    attackspeed: number;
  };
}

export interface Match {
  id: string;
  player1: string | null;
  player2: string | null;
  winner: string | null;
  champion1: string | null;
  champion2: string | null;
  theme: string | null;
  status: "pending" | "in-progress" | "completed";
  round: number;
  bracket: "winner" | "loser" | "qualifier";
  nextMatchId: string | null;
}

export interface Player {
  id: string;
  name: string;
  championUsed: string[];
  wins: number;
  losses: number;
}

export interface Theme {
  id: string;
  name: string;
  description: string;
}

export interface TournamentState {
  players: Player[];
  matches: Match[];
  themes: Theme[];
  currentRound: number;
  finished: boolean;
  phase?: number;
  startTime: number;
  draft?: {
    order: string[];
    currentPickIndex: number;
    picks: Record<string, string[]>;
    completed: boolean;
  };
}
