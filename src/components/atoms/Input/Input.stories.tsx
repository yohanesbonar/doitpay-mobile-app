import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import type { ComponentProps } from 'react';
import { fn } from 'storybook/test';

import StorybookDocsPage from '../../../../.rnstorybook/StorybookDocsPage';
import Input from './index';

const InteractiveInput = (args: ComponentProps<typeof Input>) => {
  const [value, setValue] = useState(args.value ?? '');

  const handleChangeText = (text: string) => {
    setValue(text);
    args.onChangeText?.(text);
  };

  const handleClear = () => {
    setValue('');
    args.onPressClear?.();
  };

  return (
    <Input {...args} value={value} onChangeText={handleChangeText} onPressClear={handleClear} />
  );
};

const meta = {
  title: 'Atoms/Input',
  component: Input,
  args: {
    onChangeText: fn(),
    onPressClear: fn(),
    placeholder: 'Search by name, ID, or amount',
  },
  argTypes: {
    onChangeText: { control: false },
    onPressClear: { control: false },
    showSearchIcon: { control: 'boolean' },
    showClearIcon: { control: 'boolean' },
  },
  render: (args) => (
    <StorybookDocsPage
      title="Input"
      description="A basic field for search and short text entry, with optional search and clear icons.">
      <InteractiveInput {...args} />
    </StorybookDocsPage>
  ),
} satisfies Meta<typeof Input>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Search: Story = {
  args: {
    showSearchIcon: true,
    showClearIcon: true,
    value: 'DoitPay',
  },
};

export const Disabled: Story = {
  args: {
    editable: false,
    value: 'Read only',
  },
};
