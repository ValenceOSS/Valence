import { render } from '@testing-library/react-native';
import { Text } from 'react-native';
import { AStepCard } from './AStepCard';

describe('AStepCard', () => {
  it('draws its card in place where the step has arrived already', async () => {
    const drawn = await render(
      <AStepCard isArrived>
        <Text>Who is watching?</Text>
      </AStepCard>,
    );

    expect(drawn.getByText('Who is watching?').parent).toHaveStyle({ opacity: 1 });
  });

  it('starts its card unseen where it is still to rise in', async () => {
    const drawn = await render(
      <AStepCard isArrived={false} turn={1}>
        <Text>Enter your password</Text>
      </AStepCard>,
    );

    expect(drawn.getByText('Enter your password').parent).toHaveStyle({ opacity: 0 });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AStepCard.displayName).toBe('AStepCard');
  });
});
