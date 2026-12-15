"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

export function Footer() {
  const pathname = usePathname();

  if (pathname?.startsWith("/admin") || pathname?.startsWith("/faculty") || pathname?.startsWith("/invoice")) {
    return null;
  }

  return (
    <footer className="bg-white border-t border-slate-100 text-slate-600 pt-16 pb-8">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-8 pb-12">
          
          {/* Brand Col */}
          <div className="lg:col-span-4 space-y-6">
            <div className="flex items-center gap-3">
              <img src="/logo.jpg" alt="My Lantern Logo" className="h-20 sm:h-24 w-auto object-contain" />
            </div>
            <p className="text-sm leading-relaxed text-slate-500 max-w-sm">
              Expert guidance for every child's unique journey. A premium child development and consultation centre.
            </p>
          </div>
          
          <div className="lg:col-span-2">
            <h3 className="text-slate-900 font-semibold mb-4 text-sm">Navigation</h3>
            <ul className="space-y-3 text-sm">
              <li><Link href="/" className="hover:text-primary transition-colors">Home</Link></li>
              <li><Link href="/academy" className="hover:text-primary transition-colors">My Lantern Academy</Link></li>
              <li><Link href="/agency" className="hover:text-primary transition-colors">My Lantern Agency</Link></li>
              <li><Link href="/categories" className="hover:text-primary transition-colors">Categories</Link></li>
              <li><Link href="/specialists" className="hover:text-primary transition-colors">Specialists</Link></li>
              <li><Link href="/programs" className="hover:text-primary transition-colors">Programs</Link></li>
              <li><Link href="/careers" className="hover:text-primary transition-colors">Become Our Faculty</Link></li>
              <li><Link href="/admin/login" className="hover:text-primary transition-colors">Faculty Portal</Link></li>
              <li><Link href="/#contact" className="hover:text-primary transition-colors">Contact</Link></li>
            </ul>
          </div>

          {/* Services Col */}
          <div className="lg:col-span-3">
            <h3 className="text-slate-900 font-semibold mb-4 text-sm">Services &amp; Categories</h3>
            <ul className="space-y-3 text-sm">
              <li><Link href="/categories/special-education" className="hover:text-primary transition-colors">Special Education</Link></li>
              <li><Link href="/categories/remedial-education" className="hover:text-primary transition-colors">Remedial Education</Link></li>
              <li><Link href="/specialists?category=Special+Educator" className="hover:text-primary transition-colors">Special Educators</Link></li>
              <li><Link href="/specialists?category=Remedial+Teacher" className="hover:text-primary transition-colors">Remedial Teachers</Link></li>
              <li><Link href="/categories/child-counselling" className="hover:text-primary transition-colors">Child Counselling</Link></li>
              <li><Link href="/categories/speech-language-support" className="hover:text-primary transition-colors">Speech &amp; Language</Link></li>
              <li><Link href="/categories/psychological-assessment" className="hover:text-primary transition-colors">Psychological Assessment</Link></li>
            </ul>
          </div>

          {/* Contact Col */}
          <div className="lg:col-span-3">
            <h3 className="text-slate-900 font-semibold mb-4 text-sm">Contact Us</h3>
            <ul className="space-y-3 text-sm">
              <li className="text-slate-500">
                <a 
                  href="https://maps.app.goo.gl/8APbA9sZBULQ66iP6?g_st=ac" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="hover:text-primary transition-colors block"
                  title="View on Google Maps"
                >
                  My Lantern Counselling Hub<br/>
                  Wandoor, Kerala 679328
                </a>
              </li>
              <li className="pt-2">
                <a href="tel:+919061757373" className="block text-primary hover:underline">90617 57373</a>
                <a href="https://wa.me/919061757373" className="block text-primary hover:underline">WhatsApp Us</a>
              </li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-slate-100 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="text-slate-400 text-xs flex flex-col md:flex-row md:items-center gap-2">
            <span>© {new Date().getFullYear()} My Lantern. All rights reserved.</span>
            <span className="hidden md:inline">•</span>
            <span>
              Conceptualized by <a href="https://technexttechnologies.in" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Technext</a>
            </span>
          </div>
          <div className="flex gap-4 text-xs text-slate-400">
            <Link href="#" className="hover:text-slate-600">Privacy Policy</Link>
            <Link href="#" className="hover:text-slate-600">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
