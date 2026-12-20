import type { Config } from 'svgo';

const config: Config = {
  plugins: [
    {
      name: 'removeAttrs',
      params: {
        attrs: '(fill|stroke)',
      },
    },
  ],
};

export default config;
