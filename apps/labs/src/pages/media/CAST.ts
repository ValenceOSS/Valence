import type { Person } from '@ValenceLabs/screens/media/Person.types';

const CAST: readonly Person[] = [
  { name: 'Ryan Gosling', role: 'K' },
  { name: 'Harrison Ford', role: 'Rick Deckard' },
  { name: 'Ana de Armas', role: 'Joi' },
  { name: 'Sylvia Hoeks', role: 'Luv' },
  { name: 'Robin Wright', role: 'Lt. Joshi' },
  { name: 'Jared Leto', role: 'Niander Wallace' },
  { name: 'Dave Bautista', role: 'Sapper Morton' },
  { name: 'Mackenzie Davis', role: 'Mariette' },
  { name: 'Carla Juri', role: 'Dr. Ana Stelline' },
  { name: 'Lennie James', role: 'Mister Cotton' },
].map((person) => ({ ...person, href: '#/screen-title' }));

export { CAST };
