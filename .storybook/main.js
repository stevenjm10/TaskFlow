// Storybook configuration: catalogue of the TaskFlow design system (src/components/ui).
// Framework @storybook/nextjs-vite: Next.js support (next/image, next/link, next/navigation)
// running on Vite. Tailwind CSS is picked up from postcss.config.mjs.
// Run: npm run storybook (http://localhost:6006) · npm run build-storybook (storybook-static/)

/** @type {import('@storybook/nextjs-vite').StorybookConfig} */
const config = {
  stories: ['../src/**/*.stories.@(js|jsx|mjs)'],
  addons: [
    '@storybook/addon-docs', // autodocs pages with props tables
    '@storybook/addon-a11y', // accessibility panel (axe) for every story
    '@storybook/addon-themes', // light / dark toolbar
  ],
  framework: {
    name: '@storybook/nextjs-vite',
    options: {},
  },
  core: {
    disableTelemetry: true,
  },
  // The project writes JSX in .js files (Next.js convention). Vite's dev-server dependency
  // scan uses esbuild with the "js" loader by default and fails on JSX, so it is told to
  // parse .js files as JSX. The production build (build-storybook) is not affected.
  async viteFinal(viteConfig) {
    const { mergeConfig } = await import('vite');
    return mergeConfig(viteConfig, {
      optimizeDeps: {
        esbuildOptions: { loader: { '.js': 'jsx' } },
      },
    });
  },
};

export default config;
