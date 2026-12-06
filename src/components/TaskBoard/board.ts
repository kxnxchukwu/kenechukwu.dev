// State for the task board demo, ported from github.com/kxnxchukwu/trello-clone.
// Plain functions, so the moves can be tested without rendering or dragging.

export interface Card {
  id: string;
  text: string;
}

export interface Column {
  id: string;
  title: string;
  cards: Card[];
}

export type Board = Column[];

export const CARD = 'card';
export const COLUMN = 'column';

export interface CardDragItem {
  id: string;
  text: string;
  columnId: string;
  index: number;
  width: number;
}

export interface ColumnDragItem {
  id: string;
  index: number;
  width: number;
}

export type BoardAction =
  | { type: 'moveCard'; id: string; toColumnId: string; toIndex: number }
  | { type: 'moveColumn'; id: string; toIndex: number }
  | { type: 'addCard'; columnId: string; text: string }
  | { type: 'reset' };

export const initialBoard: Board = [
  {
    id: 'todo',
    title: 'To do',
    cards: [
      { id: 'upgrade-react', text: 'Upgrade to React 18' },
      { id: 'dedupe', text: 'Run yarn dedupe' }
    ]
  },
  {
    id: 'doing',
    title: 'In progress',
    cards: [{ id: 'hocs', text: 'Replace the HOCs with hooks' }]
  },
  {
    id: 'done',
    title: 'Done',
    cards: [{ id: 'named-exports', text: 'Switch to named backend exports' }]
  }
];

let nextId = 0;

function move<T>(items: T[], from: number, to: number) {
  const copy = [...items];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

export function findCard(board: Board, id: string) {
  for (const column of board) {
    const index = column.cards.findIndex((card) => card.id === id);
    if (index !== -1) return { column, index, card: column.cards[index] };
  }
  return undefined;
}

export function boardReducer(board: Board, action: BoardAction): Board {
  switch (action.type) {
    case 'moveCard': {
      const found = findCard(board, action.id);
      const target = board.find((column) => column.id === action.toColumnId);
      if (!found || !target) return board;
      const withoutCard = board.map((column) =>
        column.id === found.column.id
          ? { ...column, cards: column.cards.filter((c) => c !== found.card) }
          : column
      );
      return withoutCard.map((column) => {
        if (column.id !== target.id) return column;
        const cards = [...column.cards];
        const index = Math.max(0, Math.min(action.toIndex, cards.length));
        cards.splice(index, 0, found.card);
        return { ...column, cards };
      });
    }
    case 'moveColumn': {
      const from = board.findIndex((column) => column.id === action.id);
      if (from === -1) return board;
      const to = Math.max(0, Math.min(action.toIndex, board.length - 1));
      return from === to ? board : move(board, from, to);
    }
    case 'addCard': {
      const text = action.text.trim();
      if (!text) return board;
      return board.map((column) =>
        column.id === action.columnId
          ? {
              ...column,
              cards: [...column.cards, { id: `new-${nextId++}`, text }]
            }
          : column
      );
    }
    case 'reset':
      return initialBoard;
  }
}
