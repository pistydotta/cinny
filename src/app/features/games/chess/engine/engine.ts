import engineScript from './stockfish/stockfish-19-lite-single.js?url';
import engineWasm from './stockfish/stockfish-19-lite-single.wasm?url';
import { Evaluation } from '../chessLogic';

// Stockfish 19 (the lite, single-threaded build of stockfish.js, GPL-3.0) in a Web Worker. It
// needs no cross-origin isolation, so it runs on the site, the Windows app and Android alike.
// It is only ever started for a game against it or to review a finished game.

export type SearchResult = {
  bestmove?: string;
  // From white's side.
  evaluation?: Evaluation;
  pv: string[];
  depth: number;
};

export type SearchOptions = { depth?: number; movetime?: number; skill?: number };

type Pending = {
  fen: string;
  options: SearchOptions;
  resolve: (result: SearchResult) => void;
  onInfo?: (result: SearchResult) => void;
};

export class Engine {
  private worker: Worker;

  private ready: Promise<void>;

  private current?: Pending & { result: SearchResult };

  private queued?: Pending;

  private skill?: number;

  constructor() {
    const wasm = new URL(engineWasm, window.location.href).href;
    // The script reads where its .wasm is from its own address's fragment.
    this.worker = new Worker(`${engineScript}#${encodeURIComponent(wasm)}`);
    let ok: () => void;
    this.ready = new Promise((resolve) => {
      ok = resolve;
    });
    this.worker.onmessage = (event: MessageEvent<string>) => {
      const line = String(event.data);
      if (line === 'readyok') ok();
      else this.read(line);
    };
    this.send('uci');
    this.send('isready');
  }

  private send(command: string) {
    this.worker.postMessage(command);
  }

  private read(line: string) {
    const search = this.current;
    if (!search) return;
    const white = search.fen.split(' ')[1] === 'w';
    if (line.startsWith('info ') && line.includes(' pv ') && !line.includes('multipv 2')) {
      const depth = Number(/ depth (\d+)/.exec(line)?.[1] ?? 0);
      const cp = / score cp (-?\d+)/.exec(line);
      const mate = / score mate (-?\d+)/.exec(line);
      // Stockfish scores from the side to move; we keep white's side.
      const sign = white ? 1 : -1;
      let evaluation: Evaluation | undefined;
      if (cp) evaluation = { cp: sign * Number(cp[1]) };
      else if (mate) evaluation = { mate: sign * Number(mate[1]) };
      const pv = line.split(' pv ')[1].trim().split(' ');
      search.result = { ...search.result, depth, evaluation, pv, bestmove: pv[0] };
      search.onInfo?.(search.result);
    } else if (line.startsWith('bestmove')) {
      const best = line.split(' ')[1];
      const result = {
        ...search.result,
        bestmove: best && best !== '(none)' ? best : undefined,
      };
      this.current = undefined;
      search.resolve(result);
      this.next();
    }
  }

  private async next() {
    const pending = this.queued;
    if (!pending || this.current) return;
    this.queued = undefined;
    await this.ready;
    const { fen, options } = pending;
    this.current = { ...pending, result: { pv: [], depth: 0 } };
    const skill = options.skill ?? 20;
    if (skill !== this.skill) {
      this.send(`setoption name Skill Level value ${skill}`);
      this.skill = skill;
    }
    this.send(`position fen ${fen}`);
    const limits = [
      options.depth ? `depth ${options.depth}` : '',
      options.movetime ? `movetime ${options.movetime}` : '',
    ].join(' ');
    this.send(`go ${limits.trim() || 'depth 12'}`);
  }

  /**
   * Searches `fen`. A newer search replaces one still waiting, and stops one running: the
   * replaced or stopped search still resolves, with what it found so far.
   */
  search(fen: string, options: SearchOptions, onInfo?: (result: SearchResult) => void) {
    return new Promise<SearchResult>((resolve) => {
      this.queued?.resolve({ pv: [], depth: 0 });
      this.queued = { fen, options, resolve, onInfo };
      if (this.current) this.send('stop');
      else this.next();
    });
  }

  stop() {
    this.queued?.resolve({ pv: [], depth: 0 });
    this.queued = undefined;
    if (this.current) this.send('stop');
  }

  newGame() {
    this.send('ucinewgame');
  }

  terminate() {
    this.stop();
    this.worker.terminate();
  }
}
