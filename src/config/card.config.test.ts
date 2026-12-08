import { describe, expect, it } from 'vitest';
import {
  baseCardConfig,
  formatMessageTemplate,
  getCanonicalShareUrl,
  mergeCardConfig,
} from './card.config';

describe('card.config', () => {
  it('keeps Friend, 1996, and empty birthdayDate defaults in base config', () => {
    expect(baseCardConfig.name).toBe('Friend');
    expect(baseCardConfig.birthYear).toBe(1996);
    expect(baseCardConfig.birthdayDate).toBe('');
  });

  it('merges runtime JSON, query overrides, and hash flags in priority order', () => {
    const withJson = mergeCardConfig(baseCardConfig, {
      name: 'Sam',
      birthdayDate: '2028-04-10',
      theme: 'dark',
    });
    expect(withJson.config.name).toBe('Sam');
    expect(withJson.config.birthdayDate).toBe('2028-04-10');
    expect(withJson.config.theme).toBe('dark');
    expect(withJson.queryPreview).toBe(false);

    const withQuery = mergeCardConfig(
      baseCardConfig,
      { name: 'Sam', birthdayDate: '2028-04-10' },
      '?name=Maya&date=none&preview=1',
      '#party'
    );
    expect(withQuery.config.name).toBe('Maya');
    expect(withQuery.config.birthdayDate).toBe('');
    expect(withQuery.queryPreview).toBe(true);
    expect(withQuery.hashPreview).toBe(true);
  });

  it('formats {name} and escaped newlines in message templates', () => {
    expect(formatMessageTemplate('Happy day, {name}!\\nEnjoy it.', 'Jordan')).toBe(
      'Happy day, Jordan!\nEnjoy it.'
    );
    expect(formatMessageTemplate('Hi {NAME}', '   ')).toBe('Hi Friend');
  });

  it('strips temporary preview parameters and #party hash from shared URLs', () => {
    expect(
      getCanonicalShareUrl('https://card.example.com/view?preview=1&date=2099-01-01&name=Test&keep=1#party')
    ).toBe('https://card.example.com/view?keep=1');

    expect(getCanonicalShareUrl('https://card.example.com/#section')).toBe(
      'https://card.example.com/#section'
    );
  });
});
