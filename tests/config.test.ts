describe('config', () => {
  const ORIGINAL_ENV = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...ORIGINAL_ENV };
  });

  afterAll(() => {
    process.env = ORIGINAL_ENV;
  });

  it('throws when BOT_TOKEN is missing', () => {
    delete process.env.BOT_TOKEN;

    expect(() => require('../src/config')).toThrow(/BOT_TOKEN/);
  });

  it('loads BOT_TOKEN and defaults AUTO_DELETE_SECONDS when unset', () => {
    process.env.BOT_TOKEN = 'test-token';
    delete process.env.AUTO_DELETE_SECONDS;

    const { config } = require('../src/config');

    expect(config.botToken).toBe('test-token');
    expect(config.autoDeleteSeconds).toBe(60);
  });

  it('respects a custom AUTO_DELETE_SECONDS', () => {
    process.env.BOT_TOKEN = 'test-token';
    process.env.AUTO_DELETE_SECONDS = '10';

    const { config } = require('../src/config');

    expect(config.autoDeleteSeconds).toBe(10);
  });
});
