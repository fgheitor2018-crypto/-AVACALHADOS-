import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "A.E. Avacalhados - Sócio-Torcedor",
    short_name: "Avacalhados",
    start_url: "/",
    display: "standalone",
    background_color: "#0f1a3d",
    theme_color: "#0f1a3d",
    icons: [{ src: "/escudo.jpg", sizes: "640x640", type: "image/jpeg", purpose: "any" }],
  };
}
