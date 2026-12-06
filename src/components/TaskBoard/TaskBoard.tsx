import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type KeyboardEvent
} from 'react';
import { DndProvider, useDrag, useDragLayer, useDrop } from 'react-dnd';
import { HTML5Backend, getEmptyImage } from 'react-dnd-html5-backend';
import { TouchBackend } from 'react-dnd-touch-backend';
import {
  CARD,
  COLUMN,
  boardReducer,
  initialBoard,
  type Board as BoardState,
  type BoardAction,
  type Card as CardData,
  type CardDragItem,
  type Column as ColumnData,
  type ColumnDragItem
} from './board';

interface BoardContextValue {
  board: BoardState;
  dispatch: Dispatch<BoardAction>;
  announce(message: string): void;
  // Moving a card to another column remounts it, so focus is put back
  // after the render that moved it
  focusAfterRender(key: string): void;
}

const BoardContext = createContext<BoardContextValue | null>(null);

function useBoard() {
  const value = useContext(BoardContext);
  if (!value) throw new Error('useBoard must be used inside the board');
  return value;
}

const INSTRUCTIONS_ID = 'task-board-instructions';

const cardFace =
  'rounded border border-[var(--chip-bg)] bg-[var(--page-bg)] px-2.5 py-2 text-[13px] leading-snug text-neutral-700 break-words';
const columnFace = 'rounded-md bg-[var(--code-bg)] p-2';

function CardFace({ text }: Readonly<{ text: string }>) {
  return <div className={`${cardFace} shadow-md`}>{text}</div>;
}

function ColumnFace({ column }: Readonly<{ column: ColumnData }>) {
  return (
    <div className={`${columnFace} shadow-md`}>
      <div className="px-1 pb-2 text-xs font-semibold text-neutral-700">
        {column.title}
      </div>
      <div className="flex flex-col gap-2">
        {column.cards.map((card) => (
          <div key={card.id} className={cardFace}>
            {card.text}
          </div>
        ))}
      </div>
    </div>
  );
}

// The browser's own drag image is hidden, and this follows the pointer
// instead. It looks the same with a mouse or a finger, where the touch
// backend has no drag image at all.
function DragPreview() {
  const { board } = useBoard();
  const { isDragging, itemType, item, offset } = useDragLayer((monitor) => ({
    isDragging: monitor.isDragging(),
    itemType: monitor.getItemType(),
    item: monitor.getItem<CardDragItem | ColumnDragItem>(),
    offset: monitor.getSourceClientOffset()
  }));
  if (!isDragging || !offset || !item) return null;

  const column =
    itemType === COLUMN ? board.find((c) => c.id === item.id) : undefined;
  return (
    <div className="pointer-events-none fixed inset-0 z-50" aria-hidden="true">
      <div
        style={{
          width: item.width,
          transform: `translate(${offset.x}px, ${offset.y}px) rotate(3deg)`
        }}
      >
        {column ? (
          <ColumnFace column={column} />
        ) : (
          <CardFace text={(item as CardDragItem).text} />
        )}
      </div>
    </div>
  );
}

function Card({
  card,
  column,
  index
}: Readonly<{ card: CardData; column: ColumnData; index: number }>) {
  const { board, dispatch, announce, focusAfterRender } = useBoard();
  const ref = useRef<HTMLDivElement>(null);

  const [{ isDragging }, drag, preview] = useDrag({
    type: CARD,
    item: (): CardDragItem => ({
      id: card.id,
      text: card.text,
      columnId: column.id,
      index,
      width: ref.current?.offsetWidth ?? 0
    }),
    // The card remounts when it moves column, so match on id rather than
    // on this component instance
    isDragging: (monitor) => monitor.getItem<CardDragItem>().id === card.id,
    collect: (monitor) => ({ isDragging: monitor.isDragging() })
  });

  const [, drop] = useDrop<CardDragItem>({
    accept: CARD,
    hover(item, monitor) {
      if (item.id === card.id || !ref.current) return;
      const offset = monitor.getClientOffset();
      if (!offset) return;
      // Within a column, only swap once the pointer is past the middle of
      // the card, so the two cards don't flicker back and forth
      const rect = ref.current.getBoundingClientRect();
      const pastMiddle = offset.y - rect.top > rect.height / 2;
      if (item.columnId === column.id) {
        if (item.index < index && !pastMiddle) return;
        if (item.index > index && pastMiddle) return;
      }
      dispatch({
        type: 'moveCard',
        id: item.id,
        toColumnId: column.id,
        toIndex: index
      });
      item.columnId = column.id;
      item.index = index;
    }
  });

  useEffect(() => {
    preview(getEmptyImage(), { captureDraggingState: true });
  }, [preview]);

  drag(drop(ref));

  const columnIndex = board.findIndex((c) => c.id === column.id);

  function moveTo(target: ColumnData, toIndex: number) {
    dispatch({ type: 'moveCard', id: card.id, toColumnId: target.id, toIndex });
    focusAfterRender(`card:${card.id}`);
    const count =
      target.id === column.id ? target.cards.length : target.cards.length + 1;
    announce(
      `${card.text}, ${target.title}, position ${toIndex + 1} of ${count}`
    );
  }

  function onKeyDown(event: KeyboardEvent) {
    const left = board[columnIndex - 1];
    const right = board[columnIndex + 1];
    switch (event.key) {
      case 'ArrowUp':
        if (index > 0) moveTo(column, index - 1);
        break;
      case 'ArrowDown':
        if (index < column.cards.length - 1) moveTo(column, index + 1);
        break;
      case 'ArrowLeft':
        if (left) moveTo(left, Math.min(index, left.cards.length));
        break;
      case 'ArrowRight':
        if (right) moveTo(right, Math.min(index, right.cards.length));
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  return (
    <div
      ref={ref}
      role="listitem"
      tabIndex={0}
      aria-roledescription="draggable card"
      aria-describedby={INSTRUCTIONS_ID}
      data-focus={`card:${card.id}`}
      onKeyDown={onKeyDown}
      className={`${cardFace} cursor-grab select-none ${
        isDragging ? 'border-dashed border-neutral-500 text-transparent' : ''
      }`}
    >
      {card.text}
    </div>
  );
}

function AddCard({ column }: Readonly<{ column: ColumnData }>) {
  const { dispatch, announce } = useBoard();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const toggle = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    // Back to the button when the form closes, not on first render
    if (wasOpen.current && !open) toggle.current?.focus();
    wasOpen.current = open;
  }, [open]);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    dispatch({ type: 'addCard', columnId: column.id, text });
    announce(`Added ${text.trim()} to ${column.title}`);
    setText('');
  }

  if (!open) {
    return (
      <button
        ref={toggle}
        type="button"
        onClick={() => setOpen(true)}
        className="mt-2 min-h-6 w-full rounded px-1 text-left text-xs text-neutral-500 hover:text-green-800"
      >
        + Add a card
      </button>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}
      className="mt-2 flex flex-col gap-2"
    >
      <input
        // The form only opens when someone asks for it, so focus goes there
        autoFocus
        value={text}
        onChange={(event) => setText(event.target.value)}
        aria-label={`New card in ${column.title}`}
        className={`${cardFace} w-full`}
      />
      <div className="flex gap-3 text-xs">
        <button
          type="submit"
          className="min-h-6 rounded bg-green-800 px-2.5 text-white hover:bg-green-700"
        >
          Add
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="min-h-6 text-neutral-500 hover:text-green-800"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function Column({
  column,
  index
}: Readonly<{ column: ColumnData; index: number }>) {
  const { board, dispatch, announce, focusAfterRender } = useBoard();
  const ref = useRef<HTMLDivElement>(null);

  const [{ isDragging }, drag, preview] = useDrag({
    type: COLUMN,
    item: (): ColumnDragItem => ({
      id: column.id,
      index,
      width: ref.current?.offsetWidth ?? 0
    }),
    isDragging: (monitor) => monitor.getItem<ColumnDragItem>().id === column.id,
    collect: (monitor) => ({ isDragging: monitor.isDragging() })
  });

  const [, drop] = useDrop<CardDragItem | ColumnDragItem>({
    accept: [CARD, COLUMN],
    hover(item, monitor) {
      if (monitor.getItemType() === COLUMN) {
        if (item.id === column.id || !ref.current) return;
        const offset = monitor.getClientOffset();
        if (!offset) return;
        const rect = ref.current.getBoundingClientRect();
        const pastMiddle = offset.x - rect.left > rect.width / 2;
        if (item.index < index && !pastMiddle) return;
        if (item.index > index && pastMiddle) return;
        dispatch({ type: 'moveColumn', id: item.id, toIndex: index });
        item.index = index;
        return;
      }
      // Over the column but not over one of its cards, such as an empty
      // column or the space under the last card: the card goes to the end
      const cardItem = item as CardDragItem;
      if (!monitor.isOver({ shallow: true })) return;
      if (cardItem.columnId === column.id) return;
      dispatch({
        type: 'moveCard',
        id: cardItem.id,
        toColumnId: column.id,
        toIndex: column.cards.length
      });
      cardItem.columnId = column.id;
      cardItem.index = column.cards.length;
    }
  });

  useEffect(() => {
    preview(getEmptyImage(), { captureDraggingState: true });
  }, [preview]);

  drag(drop(ref));

  function onKeyDown(event: KeyboardEvent) {
    const toIndex =
      event.key === 'ArrowLeft'
        ? index - 1
        : event.key === 'ArrowRight'
          ? index + 1
          : undefined;
    if (toIndex === undefined) return;
    event.preventDefault();
    if (toIndex < 0 || toIndex >= board.length) return;
    dispatch({ type: 'moveColumn', id: column.id, toIndex });
    focusAfterRender(`column:${column.id}`);
    announce(
      `${column.title} column, position ${toIndex + 1} of ${board.length}`
    );
  }

  return (
    <div
      ref={ref}
      className={`${columnFace} w-40 shrink-0 ${
        isDragging
          ? 'outline-2 outline-dashed outline-neutral-500 [&>*]:invisible'
          : ''
      }`}
    >
      <div
        tabIndex={0}
        aria-roledescription="draggable column"
        aria-describedby={INSTRUCTIONS_ID}
        data-focus={`column:${column.id}`}
        onKeyDown={onKeyDown}
        className="cursor-grab select-none rounded px-1 pb-2 text-xs font-semibold text-neutral-700"
      >
        {column.title}
      </div>
      <div
        role="list"
        aria-label={column.title}
        className="flex min-h-10 flex-col gap-2"
      >
        {column.cards.map((card, cardIndex) => (
          <Card key={card.id} card={card} column={column} index={cardIndex} />
        ))}
      </div>
      <AddCard column={column} />
    </div>
  );
}

function Board() {
  const [board, dispatch] = useReducer(boardReducer, initialBoard);
  const [message, setMessage] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef<string | null>(null);

  useEffect(() => {
    if (!pendingFocus.current) return;
    root.current
      ?.querySelector<HTMLElement>(`[data-focus="${pendingFocus.current}"]`)
      ?.focus();
    pendingFocus.current = null;
  });

  const value: BoardContextValue = {
    board,
    dispatch,
    announce: setMessage,
    focusAfterRender: (key) => {
      pendingFocus.current = key;
    }
  };

  return (
    <BoardContext.Provider value={value}>
      <div
        ref={root}
        role="group"
        aria-label="Task board demo"
        className="my-6"
      >
        <div className="flex items-baseline justify-between gap-4 pb-3 text-xs text-neutral-500">
          <span id={INSTRUCTIONS_ID}>
            Drag cards and columns around. With a keyboard, focus a card or a
            column title and use the arrow keys.
          </span>
          <button
            type="button"
            onClick={() => {
              dispatch({ type: 'reset' });
              setMessage('Board reset');
            }}
            className="min-h-6 shrink-0 hover:text-green-800"
          >
            Reset
          </button>
        </div>
        <div className="flex items-start gap-3 overflow-x-auto pb-2">
          {board.map((column, index) => (
            <Column key={column.id} column={column} index={index} />
          ))}
        </div>
        <div aria-live="polite" className="sr-only">
          {message}
        </div>
        <DragPreview />
      </div>
    </BoardContext.Provider>
  );
}

function isTouchScreen() {
  return window.matchMedia?.('(pointer: coarse)').matches ?? false;
}

export default function TaskBoard() {
  // HTML5 drag and drop doesn't fire for touch, so phones get the touch
  // backend. The short delay leaves a quick swipe free to scroll the page.
  const [touch] = useState(isTouchScreen);
  return touch ? (
    <DndProvider backend={TouchBackend} options={{ delayTouchStart: 150 }}>
      <Board />
    </DndProvider>
  ) : (
    <DndProvider backend={HTML5Backend}>
      <Board />
    </DndProvider>
  );
}
