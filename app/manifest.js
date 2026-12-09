// Web app manifest — lets members add North Wind to their home screen with the
// proper icon and brand colours (Android / Chrome; iOS uses apple-icon.png).
export default function manifest() {
  return {
    name: "North Wind",
    short_name: "North Wind",
    description: "Building Strength Together. Personal, business and corporate banking.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#f3efe6",
    theme_color: "#1d4ed8",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
