import Link from "next/link";
import { DATA_DISCLAIMER } from "@/lib/constants";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-neutral-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-neutral-950 text-white font-display text-xs font-bold">
                L
              </span>
              <span className="font-display text-base font-bold tracking-tight text-neutral-950">
                LAUE
              </span>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-neutral-600">
              Transforming individual voices into organized collective insights across communities worldwide.
            </p>
            <p className="max-w-md text-xs leading-relaxed text-neutral-500">
              {DATA_DISCLAIMER}
            </p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-950">
              Platform
            </h4>
            <ul className="space-y-2 text-sm text-neutral-600">
              <li>
                <Link href="/explore" className="hover:text-neutral-950 transition-colors">
                  Explore Issues
                </Link>
              </li>
              <li>
                <Link href="/countries" className="hover:text-neutral-950 transition-colors">
                  Country Overview
                </Link>
              </li>
              <li>
                <Link href="/submit" className="hover:text-neutral-950 transition-colors">
                  Share a Problem
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="hover:text-neutral-950 transition-colors">
                  How It Works
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-950">
              Organization
            </h4>
            <ul className="space-y-2 text-sm text-neutral-600">
              <li>
                <Link href="/about" className="hover:text-neutral-950 transition-colors">
                  About
                </Link>
              </li>
              <li>
                <Link href="/mission" className="hover:text-neutral-950 transition-colors">
                  Our Mission
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-neutral-950 transition-colors">
                  Privacy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-neutral-950 transition-colors">
                  Terms
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-neutral-950 transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-950">
              Connect
            </h4>
            <ul className="space-y-2 text-sm text-neutral-600">
              <li>
                <a
                  href="https://x.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-neutral-950 transition-colors"
                >
                  X (Twitter)
                </a>
              </li>
              <li>
                <a
                  href="https://linkedin.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-neutral-950 transition-colors"
                >
                  LinkedIn
                </a>
              </li>
              <li>
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-neutral-950 transition-colors"
                >
                  GitHub
                </a>
              </li>
              <li className="pt-2">
                <Link
                  href="/admin/login"
                  className="text-xs text-neutral-400 hover:text-neutral-700 transition-colors"
                >
                  Administrator Workspace
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-neutral-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-neutral-500">
            © 2026 LAUE Civic Technology Platform. Built for transparent collective insight.
          </p>
          <p className="text-xs text-neutral-400">
            ISO 3166-1 alpha-2 compliant international filtering
          </p>
        </div>
      </div>
    </footer>
  );
}
