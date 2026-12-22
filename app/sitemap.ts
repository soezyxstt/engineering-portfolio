import type { MetadataRoute } from "next";
import { allPosts, postHref, SITE } from "./blog";
import { projects } from "./projects";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [
    "",
    "work/",
    "about/",
    "teaching/",
    "blog/",
    ...projects.filter((p) => p.tier !== "build").map((p) => "work/" + p.slug + "/"),
  ];
  return [
    ...["/", "/id/"].flatMap((root) => pages.map((p) => ({ url: SITE + root + p }))),
    ...allPosts().map((p) => ({
      url: SITE + postHref(p),
      lastModified: p.updated ?? p.date,
    })),
  ];
}
