import { ImageResponse } from "next/og";
import { renderReportSocialCard } from "./social-card";

export const alt = "Industry Report Library by Ye Htet Aung — 12 industry sectors, one research collection";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(renderReportSocialCard(), size);
}
