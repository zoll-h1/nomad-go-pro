module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      // react-native-reanimated/plugin MUST be last per Reanimated v3 docs.
      'react-native-reanimated/plugin',
    ],
  };
};
