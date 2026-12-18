import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import type { ComponentProps } from 'react';
import { fn } from 'storybook/test';

import StorybookDocsPage from '../../../.rnstorybook/StorybookDocsPage';
import TextField from '../TextField';

const InteractiveTextField = (args: ComponentProps<typeof TextField>) => {
  const [value, setValue] = useState(args.value);

  return <TextField {...args} value={value} setValue={setValue} />;
};

const meta = {
  title: 'Atoms/TextField',
  component: TextField,
  args: {
    value: '',
    setValue: fn(),
    label: 'Full name',
    placeholder: 'Enter your name',
  },
  argTypes: {
    setValue: { control: false },
    hasError: { control: 'boolean' },
    secureText: { control: 'boolean' },
    multiline: { control: 'boolean' },
  },
  render: (args) => (
    <StorybookDocsPage
      title="TextField"
      description="A labeled input with helper text and error styling for application forms.">
      <InteractiveTextField {...args} />
    </StorybookDocsPage>
  ),
} satisfies Meta<typeof TextField>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    value: 'Yohanes Bonar',
    description: 'Enter your name as it appears on your ID.',
  },
};

export const Error: Story = {
  args: {
    hasError: true,
    description: 'Name is required.',
  },
};

export const Password: Story = {
  args: {
    label: 'PIN',
    placeholder: 'Enter your PIN',
    secureText: true,
  },
};

export const Multiline: Story = {
  args: {
    label: 'Description',
    placeholder: 'Tell us more',
    multiline: true,
    numberOfLines: 3,
  },
};
