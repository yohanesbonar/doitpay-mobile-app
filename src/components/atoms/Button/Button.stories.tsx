import type { Meta, StoryObj } from '@storybook/react-native';
import { fn } from 'storybook/test';

import StorybookDocsPage from '../../../../.rnstorybook/StorybookDocsPage';
import { colors } from '../../../theme/colors';
import Button from './index';

const meta = {
  title: 'Atoms/Button',
  component: Button,
  args: {
    onPress: fn(),
    title: 'Continue',
    color: colors.light.primary,
    type: 'regular',
    textColor: 'white',
  },
  argTypes: {
    color: { control: 'color' },
    type: { control: 'select', options: ['regular', 'withIcon'] },
    textColor: { control: 'radio', options: ['white', 'black'] },
  },
  render: (args) => (
    <StorybookDocsPage
      title="Button"
      description="A primary app action with regular, loading, and disabled states.">
      <Button {...args} />
    </StorybookDocsPage>
  ),
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Loading: Story = {
  args: {
    loading: true,
  },
};

export const Disabled: Story = {
  args: {
    disable: true,
  },
};

export const Outlined: Story = {
  args: {
    borderColor: colors.light.primary,
    color: colors.light.white,
    textColor: 'black',
  },
};
