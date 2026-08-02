import { groupChatWarning, helpText, seedCodeBlockMessage, seedInfoMessage, startText } from '../src/messages';

describe('seedCodeBlockMessage', () => {
  it('wraps the mnemonic in its own code block and includes the word count', () => {
    const mnemonic = 'abandon ability able about above absent absorb abstract absurd abuse access accident';
    const message = seedCodeBlockMessage(12, mnemonic);

    expect(message).toContain('12\\-word');
    expect(message).toContain('```\n' + mnemonic + '\n```');
  });
});

describe('seedInfoMessage', () => {
  it('mentions the auto-delete countdown when enabled', () => {
    const message = seedInfoMessage(60);

    expect(message).toContain('60s');
    expect(message).toContain('SECURITY WARNING');
  });

  it('explains auto-delete is disabled when set to 0', () => {
    const message = seedInfoMessage(0);

    expect(message).toContain('Auto\\-delete is disabled');
  });
});

describe('static text templates', () => {
  it('are non-empty and mention core commands and warnings', () => {
    expect(groupChatWarning.length).toBeGreaterThan(0);
    expect(startText).toContain('/12');
    expect(helpText).toContain('SECURITY WARNING');
  });
});
