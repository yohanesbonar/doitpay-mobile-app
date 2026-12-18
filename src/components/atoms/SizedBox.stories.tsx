import type { Meta, StoryObj } from '@storybook/react-native';
import { Text, View } from 'react-native';

import StorybookDocsPage from '../../../.rnstorybook/StorybookDocsPage';
import SizedBox from '../SizedBox';

const meta = {
  title: 'Atoms/SizedBox',
  component: SizedBox,
  args: {
    width: 24,
    height: 24,
  },
  argTypes: {
    width: { control: { type: 'number', min: 0, max: 64, step: 4 } },
    height: { control: { type: 'number', min: 0, max: 64, step: 4 } },
  },
  render: ({ width, height }) => (
    <StorybookDocsPage
      title="SizedBox"
      description="A small spacer for adjusting horizontal and vertical gaps between elements.">
      <View style={{ gap: 24 }}>
        <View style={{ alignItems: 'center', flexDirection: 'row' }}>
          <View style={styles.block}>
            <Text style={styles.blockText}>Item</Text>
          </View>
          <SizedBox width={width} height={0} />
          <View style={styles.block}>
            <Text style={styles.blockText}>Item</Text>
          </View>
        </View>
        <View style={{ alignItems: 'center' }}>
          <View style={styles.block}>
            <Text style={styles.blockText}>Item</Text>
          </View>
          <SizedBox width={0} height={height} />
          <View style={styles.block}>
            <Text style={styles.blockText}>Item</Text>
          </View>
        </View>
      </View>
    </StorybookDocsPage>
  ),
} satisfies Meta<typeof SizedBox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

const styles = {
  block: {
    alignItems: 'center' as const,
    backgroundColor: '#3981FF',
    borderRadius: 6,
    height: 36,
    justifyContent: 'center' as const,
    width: 72,
  },
  blockText: {
    color: '#FFFFFF',
    fontSize: 12,
  },
};
