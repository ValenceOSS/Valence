import { theAskingPlaces } from './theAskingPlaces';

describe('theAskingPlaces', () => {
  it('is one set of places, shared by every asking sheet', () => {
    expect(theAskingPlaces()).toBe(theAskingPlaces());
  });

  it('draws the sheet in the newest place standing, and back in the last when it goes', () => {
    const places = theAskingPlaces();
    const leaveTheRoot = places.stand('root');
    const leaveTheCard = places.stand('card');

    expect(places.read()).toBe('card');

    leaveTheCard();

    expect(places.read()).toBe('root');

    leaveTheRoot();

    expect(places.read()).toBeNull();
  });

  it('moves a place that stands again to the top', () => {
    const places = theAskingPlaces();
    const leaveTheRoot = places.stand('root');
    const leaveTheCard = places.stand('card');
    const leaveTheRootAgain = places.stand('root');

    expect(places.read()).toBe('root');

    leaveTheRootAgain();
    leaveTheRoot();

    expect(places.read()).toBe('card');

    leaveTheCard();
  });

  it('tells whoever listens each time a place stands or goes, until they stop listening', () => {
    const places = theAskingPlaces();
    const heard = jest.fn();
    const stopListening = places.subscribe(heard);
    const leave = places.stand('sheet');

    leave();

    expect(heard).toHaveBeenCalledTimes(2);

    stopListening();
    places.stand('sheet')();

    expect(heard).toHaveBeenCalledTimes(2);
  });
});
