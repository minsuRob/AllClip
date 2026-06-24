import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Extends app.json. For the GitHub Pages build we inject a web baseUrl
 * (the project is served under /AllClip/) via ALLCLIP_WEB_BASE_URL. Local dev,
 * native, and the Electron build leave it unset so assets resolve at the root.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const baseUrl = process.env.ALLCLIP_WEB_BASE_URL;
  return {
    ...(config as ExpoConfig),
    experiments: {
      ...config.experiments,
      ...(baseUrl ? { baseUrl } : {}),
    },
  };
};
