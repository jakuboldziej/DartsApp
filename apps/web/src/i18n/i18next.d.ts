import type pl from './pl.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof pl };
  }
}
