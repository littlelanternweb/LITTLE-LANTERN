"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Calendar, Users, Briefcase, LogOut, LayoutDashboard, UserCircle, CreditCard, BarChart, Mail, Menu, X, Settings, Image as ImageIcon, Sparkles, Calculator, ClipboardList } from "lucide-react";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { signOut } from "next-auth/react";

export function AdminSidebar({ session }: { session: any }) {
  const pathname = usePathname();
  const role = session.user?.role;
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = [
    { name: "Dashboard", href: "/admin", icon: LayoutDashboard, permission: PERMISSIONS.DASHBOARD_VIEW },
    { name: "Appointments", href: "/admin/appointments", icon: Calendar, permission: PERMISSIONS.APPOINTMENTS_VIEW },
    { name: "Programs", href: "/admin/programs", icon: Sparkles, permission: PERMISSIONS.PROGRAMS_VIEW },
    { name: "Specialists", href: "/admin/specialists", icon: Users, permission: PERMISSIONS.SPECIALISTS_VIEW },
    { name: "Customers", href: "/admin/customers", icon: UserCircle, permission: PERMISSIONS.CUSTOMERS_VIEW },
    { name: "CRM / Leads", href: "/admin/crm", icon: ClipboardList, permission: PERMISSIONS.CRM_VIEW },
    { name: "Payments", href: "/admin/payments", icon: CreditCard, permission: PERMISSIONS.PAYMENTS_VIEW },
    { name: "Job Openings", href: "/admin/openings", icon: Briefcase, permission: PERMISSIONS.APPLICATIONS_VIEW },
    { name: "Applications", href: "/admin/jobs", icon: Users, permission: PERMISSIONS.APPLICATIONS_VIEW },
    { name: "Reports", href: "/admin/reports", icon: BarChart, permission: PERMISSIONS.REPORTS_VIEW },
    { name: "Accounting", href: "/admin/accounting", icon: Calculator, permission: PERMISSIONS.DASHBOARD_VIEW, superAdminOnly: true },
    { name: "Users", href: "/admin/users", icon: Users, permission: PERMISSIONS.ADMIN_USERS_MANAGE },
    { name: "System Settings", href: "/admin/settings/email", icon: Settings, permission: PERMISSIONS.SETTINGS_MANAGE },
    { name: "Subscription Fees", href: "/admin/settings/fees", icon: CreditCard, permission: PERMISSIONS.SETTINGS_MANAGE },
    { name: "Posters", href: "/admin/posters", icon: ImageIcon, permission: PERMISSIONS.SETTINGS_MANAGE },
    { name: "Gallery", href: "/admin/gallery", icon: ImageIcon, permission: PERMISSIONS.GALLERY_VIEW },
  ];

  const sidebarContent = (
    <>
      <div className="p-6 border-b border-slate-100 flex items-center justify-between">
        <Link href="/admin" className="flex items-center gap-3 text-slate-900 group" onClick={() => setMobileOpen(false)}>
          <div className="relative h-12 w-40 transition-shadow">
            <Image src="/logo.jpg" alt="My Lantern Logo" fill className="object-contain object-left" />
          </div>
        </Link>
        <button onClick={() => setMobileOpen(false)} className="md:hidden p-2 text-slate-500 hover:text-slate-900 bg-slate-100 rounded-full">
          <X className="w-4 h-4" />
        </button>
      </div>
      
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto scrollbar-hide">
        <p className="px-3 text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">Main Menu</p>
        {links.map((link) => {
          if (!hasPermission(role, link.permission)) return null;
          if ((link as any).superAdminOnly && role !== "SUPER_ADMIN") return null;
          const isActive = pathname === link.href || (pathname.startsWith(link.href) && link.href !== "/admin");
          const Icon = link.icon;
          
          return (
            <Link 
              key={link.name} 
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 text-[14px] font-medium rounded-xl transition-all duration-200 group relative",
                isActive 
                  ? "bg-[#D1FAE5] text-primary shadow-sm" 
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              )}
            >
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-[#047857] rounded-r-full" />
              )}
              <Icon className={cn("w-4 h-4 transition-colors", isActive ? "text-primary" : "text-slate-400 group-hover:text-slate-900")} /> 
              {link.name}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-100 bg-white">
        <div className="flex items-center gap-3 px-3 py-3 mb-2 rounded-xl bg-[#FCFBF9] border border-slate-100">
          <div className="w-10 h-10 rounded-full bg-[#E7E5E4] border border-[#D6D3D1] flex items-center justify-center text-slate-900 font-semibold text-lg shrink-0">
            {session.user?.name?.charAt(0)}
          </div>
          <div className="min-w-0 flex-1">
            <Link href="/admin/profile" onClick={() => setMobileOpen(false)} className="font-medium text-slate-900 text-sm hover:text-primary transition-colors truncate block">{session.user?.name}</Link>
            <p className="text-[11px] uppercase tracking-wider text-primary font-semibold truncate">{role}</p>
          </div>
        </div>
        <button onClick={() => signOut({ callbackUrl: '/admin/login' })} className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium rounded-xl text-[#78716C] hover:bg-[#FEF2F2] hover:text-[#991B1B] transition-colors border border-transparent hover:border-[#FEE2E2]">
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 bg-white border-b border-slate-100 p-4 flex items-center justify-between shadow-sm z-40">
        <div className="flex items-center gap-3">
          <button onClick={() => setMobileOpen(true)} className="p-1.5 -ml-1.5 text-slate-600 hover:text-slate-900 rounded-md hover:bg-slate-100">
            <Menu className="w-6 h-6" />
          </button>
          <div className="relative h-8 w-32">
            <Image src="/logo.jpg" alt="My Lantern Logo" fill className="object-contain object-left" />
          </div>
        </div>
        <button onClick={() => signOut({ callbackUrl: '/admin/login' })} className="text-slate-400 hover:text-slate-900">
          <LogOut className="w-5 h-5" />
        </button>
      </div>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="relative w-[280px] bg-white h-full shadow-2xl flex flex-col transform transition-transform duration-300">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-100 text-slate-600 flex-shrink-0 hidden md:flex flex-col shadow-[4px_0_24px_rgba(0,0,0,0.02)] z-10 h-screen sticky top-0">
        {sidebarContent}
      </aside>
    </>
  );
}
