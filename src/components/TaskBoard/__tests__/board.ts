import { boardReducer, findCard, initialBoard, type Board } from '../board';

const titles = (board: Board, columnId: string) =>
  board.find((column) => column.id === columnId)?.cards.map((c) => c.text);

describe('boardReducer', () => {
  it('reorders a card within its column', () => {
    const board = boardReducer(initialBoard, {
      type: 'moveCard',
      id: 'dedupe',
      toColumnId: 'todo',
      toIndex: 0
    });
    expect(titles(board, 'todo')).toEqual([
      'Run yarn dedupe',
      'Upgrade to React 18'
    ]);
  });

  it('moves a card to another column at the given position', () => {
    const board = boardReducer(initialBoard, {
      type: 'moveCard',
      id: 'upgrade-react',
      toColumnId: 'done',
      toIndex: 0
    });
    expect(titles(board, 'todo')).toEqual(['Run yarn dedupe']);
    expect(titles(board, 'done')).toEqual([
      'Upgrade to React 18',
      'Switch to named backend exports'
    ]);
  });

  it('puts a card at the end when the position is past it', () => {
    const board = boardReducer(initialBoard, {
      type: 'moveCard',
      id: 'hocs',
      toColumnId: 'todo',
      toIndex: 99
    });
    expect(findCard(board, 'hocs')).toMatchObject({ index: 2 });
  });

  it('moves a column', () => {
    const board = boardReducer(initialBoard, {
      type: 'moveColumn',
      id: 'done',
      toIndex: 0
    });
    expect(board.map((column) => column.id)).toEqual(['done', 'todo', 'doing']);
  });

  it('adds a trimmed card to the end of a column, and ignores blank ones', () => {
    const added = boardReducer(initialBoard, {
      type: 'addCard',
      columnId: 'doing',
      text: '  Write the post  '
    });
    expect(titles(added, 'doing')).toEqual([
      'Replace the HOCs with hooks',
      'Write the post'
    ]);
    expect(
      boardReducer(initialBoard, {
        type: 'addCard',
        columnId: 'doing',
        text: ' '
      })
    ).toBe(initialBoard);
  });

  it('leaves the board alone for unknown ids', () => {
    expect(
      boardReducer(initialBoard, {
        type: 'moveCard',
        id: 'nope',
        toColumnId: 'done',
        toIndex: 0
      })
    ).toBe(initialBoard);
  });

  it('resets to the starting board', () => {
    const moved = boardReducer(initialBoard, {
      type: 'moveColumn',
      id: 'done',
      toIndex: 0
    });
    expect(boardReducer(moved, { type: 'reset' })).toBe(initialBoard);
  });
});
