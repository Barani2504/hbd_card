import { describe, expect, it } from 'vitest';
import {
  baseCardConfig,
  formatMessageTemplate,
  getCanonicalShareUrl,
  mergeCardConfig,
} from './card.config';

describe('card.config', () => {
  it('configures Friend, 1996, Your Dear Friend, Bob, and Dec 12 2026 IST countdown defaults', () => {
    expect(baseCardConfig.name).toBe('Friend');
    expect(baseCardConfig.birthYear).toBe(1996);
    expect(baseCardConfig.senderName).toBe('Your Dear Friend, Bob');
    expect(baseCardConfig.birthdayDate).toBe('2026-12-12');
    expect(baseCardConfig.timezone).toBe('Asia/Kolkata');
    expect(baseCardConfig.photoUrl).toBe('/birthday-photo.jpg');
  });

  it('merges runtime JSON overrides cleanly without preview bypasses', () => {
    const withJson = mergeCardConfig(baseCardConfig, {
      name: 'Sam',
      birthdayDate: '2028-04-10',
      theme: 'dark',
    });
    expect(withJson.config.name).toBe('Sam');
    expect(withJson.config.birthdayDate).toBe('2028-04-10');
    expect(withJson.config.theme).toBe('dark');
    expect(withJson.config.senderName).toBe('Your Dear Friend, Bob');
  });

  it('formats {name} and escaped newlines in message templates', () => {
    expect(formatMessageTemplate('Happy day, {name}!\\nEnjoy it.', 'Jordan')).toBe(
      'Happy day, Jordan!\nEnjoy it.'
    );
    expect(formatMessageTemplate('Hi {NAME}', '   ')).toBe('Hi Friend');
  });

  it('strips temporary query params and #party hash from canonical share URLs', () => {
    expect(
      getCanonicalShareUrl(
        'https://card.example.com/view?preview=1&date=2099-01-01&name=Test&keep=1#party'
      )
    ).toBe('https://card.example.com/view?keep=1');

    expect(getCanonicalShareUrl('https://card.example.com/#section')).toBe(
      'https://card.example.com/#section'
    );
  });
});
