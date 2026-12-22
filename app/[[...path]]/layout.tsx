import "@fontsource-variable/manrope";
import "../globals.css";
import Motion from "../Motion";
import Stage3D from "../Stage3D";
import { SITE } from "../blog";

export const metadata = { metadataBase: new URL(SITE) };

export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ path?: string[] }>;
}) {
  return (
    <html lang={(await params).path?.[0] === "id" ? "id" : "en"} data-scroll-behavior="smooth">
      <body>
        <Stage3D />
        <Motion />
        {children}
      </body>
    </html>
  );
}
