import detox, { device, element, by, expect } from 'detox';

declare global {
  namespace jest {
    interface Expect {
      toBeVisible(): void;
      toExist(): void;
      toNotExist(): void;
      toHaveText(text: string): void;
      toHaveId(id: string): void;
    }
  }
}

// Extend Jest matchers
expect.extend({
  toBeVisible(received: any) {
    return received.then((el: any) => {
      if (!el) {
        return { pass: false, message: () => 'Expected element to be visible but it was not found' };
      }
      return { pass: true, message: () => 'Expected element to not be visible' };
    });
  },
});

// Global test helpers
beforeAll(async () => {
  await device.launchApp({ newInstance: true, delete: true });
});

beforeEach(async () => {
  await device.reloadReactNative();
});

afterAll(async () => {
  await device.terminateApp();
});