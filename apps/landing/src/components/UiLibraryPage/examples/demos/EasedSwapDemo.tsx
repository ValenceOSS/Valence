import { useState } from 'react';
import { Button } from '@ValenceUI/Button';
import { EasedSwap } from '@ValenceUI/EasedSwap';
import { TextField } from '@ValenceUI/TextField';

/**
 * A button that gives way to the form it stands for, and back, the space easing between the two.
 */
const EasedSwapDemo = () => {
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState('');

  return (
    <div className="w-full max-w-sm">
      <EasedSwap showing={isAdding ? 'form' : 'button'}>
        {isAdding ? (
          <div className="flex flex-col gap-3">
            <TextField label="Name" value={name} onValueChange={setName} />
            <Button
              variant="secondary"
              size="sm"
              className="self-start"
              onClick={() => {
                setIsAdding(false);
              }}
            >
              Cancel
            </Button>
          </div>
        ) : (
          <Button
            variant="secondary"
            onClick={() => {
              setIsAdding(true);
            }}
          >
            Add somebody
          </Button>
        )}
      </EasedSwap>
    </div>
  );
};

EasedSwapDemo.displayName = 'EasedSwapDemo';

export { EasedSwapDemo };
