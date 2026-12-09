import React from 'react';
import { ChessPage } from '../chess/ChessPage';
import { CardTablesPage } from './CardTablesPage';
import { GameKind } from './types';

export function TableGamesPage({ kind }: { kind: GameKind }) {
  return kind === 'chess' ? <ChessPage /> : <CardTablesPage kind={kind} />;
}
