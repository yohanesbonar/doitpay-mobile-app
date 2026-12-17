const iosPlatform = require('@react-native-community/cli-platform-ios');
const androidPlatform = require('@react-native-community/cli-platform-android');
const {
  bundleCommand,
  codegenCommand,
  spmCommand,
  startCommand,
} = require('@react-native/community-cli-plugin');

module.exports = {
  assets: ['./src/assets/fonts/', './src/assets/images/icon.png'],
  commands: [
    ...iosPlatform.commands,
    ...androidPlatform.commands,
    bundleCommand,
    startCommand,
    spmCommand,
    codegenCommand,
  ],
  dependencies: {
    'react-native': {
      platforms: {
        ios: null,
        android: null,
      },
    },
  },
  platforms: {
    ios: {
      projectConfig: iosPlatform.projectConfig,
      dependencyConfig: iosPlatform.dependencyConfig,
    },
    android: {
      projectConfig: androidPlatform.projectConfig,
      dependencyConfig: androidPlatform.dependencyConfig,
    },
  },
};
