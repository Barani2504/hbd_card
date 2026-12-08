import type { StageId } from '../scenes/sceneTypes';

export interface ChapterContent {
  id: 'dark-room' | 'empty-room' | 'hallway' | 'gift';
  stepLabel: string;
  hotspotLabel: string;
  linesBefore: string[];
  linesAfter?: string[];
  actionLabelBefore: string;
  actionLabelAfter?: string;
}

export const STAGE_LABELS: Record<StageId, string> = {
  hero: 'Welcome Hero Stage',
  'dark-room': 'Chapter 1: The Dark Room',
  'empty-room': 'Chapter 2: The Empty Room',
  hallway: 'Chapter 3: The Spooky Hallway',
  gift: 'Chapter 4: The Surprise Gift',
  celebration: 'Birthday Celebration and Candles',
  letter: 'Birthday Letter',
  finale: 'Make a Wish Finale',
};

export const CHAPTER_CONTENT: Record<ChapterContent['id'], ChapterContent> = {
  'dark-room': {
    id: 'dark-room',
    stepLabel: 'The Dark Room',
    hotspotLabel: 'Tap the bulb',
    linesBefore: [
      'Hey! Why is it so dark here?',
      '{name}, can you switch on the lights?',
    ],
    linesAfter: [
      'There we go! Warm light fills the room.',
      'Ready to look around?',
    ],
    actionLabelBefore: 'Switch On the Light',
    actionLabelAfter: 'Continue to Room',
  },
  'empty-room': {
    id: 'empty-room',
    stepLabel: 'The Empty Room',
    hotspotLabel: 'Open door',
    linesBefore: [
      'Wait—why is it so empty in here?',
      'Let’s open the door and see if anyone is outside.',
    ],
    linesAfter: [
      'The door swings open to the hallway…',
      'Let’s step outside and take a look.',
    ],
    actionLabelBefore: 'Open the Door',
    actionLabelAfter: 'Step into Hallway',
  },
  hallway: {
    id: 'hallway',
    stepLabel: 'The Spooky Hallway',
    hotspotLabel: 'Return inside',
    linesBefore: [
      'Whoa—a friendly ghost is floating right outside the room!',
      'Let’s go back inside the room and lock the door!',
    ],
    actionLabelBefore: 'Go Back Inside',
  },
  gift: {
    id: 'gift',
    stepLabel: 'The Surprise Gift',
    hotspotLabel: 'Unwrap gift',
    linesBefore: [
      'Phew—door locked safely behind us!',
      'Look on the floor: {name}, a glowing gift is waiting inside the room!',
    ],
    linesAfter: [
      'A burst of starlight! Now bring out the birthday cake inside the room…',
      'Everything is set for your celebration!',
    ],
    actionLabelBefore: 'Unwrap the Gift',
    actionLabelAfter: 'Reveal Celebration',
  },
};

export const CELEBRATION_COPY = {
  litPrompt: 'The birthday candles are glowing! Blow into your microphone or tap to blow them out.',
  blownPrompt: 'Candles blown out! Make a silent wish while the fireworks fly.',
  micListening: 'Listening for breath…',
  micDenied: 'Microphone permission was declined — tap Blow Out Candles instead!',
  micUnsupported: 'Microphone blow detection is unavailable here — tap Blow Out Candles.',
};

export const FINALE_COPY = {
  badge: '✦ Make a Birthday Wish',
  subtitle: 'Close your eyes, send a wish to the stars, or jump back to any chapter.',
  wishToast: 'Wish made! Officially sent up to the stars.',
  shareCopied: 'Canonical link copied to clipboard!',
  shareSuccess: 'Birthday card shared!',
  shareIdle: 'Ready to share whenever you like.',
};
