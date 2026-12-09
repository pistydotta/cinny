import React from 'react';
import { useParams } from 'react-router-dom';
import { ChessLobby } from './ChessLobby';
import { ChessTable } from './ChessTable';
import { ComputerGameScreen } from './ComputerGameScreen';

// Chess: the lobby, a game against a person (a table on the server), or one against the
// computer (in the browser only).
export function ChessPage({ computer }: { computer?: boolean }) {
  const { tableId } = useParams();
  if (computer) return <ComputerGameScreen />;
  if (tableId) return <ChessTable key={tableId} tableId={tableId} />;
  return <ChessLobby />;
}
