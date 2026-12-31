import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SetupStepFrame } from '@ValenceScreens/components/SetupWizard/components/SetupStepFrame/SetupStepFrame';

describe('SetupStepFrame', () => {
  it('names the step once to assistive technology, however it is drawn', () => {
    render(<SetupStepFrame title="Your profile" lead="How you appear." />);

    expect(screen.getByRole('heading', { level: 1, name: 'Your profile' })).toBeInTheDocument();
  });

  it('moves focus to the heading as the step arrives', () => {
    render(<SetupStepFrame title="Your profile" lead="How you appear." />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });

  it('says what the step is for', () => {
    render(<SetupStepFrame title="Your profile" lead="How you appear." />);

    expect(screen.getByText('How you appear.')).toBeInTheDocument();
  });

  it('draws only the lead when it asks nothing and leads nowhere', () => {
    const { container } = render(<SetupStepFrame title="Done" lead="All set." />);

    expect(container.querySelector('footer')).toBeNull();
  });

  it('draws what it asks, its way back and its ways on', async () => {
    const onBack = vi.fn();
    render(
      <SetupStepFrame
        title="Your profile"
        lead="How you appear."
        onBack={onBack}
        actions={<span>Continue</span>}
      >
        <span>The question</span>
      </SetupStepFrame>,
    );

    expect(screen.getByText('The question')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalledOnce();
    expect(screen.getByText('Continue')).toBeInTheDocument();
  });

  it('draws its ways on without a way back', () => {
    render(<SetupStepFrame title="Welcome" lead="Hello." actions={<span>Begin</span>} />);

    expect(screen.getByText('Begin')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
  });

  it('holds the way back while something is being made', () => {
    render(<SetupStepFrame title="Access" lead="Where." onBack={vi.fn()} isBackDisabled />);

    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();
  });
});
