import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../src/theme/ThemeProvider';
import Typography from '../src/theme/typography';

type StorybookDocsPageProps = {
  title: string;
  description: string;
  children: ReactNode;
};

const StorybookDocsPage = ({ title, description, children }: StorybookDocsPageProps) => {
  const { colors } = useTheme();

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.description, { color: colors.description }]}>{description}</Text>
      <View
        style={[
          styles.preview,
          { backgroundColor: colors.white, borderColor: colors.borderColor },
        ]}>
        {children}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    gap: 16,
    padding: 24,
  },
  title: {
    fontFamily: Typography.BOLD,
    fontSize: 24,
  },
  description: {
    fontFamily: Typography.REGULAR,
    fontSize: 14,
    lineHeight: 21,
  },
  preview: {
    alignItems: 'stretch',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 180,
    padding: 24,
    width: '100%',
  },
});

export default StorybookDocsPage;
