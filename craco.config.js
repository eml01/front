/* eslint-disable @typescript-eslint/no-var-requires */
const CracoLessPlugin = require('craco-less');
const CracoAliasPlugin = require('craco-alias');
const { ProvidePlugin } = require('webpack');

module.exports = {
  webpack: {
    configure: (webpackConfig, { env }) => {
      // Production: hidden source maps, uploaded to Sentry then deleted by `npm run sentry:sourcemaps`
      // (security — never served to the public). Dev: keep source-map for debugging.
      webpackConfig.devtool = env === 'production' ? 'hidden-source-map' : 'source-map';
      // Leaflet plugins (leaflet.markercluster, leaflet-extra-markers) read `L` from window at call time,
      // so any page script redefining `window.L` broke the maps. Bind them to the bundled leaflet instead.
      webpackConfig.plugins.push(new ProvidePlugin({ L: 'leaflet' }));
      return webpackConfig;
    },
  },
  plugins: [
    {
      plugin: CracoLessPlugin,
      options: {
        lessLoaderOptions: {
          lessOptions: {
            modifyVars: {
              '@primary-color': '#29313F',
              '@height-base': '30px',
              '@font-size-base': '13px',
              '@font-size-sm': '10px',
              '@font-family': "'Poppins', -apple-system, BlinkMacSystemFont, sans-serif",
              '@btn-primary-bg': '#00A651',
              '@btn-font-weight': 800,
              '@btn-default-border': '#00A651',
              '@btn-default-color': '#00A651',
              '@btn-font-size-sm': '12px',
              '@btn-shadow': 'none',
              '@btn-primary-shadow': 'none',
              '@btn-text-shadow': 'none',
              '@border-radius-base': '3px',
              '@border-color-base': '#E2E6EF',
              '@radio-button-color': '@primary-color',
              '@text-selection-bg': '#DCDCDC',
              '@table-header-bg': '#F7F9FF',
              '@table-selected-row-bg': '#F3FEF8',
              '@dropdown-menu-bg': '#F7F7F7',
              '@back-top-bg': 'white',
              '@badge-color': '#00A651',
              '@form-element-background': '#f7f8fb',
              '@input-bg': '@form-element-background',
              '@input-color': '#626a7c',
              '@select-background': '@form-element-background',
              '@picker-bg': '@form-element-background',
            },
            javascriptEnabled: true,
          },
        },
      },
    },
    {
      plugin: CracoAliasPlugin,
      options: {
        baseUrl: './src',
        source: 'tsconfig',
        tsConfigPath: './tsconfig.extend.json',
      },
    },
  ],
};
