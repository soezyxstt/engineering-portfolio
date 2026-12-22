import "@fontsource-variable/manrope";
import "../globals.css";
import Motion from "../Motion";
import Stage3D from "../Stage3D";
import { SITE } from "../blog";
import { copy } from "../copy";
import { projects } from "../projects";

export const metadata = { metadataBase: new URL(SITE) };

const documented = projects.filter((p) => p.tier !== "build");
const info = {
  images: Object.fromEntries(documented.map((p) => [p.slug, p.image ?? ""])),
  layers: Object.fromEntries(documented.map((p) => [p.slug, p.architecture?.length ?? 3])),
  galleries: Object.fromEntries(documented.map((p) => [p.slug, (p.gallery ?? []).map((g) => g.src)])),
  table: documented.map((p) => p.image ?? ""),
};
// Before the first paint: pages are laid out as a walk only where the world can be drawn
const boot =
  'try{var g=document.createElement("canvas").getContext("webgl2");if(g){document.documentElement.dataset.gl="boot";' +
  'var l=g.getExtension("WEBGL_lose_context");l&&l.loseContext();' +
  // Scripts that never arrive must not keep the page behind the loader
  'setTimeout(function(){var d=document.documentElement.dataset;d.gl=="boot"&&!window.__world&&delete d.gl},20000)}}catch(e){}';

export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ path?: string[] }>;
}) {
  const id = (await params).path?.[0] === "id";
  return (
    <html lang={id ? "id" : "en"} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        {/* Inside a div the browser runs it while reading the page, and React leaves it alone later */}
        <div hidden dangerouslySetInnerHTML={{ __html: "<script>" + boot + "</script>" }} />
        <Stage3D info={info} loading={copy[id ? 1 : 0].loading} />
        <Motion />
        {children}
      </body>
    </html>
  );
}
