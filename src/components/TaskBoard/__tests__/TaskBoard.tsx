import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TaskBoard from '../TaskBoard';
import { TaskBoardDemo } from '..';

const cardsIn = (column: string) =>
  within(screen.getByRole('list', { name: column }))
    .queryAllByRole('listitem')
    .map((card) => card.textContent);

describe('TaskBoard', () => {
  it('shows the columns and their cards', () => {
    render(<TaskBoard />);
    expect(cardsIn('To do')).toEqual([
      'Upgrade to React 18',
      'Run yarn dedupe'
    ]);
    expect(cardsIn('In progress')).toEqual(['Replace the HOCs with hooks']);
    expect(cardsIn('Done')).toEqual(['Switch to named backend exports']);
  });

  it('moves a focused card with the arrow keys, keeps focus and announces it', async () => {
    const user = userEvent.setup();
    render(<TaskBoard />);
    const card = screen.getByText('Run yarn dedupe');
    card.focus();

    await user.keyboard('{ArrowUp}');
    expect(cardsIn('To do')).toEqual([
      'Run yarn dedupe',
      'Upgrade to React 18'
    ]);

    await user.keyboard('{ArrowRight}');
    expect(cardsIn('In progress')).toEqual([
      'Run yarn dedupe',
      'Replace the HOCs with hooks'
    ]);
    expect(screen.getByText('Run yarn dedupe')).toHaveFocus();
    expect(
      screen.getByText('Run yarn dedupe, In progress, position 1 of 2')
    ).toBeInTheDocument();
  });

  it('does nothing at the edges of the board', async () => {
    const user = userEvent.setup();
    render(<TaskBoard />);
    screen.getByText('Upgrade to React 18').focus();
    await user.keyboard('{ArrowUp}{ArrowLeft}');
    expect(cardsIn('To do')).toEqual([
      'Upgrade to React 18',
      'Run yarn dedupe'
    ]);
  });

  it('moves a column from its title', async () => {
    const user = userEvent.setup();
    render(<TaskBoard />);
    screen.getByText('Done').focus();
    await user.keyboard('{ArrowLeft}');
    const lists = screen
      .getAllByRole('list')
      .map((list) => list.getAttribute('aria-label'));
    expect(lists).toEqual(['To do', 'Done', 'In progress']);
    expect(screen.getByText('Done')).toHaveFocus();
  });

  it('adds a card, then resets the board', async () => {
    const user = userEvent.setup();
    render(<TaskBoard />);
    const done = screen.getByRole('list', { name: 'Done' }).parentElement!;
    await user.click(
      within(done).getByRole('button', { name: '+ Add a card' })
    );
    await user.type(
      screen.getByRole('textbox', { name: 'New card in Done' }),
      'Ship it{Enter}'
    );
    expect(cardsIn('Done')).toEqual([
      'Switch to named backend exports',
      'Ship it'
    ]);

    await user.keyboard('{Escape}');
    expect(
      within(done).getByRole('button', { name: '+ Add a card' })
    ).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(cardsIn('Done')).toEqual(['Switch to named backend exports']);
  });

  it('loads lazily from the post', async () => {
    render(<TaskBoardDemo />);
    expect(
      await screen.findByRole('group', { name: 'Task board demo' })
    ).toBeInTheDocument();
  });
});
