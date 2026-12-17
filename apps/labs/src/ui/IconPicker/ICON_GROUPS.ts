import { Anchor, Bell, Bird, Book, BookOpen, Bookmark, Briefcase, Brush, Building, Camera, Car, Clapperboard, Cloud, Clover, Code, Coffee, Compass, Crown, Database, Droplet, Film, Fish, Flame, Flower, Gamepad, Ghost, Gift, Globe, Headphones, Heart, Home, House, Image, Key, Leaf, Lock, MapPin, Mic, Monitor, Moon, Palette, Pizza, Plane, Popcorn, Radio, Rocket, Skull, Smartphone, Snowflake, Sparkles, Star, Sun, Tent, Trophy, Tv, User, Users, Video, Zap } from '@keyline-icons/react';
import type { Glyph } from '../Glyph';

const ICON_GROUPS: readonly { name: string; icons: readonly (readonly [string, Glyph])[] }[] = [
  { name: 'Watching and listening', icons: [['film', Film], ['clapperboard', Clapperboard], ['popcorn', Popcorn], ['tv', Tv], ['monitor', Monitor], ['headphones', Headphones], ['radio', Radio], ['mic', Mic], ['camera', Camera], ['video', Video], ['image', Image], ['gamepad', Gamepad]] },
  { name: 'Places', icons: [['home', Home], ['house', House], ['building', Building], ['map pin', MapPin], ['globe', Globe], ['compass', Compass], ['tent', Tent], ['plane', Plane], ['car', Car], ['anchor', Anchor]] },
  { name: 'Things', icons: [['book', Book], ['book open', BookOpen], ['bookmark', Bookmark], ['briefcase', Briefcase], ['gift', Gift], ['key', Key], ['lock', Lock], ['bell', Bell], ['trophy', Trophy], ['crown', Crown], ['palette', Palette], ['brush', Brush], ['code', Code], ['database', Database], ['phone', Smartphone], ['rocket', Rocket]] },
  { name: 'Nature', icons: [['sun', Sun], ['moon', Moon], ['cloud', Cloud], ['leaf', Leaf], ['flower', Flower], ['clover', Clover], ['flame', Flame], ['snowflake', Snowflake], ['droplet', Droplet], ['lightning', Zap], ['fish', Fish], ['bird', Bird]] },
  { name: 'People and feelings', icons: [['person', User], ['people', Users], ['heart', Heart], ['star', Star], ['sparkles', Sparkles], ['ghost', Ghost], ['skull', Skull], ['coffee', Coffee], ['pizza', Pizza]] },
];

export { ICON_GROUPS };
