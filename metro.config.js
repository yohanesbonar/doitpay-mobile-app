const { withStorybook } = require('@storybook/react-native/metro/withStorybook');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const { withNativeWind } = require('nativewind/metro');

const defaultConfig = getDefaultConfig(__dirname);
const {
  resolver: { sourceExts, assetExts },
} = defaultConfig;

const svgConfig = {
  transformer: {
    babelTransformerPath: require.resolve('react-native-svg-transformer/react-native'),
  },
  resolver: {
    assetExts: assetExts.filter((ext) => ext !== 'svg'),
    sourceExts: [...sourceExts, 'svg'],
  },
};

const finalConfig = mergeConfig(defaultConfig, svgConfig);

module.exports = withStorybook(withNativeWind(finalConfig, { input: './global.css' }), {
  enabled: process.env.STORYBOOK_ENABLED === 'true',
  liteMode: true,
});
