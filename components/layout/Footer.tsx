import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-callout">
        <h2>Let’s build the whole system.</h2>
        <div className="footer-callout-side">
          <p>
            Open to software engineering, full-stack, backend, AI product, and product-engineering conversations.
          </p>
          <a href="mailto:soezyxst@gmail.com" className="button button-primary">
            soezyxst@gmail.com <ArrowUpRight size={17} />
          </a>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="footer-brand">
          <Link href="/" className="brand" aria-label="Adi Haditya Nursyam, home">
            <BrandMark />
          </Link>
          <p>© {new Date().getFullYear()} Adi Haditya Nursyam</p>
        </div>
        <nav aria-label="Footer navigation">
          <a href="https://github.com/soezyxstt" target="_blank" rel="noreferrer">
            GitHub
          </a>
          <a href="https://www.linkedin.com/in/adihnursyam/" target="_blank" rel="noreferrer">
            LinkedIn
          </a>
          <Link href="/archive">Archive</Link>
          <Link href="/resume">Résumé</Link>
        </nav>
      </div>
    </footer>
  );
}
