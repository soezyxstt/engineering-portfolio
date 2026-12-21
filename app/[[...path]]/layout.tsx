import "@fontsource-variable/manrope";
import "../globals.css";
import Motion from "../Motion";

export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ path?: string[] }>;
}) {
  return (
    <html lang={(await params).path?.[0] === "id" ? "id" : "en"}>
      <head>
        <style>
          {
            "@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }"
          }
        </style>
      </head>
      <body>
        <Motion />
        {children}
      </body>
    </html>
  );
}
