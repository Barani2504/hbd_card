export type StageId =
  | 'hero'
  | 'dark-room'
  | 'empty-room'
  | 'hallway'
  | 'gift'
  | 'celebration'
  | 'letter'
  | 'finale';

export const STAGE_ORDER: StageId[] = [
  'hero',
  'dark-room',
  'empty-room',
  'hallway',
  'gift',
  'celebration',
  'letter',
  'finale',
];

export const STORY_CHAPTERS: StageId[] = ['dark-room', 'empty-room', 'hallway', 'gift'];
