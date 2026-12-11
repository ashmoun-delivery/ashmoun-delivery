import type { ConfigContext, ExpoConfig } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => {
  const { name, slug } = config;
  if (!name || !slug) throw new Error("app.json must set expo.name and expo.slug");
  return {
    ...config,
    name,
    slug,
    android: {
      ...config.android,
      config: { ...config.android?.config, googleMaps: { apiKey: process.env.GOOGLE_MAPS_API_KEY } },
    },
  };
};
