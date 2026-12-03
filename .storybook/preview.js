// Global settings for every story.
// - Loads globals.css, so stories use the same Tailwind tokens as the application.
// - Dark mode toolbar: adds the "dark" class to <html>, exactly like the Zustand store
//   does in the app (see @custom-variant dark in globals.css).
import { withThemeByClassName } from '@storybook/addon-themes';
import '../src/app/globals.css';

/** @type {import('@storybook/nextjs-vite').Preview} */
const preview = {
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    // The page background comes from globals.css (light and dark), not from the addon.
    backgrounds: { disable: true },
    nextjs: { appDirectory: true },
  },
  decorators: [
    withThemeByClassName({
      themes: { light: '', dark: 'dark' },
      defaultTheme: 'light',
      parentSelector: 'html',
    }),
  ],
};

export default preview;
