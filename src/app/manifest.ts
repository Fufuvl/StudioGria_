import { MetadataRoute } from "next";

// /manifest.webmanifest: 24 Kas 2026 taramasinda 404 donuyordu.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Studio Gria",
    short_name: "Studio Gria",
    description: "Büyükçekmece merkezli sosyal medya ve reklam ajansı.",
    start_url: "/",
    display: "browser",
    background_color: "#ffffff",
    theme_color: "#16181d",
    lang: "tr-TR",
    icons: [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
  };
}
