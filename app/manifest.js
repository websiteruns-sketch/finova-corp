// Web app manifest — lets members add Finova to their home screen with the
// proper icon and brand colours (Android / Chrome; iOS uses apple-icon.png).
export default function manifest() {
  return {
    name: "Finova Corp",
    short_name: "Finova",
    description: "Building Strength Together. Personal, business and corporate banking.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#f3efe6",
    theme_color: "#1d4ed8",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/brand/finova-logo.webp", sizes: "1536x1024", type: "image/webp" },
    ],
  };
}
