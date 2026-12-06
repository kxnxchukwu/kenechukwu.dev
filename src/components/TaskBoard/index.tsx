import { lazy, Suspense } from 'react';

// react-dnd only loads on the post that shows the board
const TaskBoard = lazy(() => import('./TaskBoard'));

export function TaskBoardDemo() {
  return (
    // Holds the board's height while it loads, so the post doesn't jump
    <Suspense fallback={<div className="my-6 min-h-60" />}>
      <TaskBoard />
    </Suspense>
  );
}
