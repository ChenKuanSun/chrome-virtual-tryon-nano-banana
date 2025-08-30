const path = require('path');
const CopyWebpackPlugin = require('copy-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const ZipPlugin = require('zip-webpack-plugin');

module.exports = (env, argv) => {
  const isProduction = argv.mode === 'production';
  
  return {
    entry: {
      background: './src/background.ts',
      content: './src/content.ts',
      popup: './src/popup.ts'
    },
    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: '[name].js',
      clean: true
    },
    module: {
      rules: [
        {
          test: /\.tsx?$/,
          use: 'ts-loader',
          exclude: /node_modules/
        },
        {
          test: /\.css$/,
          use: [MiniCssExtractPlugin.loader, 'css-loader']
        }
      ]
    },
    resolve: {
      extensions: ['.tsx', '.ts', '.js'],
      alias: {
        '@utils': path.resolve(__dirname, 'src/utils'),
        '@types': path.resolve(__dirname, 'src/types')
      }
    },
    performance: {
      maxAssetSize: 300000, // 300KB
      maxEntrypointSize: 300000,
      hints: 'warning'
    },
    plugins: [
      new MiniCssExtractPlugin({
        filename: '[name].css'
      }),
      new CopyWebpackPlugin({
        patterns: [
          { from: 'src/manifest.json', to: 'manifest.json' },
          { from: 'src/popup.html', to: 'popup.html' },
          { from: 'src/affiora.png', to: 'affiora.png' },
          { from: 'src/icons', to: 'icons', noErrorOnMissing: true },
          { from: 'src/assets', to: 'assets', noErrorOnMissing: true }
        ]
      }),
      ...(isProduction ? [
        new ZipPlugin({
          filename: 'virtual-tryon-extension.zip',
          exclude: [/\.map$/]
        })
      ] : [])
    ],
    devtool: isProduction ? false : 'source-map',
    optimization: {
      minimize: isProduction,
      splitChunks: {
        chunks(chunk) {
          // Don't split background.js chunks - keep all dependencies together
          return chunk.name !== 'background';
        },
        cacheGroups: {
          vendor: {
            test: /[\\/]node_modules[\\/]/,
            name: 'vendors',
            chunks: 'all',
            enforce: true,
            // Only apply to popup and content, not background
            chunks(chunk) {
              return chunk.name !== 'background';
            }
          },
          common: {
            name: 'common',
            minChunks: 2,
            chunks: 'all',
            enforce: true,
            // Only apply to popup and content, not background
            chunks(chunk) {
              return chunk.name !== 'background';
            }
          }
        }
      },
      usedExports: true,
      sideEffects: false
    }
  };
};
