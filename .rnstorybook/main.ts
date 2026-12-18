import type { StorybookConfig } from '@storybook/react-native';

const main: StorybookConfig = {
  stories: ['../src/components/atoms/**/*.stories.?(ts|tsx|js|jsx)'],
};

export default main;
