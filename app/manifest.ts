import type { MetadataRoute } from "next";

// Makes the app installable (home screen, own window). No service worker on purpose: updates keep
// arriving the normal way (UpdateNotice), and lessons need the network for Python anyway.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Python in 15",
    short_name: "Python in 15",
    description: "Learn Python one small step at a time.",
    start_url: "/",
    display: "standalone",
    background_color: "#faf9f6",
    theme_color: "#faf9f6",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
