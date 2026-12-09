export type GameKind = 'truco' | 'fodinha' | 'chess';
export type TrucoResponse = 'accept' | 'decline' | 'raise';
export type TableCard = { rank: string; suit: string; covered?: boolean };
export type TrucoTrick = {
  round: number;
  number: number;
  winner: { seat: number; card: TableCard } | null;
  closingPlay: { seat: number; card: TableCard };
};
export type GamePlayer = {
  userId: string;
  cards?: TableCard[];
  cardCount: number;
  eliminated: boolean;
  prediction: number | null;
  penalties: number;
  won: number;
  // A running Fodinha seat a person left: a bot plays it until someone takes it over.
  vacant?: boolean;
};
export type BoardPiece = { square: string; type: string; color: string };
export type LegalMove = { from: string; to: string; promotion?: string };
// Milliseconds: the starting time and what each move adds.
export type ChessClock = { initial: number; increment: number };
export type GameTable = {
  id: string;
  ownerId: string;
  name: string;
  kind: GameKind;
  stake: number;
  // Stakes held by a running table, kept when someone leaves mid-game.
  pot?: number;
  capacity: number;
  players: GamePlayer[];
  phase: 'waiting' | 'predict' | 'play' | 'respond' | 'eleven' | 'round_end' | 'finished';
  mySeat: number;
  version: number;
  revision: number;
  turn: number | null;
  deadline: number | null;
  round?: number;
  handSize: number;
  // Fodinha: the one-card round, where you see every card but your own.
  blind?: boolean;
  scores?: number[];
  vira?: TableCard;
  value?: number;
  iron?: boolean;
  eleven?: boolean;
  decisionTeam?: number;
  lastRaise?: number | null;
  pending?: { team: number; value: number; raisedBy?: number; suggestion?: TrucoResponse };
  trick?: { seat: number; card: TableCard }[];
  lastTrick?: { seat: number; card: TableCard }[];
  lastWinner?: number | null;
  // Truco: the pair that took each trick of this hand so far (null: tied).
  tricks?: (number | null)[];
  recentTricks?: TrucoTrick[];
  // Truco: the pair that took the last hand (null: three ties) and the points it scored.
  handWinner?: number | null;
  handPoints?: number;
  invited?: string[];
  // Only the invited and people with the link may sit.
  inviteOnly?: boolean;
  // Fodinha: from two cards on, the last bet may not make the total equal the cards dealt.
  blockExactTotal?: boolean;
  // Fodinha, while betting: the bet the player on turn may not make (null: any).
  forbiddenBid?: number | null;
  // Sent to seated players only: the table's join link.
  inviteToken?: string;
  // Seat swaps someone asked for and the other person hasn't answered yet.
  swaps?: { from: string; to: string }[];
  winners?: number[];
  result?: string;
  // The table "Play again" opened from this one.
  rematchId?: string;
  comments: { id: string; userId: string; text: string; at: number }[];
  board?: (BoardPiece | null)[][];
  check?: boolean;
  moves?: string[];
  legalMoves?: LegalMove[];
  // Chess: the position, the last move, the time control (null: untimed) and each side's time
  // left when the view was made, counting down for the side on turn when `clockRunning`.
  fen?: string;
  lastMove?: { from: string; to: string } | null;
  clock?: ChessClock | null;
  clockLeft?: [number, number];
  clockRunning?: boolean;
  // The colour the creator plays.
  ownerColor?: 'w' | 'b';
  // The seat offering a draw or asking to take a move back.
  drawOffer?: number;
  takeback?: number;
  // For each side, the number of moves on the board when it last asked (one ask per position).
  asked?: { draw?: number[]; takeback?: number[] };
  drawReason?:
    | 'stalemate'
    | 'insufficient'
    | 'repetition'
    | 'fifty_moves'
    | 'agreement'
    | 'timeout';
};
export type TableSummary = Pick<
  GameTable,
  'id' | 'name' | 'kind' | 'stake' | 'capacity' | 'phase'
> & {
  players: string[];
  invited?: string[];
  inviteOnly?: boolean;
  // Seats in a running Fodinha that someone left and anyone can take over.
  vacant?: number;
  blockExactTotal?: boolean;
  winners?: number[];
  updatedAt?: number;
  // When a person last moved; unfinished tables only.
  activeAt?: number;
  clock?: ChessClock | null;
  ownerColor?: 'w' | 'b';
};
