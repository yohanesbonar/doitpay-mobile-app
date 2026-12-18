import type { Meta, StoryObj } from '@storybook/react-native';
import { fn } from 'storybook/test';

import Button from './ButtonBase';
import { colors } from '../../../theme/colors';
import StorybookDocsPage from '../../../../.rnstorybook/StorybookDocsPage';

const meta = {
  title: 'Atoms/Button/Base',
  component: Button,
  render: (args) => (
    <StorybookDocsPage
      title="Button"
      description="A flexible button for screen actions. Explore color, outline, and disabled states.">
      <Button {...args} />
    </StorybookDocsPage>
  ),
  args: {
    onPress: fn(),
    isTextCentered: true,
  },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    title: 'Continue',
    bgColor: colors.light.primary,
    textColor: colors.light.white,
  },
};

export const Outlined: Story = {
  args: {
    title: 'Cancel',
    isOutlined: true,
    textColor: colors.light.primary,
  },
};

export const Disabled: Story = {
  args: {
    title: 'Continue',
    disabled: true,
  },
};
