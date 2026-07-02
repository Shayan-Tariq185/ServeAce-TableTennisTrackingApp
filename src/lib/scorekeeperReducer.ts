import { getMatchWinner, getNextServer, getSetWinner, isMatchComplete } from '@/lib/scoring';
import type { MatchFormat, PointType } from '@/types/match';

type ScorekeeperState = {
  format: MatchFormat;
  currentSetNumber: number;
  player1Score: number;
  player2Score: number;
  server: 1 | 2;
  /** Completed sets so far, in order. */
  completedSets: { setNumber: number; player1Score: number; player2Score: number; winner: 1 | 2 }[];
  /** History of point-scorer for undo purposes — most recent last. */
  pointHistory: { scoredBy: 1 | 2; pointType: PointType | null; previousServer: 1 | 2 }[];
  matchWinner: 1 | 2 | null;
  isSetComplete: boolean;
};

type ScorekeeperAction =
  | { type: 'SCORE_POINT'; scoredBy: 1 | 2; pointType: PointType | null }
  | { type: 'UNDO_LAST_POINT' }
  | { type: 'START_NEXT_SET' }
  | { type: 'SET_INITIAL_SERVER'; server: 1 | 2 };

export function createInitialState(format: MatchFormat, firstServer: 1 | 2): ScorekeeperState {
  return {
    format,
    currentSetNumber: 1,
    player1Score: 0,
    player2Score: 0,
    server: firstServer,
    completedSets: [],
    pointHistory: [],
    matchWinner: null,
    isSetComplete: false,
  };
}

export function scorekeeperReducer(
  state: ScorekeeperState,
  action: ScorekeeperAction
): ScorekeeperState {
  switch (action.type) {
    case 'SCORE_POINT': {
      // Once a set (or the match) is already decided, no further points
      // should be scoreable until the next set is explicitly started.
      if (state.isSetComplete || state.matchWinner) return state;

      const player1Score = action.scoredBy === 1 ? state.player1Score + 1 : state.player1Score;
      const player2Score = action.scoredBy === 2 ? state.player2Score + 1 : state.player2Score;
      const previousServer = state.server;
      const nextServer = getNextServer(player1Score, player2Score, state.server);
      const setWinner = getSetWinner(player1Score, player2Score);

      // If this point also decides the WHOLE match (not just the set —
      // e.g. the only set in a Bo1, or the deciding set of a Bo3/Bo5),
      // skip the intermediate "start next set" step entirely and go
      // straight to a completed match. This matters most for Bo1, where
      // there is no "next set" to start at all.
      let matchWinner: 1 | 2 | null = null;
      if (setWinner) {
        const player1Sets =
          state.completedSets.filter((s) => s.winner === 1).length + (setWinner === 1 ? 1 : 0);
        const player2Sets =
          state.completedSets.filter((s) => s.winner === 2).length + (setWinner === 2 ? 1 : 0);
        if (isMatchComplete(player1Sets, player2Sets, state.format)) {
          matchWinner = getMatchWinner(player1Sets, player2Sets, state.format);
        }
      }

      const completedSets = setWinner
        ? [
            ...state.completedSets,
            {
              setNumber: state.currentSetNumber,
              player1Score,
              player2Score,
              winner: setWinner,
            },
          ]
        : state.completedSets;

      return {
        ...state,
        player1Score,
        player2Score,
        server: nextServer,
        isSetComplete: setWinner !== null && matchWinner === null,
        matchWinner,
        completedSets: matchWinner !== null ? completedSets : state.completedSets,
        pointHistory: [
          ...state.pointHistory,
          { scoredBy: action.scoredBy, pointType: action.pointType, previousServer },
        ],
      };
    }

    case 'UNDO_LAST_POINT': {
      const lastPoint = state.pointHistory[state.pointHistory.length - 1];
      if (!lastPoint) return state;

      const player1Score = lastPoint.scoredBy === 1 ? state.player1Score - 1 : state.player1Score;
      const player2Score = lastPoint.scoredBy === 2 ? state.player2Score - 1 : state.player2Score;

      // If the point being undone was the one that decided the match
      // (matchWinner is currently set), we need to also roll back
      // completedSets (pop the set that was just added) and clear
      // matchWinner — otherwise the match would still show as "won" while
      // the score visually decrements, which is wrong.
      const wasMatchDecidingPoint = state.matchWinner !== null;
      const completedSets = wasMatchDecidingPoint
        ? state.completedSets.slice(0, -1)
        : state.completedSets;

      return {
        ...state,
        player1Score,
        player2Score,
        server: lastPoint.previousServer,
        isSetComplete: false,
        matchWinner: null,
        completedSets,
        pointHistory: state.pointHistory.slice(0, -1),
      };
    }

    case 'START_NEXT_SET': {
      const setWinner = getSetWinner(state.player1Score, state.player2Score);
      if (!setWinner) return state;

      const completedSets = [
        ...state.completedSets,
        {
          setNumber: state.currentSetNumber,
          player1Score: state.player1Score,
          player2Score: state.player2Score,
          winner: setWinner,
        },
      ];

      const player1Sets = completedSets.filter((s) => s.winner === 1).length;
      const player2Sets = completedSets.filter((s) => s.winner === 2).length;

      const matchComplete = isMatchComplete(player1Sets, player2Sets, state.format);
      const matchWinner = matchComplete
        ? getMatchWinner(player1Sets, player2Sets, state.format)
        : null;

      // ITTF rule: whoever served first in the previous game receives
      // first in the next game — i.e. the first server alternates each
      // set. Verified: with set 1 starting server = S, set 2 starts with
      // the other player, set 3 starts with S again, and so on.
      const nextSetFirstServer: 1 | 2 = state.currentSetNumber % 2 === 0 ? 1 : 2;

      return {
        ...state,
        currentSetNumber: state.currentSetNumber + 1,
        player1Score: 0,
        player2Score: 0,
        server: nextSetFirstServer,
        completedSets,
        pointHistory: [],
        isSetComplete: false,
        matchWinner,
      };
    }

    case 'SET_INITIAL_SERVER':
      // Called once after the serve picker resolves. Updates the server
      // without touching scores or any other state.
      return { ...state, server: action.server };

    default:
      return state;
  }
}
