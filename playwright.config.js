// @ts-check
const { defineConfig, devices } = require('@playwright/test');

// Testy Yoru Garage. Projekt działa samodzielnie: własny serwer (serve.py) na porcie 4318.
// Z tego folderu: npm test. Z folderu nadrzędnego portfolio: npm run test:yoru.
module.exports = defineConfig({
  testDir: './tests',
  timeout: 30_000,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4318/',
    locale: 'pl-PL',
    timezoneId: 'Europe/Warsaw',
  },
  projects: [
    {
      name: 'mobile',
      use: {
        ...devices['Pixel 7'],
        browserName: 'chromium',
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: 'desktop',
      use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: {
    command: 'python serve.py 4318',
    url: 'http://localhost:4318/',
    reuseExistingServer: true,
  },
});
