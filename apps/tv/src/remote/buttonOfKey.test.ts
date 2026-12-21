import { buttonOfKey } from '@ValenceTv/remote/buttonOfKey';

describe('buttonOfKey', () => {
  it('names the arrows, select and the media keys as the Siri Remote does', () => {
    expect(buttonOfKey('ArrowLeft', 37)).toBe('left');
    expect(buttonOfKey('Enter', 13)).toBe('select');
    expect(buttonOfKey('MediaPlayPause', 179)).toBe('playPause');
    expect(buttonOfKey('MediaFastForward', 228)).toBe('fastForward');
  });

  it('reads LG’s and Samsung’s remotes by their codes where the browser gives no name', () => {
    expect(buttonOfKey('Unidentified', 461)).toBe('back');
    expect(buttonOfKey('Unidentified', 10009)).toBe('back');
    expect(buttonOfKey('Unidentified', 415)).toBe('playPause');
    expect(buttonOfKey('Unidentified', 412)).toBe('rewind');
  });

  it('says nothing of a key that is not the remote’s', () => {
    expect(buttonOfKey('a', 65)).toBeNull();
  });

  it('takes Backspace for Back, as Hisense’s VIDAA and Titan OS send it', () => {
    expect(buttonOfKey('Backspace', 8)).toBe('back');
    expect(buttonOfKey('', 8)).toBe('back');
  });

  it('names the number keys by their digits, as Android TV does', () => {
    expect(buttonOfKey('0', 48)).toBe('0');
    expect(buttonOfKey('5', 53)).toBe('5');
    expect(buttonOfKey('9', 57)).toBe('9');
  });

  it('reads a number key by its code where the browser gives it no name', () => {
    expect(buttonOfKey('Unidentified', 50)).toBe('2');
    expect(buttonOfKey('Unidentified', 103)).toBe('7');
  });
});
