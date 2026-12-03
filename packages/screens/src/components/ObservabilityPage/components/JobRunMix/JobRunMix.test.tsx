import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { JobRunMix } from './JobRunMix';

describe('JobRunMix', () => {
  it('says how many are running and how the finished ones ended', () => {
    render(<JobRunMix running={1} completed={3} withIssues={0} failed={1} stopped={0} />);

    expect(screen.getByText('running now').previousElementSibling).toHaveTextContent('1');
    expect(screen.getByText('completed').previousElementSibling).toHaveTextContent('3');
    expect(screen.getByText('failed').previousElementSibling).toHaveTextContent('1');
    expect(screen.getByText('succeeded').nextElementSibling).toHaveTextContent('75%');
    expect(
      screen.getByRole('img', { name: '3 completed, 0 with issues, 1 failed, 0 stopped' }),
    ).toBeInTheDocument();
  });

  it('marks failures red only when there are some', () => {
    const { rerender } = render(
      <JobRunMix running={0} completed={2} withIssues={0} failed={0} stopped={0} />,
    );

    expect(screen.getByText('failed').previousElementSibling).not.toHaveClass('text-danger');

    rerender(<JobRunMix running={0} completed={2} withIssues={0} failed={2} stopped={0} />);

    expect(screen.getByText('failed').previousElementSibling).toHaveClass('text-danger');
  });

  it('counts runs that finished with issues apart, in amber, and as having succeeded', () => {
    render(<JobRunMix running={0} completed={2} withIssues={1} failed={1} stopped={0} />);

    expect(screen.getByText('completed').previousElementSibling).toHaveTextContent('2');
    expect(screen.getByText('with issues').previousElementSibling).toHaveTextContent('1');
    expect(screen.getByText('with issues').previousElementSibling).toHaveClass('text-warning');
    expect(screen.getByText('succeeded').nextElementSibling).toHaveTextContent('75%');
  });

  it('leaves out the success rate while nothing has finished', () => {
    render(<JobRunMix running={2} completed={0} withIssues={0} failed={0} stopped={0} />);

    expect(screen.queryByText('succeeded')).not.toBeInTheDocument();
  });

  it('only tells the counts where they cannot be chosen', () => {
    render(<JobRunMix running={0} completed={2} withIssues={1} failed={0} stopped={0} />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('lists the runs a count counts once it is pressed, and says which are listed', async () => {
    const onChoose = vi.fn();

    render(
      <JobRunMix
        running={0}
        completed={2}
        withIssues={1}
        failed={0}
        stopped={0}
        chosen="failed"
        onChoose={onChoose}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: '1 with issues' }));

    expect(onChoose).toHaveBeenCalledWith('withIssues');
    expect(screen.getByRole('button', { name: '0 failed' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: '2 completed' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('leaves runs with issues out where runs are only told apart by whether they failed', () => {
    render(<JobRunMix completed={3} failed={1} stopped={0} />);

    expect(screen.queryByText('with issues')).not.toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: '3 completed, 1 failed, 0 stopped' }),
    ).toBeInTheDocument();
  });
});
