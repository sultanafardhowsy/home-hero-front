"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import {
  Home,
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  User,
  Sun,
  Moon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/language-provider";
import NotificationBell from "@/components/NotificationBell";
import LanguageMenu from "@/components/LanguageMenu";
import { apiFetch, getStoredUser, StoredUser } from "@/lib/api";

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [user, setUser] = useState<{ role: string; name: string } | null>(null);
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const { t } = useLanguage();

  // Avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  // Sync user from localStorage
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error("Failed to parse user", e);
        setUser(null);
      }
    } else {
      setUser(null);
    }
  }, [pathname]);

  // Once per page load, ask the server who we are. If an admin changed this
  // account's role (or its name changed), update the saved login and move to the
  // right dashboard, so nobody has to log out and back in.
  useEffect(() => {
    const stored = getStoredUser();
    if (!stored?.token) return;
    let cancelled = false;
    apiFetch<{ _id: string; name: string; email: string; role: StoredUser["role"] }>("/api/auth/me")
      .then((me) => {
        if (cancelled || !me?.role) return;
        if (me.role === stored.role && me.name === stored.name && me.email === stored.email) return;
        const updated: StoredUser = { ...stored, name: me.name, email: me.email, role: me.role };
        localStorage.setItem("user", JSON.stringify(updated));
        setUser(updated);
        const section = window.location.pathname.split("/")[2];
        if (window.location.pathname.startsWith("/dashboard/") && ["customer", "provider", "admin"].includes(section || "") && section !== me.role) {
          router.replace(`/dashboard/${me.role}`);
        }
      })
      .catch(() => undefined); // an ended session is handled by apiFetch
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (isMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMenuOpen]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setIsMenuOpen(false);
    router.push("/");
  };

  const navLinks = [
    { name: t.pub.navSearch, href: "/search" },
    { name: t.nav.services, href: "/services" },
    { name: t.nav.pricing, href: "/pricing" },
    { name: t.nav.aiEstimator, href: "/ai-estimator" },
  ];

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return (
    <nav className="print:hidden bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <div className="bg-teal-600 p-1.5 rounded-lg group-hover:bg-teal-700 transition-colors">
              <Home className="h-5 w-5 text-white" />
            </div>
            <span className="font-bold text-xl text-slate-900 dark:text-white tracking-tight">
              HomeHero
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "px-3 py-2 rounded-md text-sm font-medium transition-colors",
                  isActive(link.href)
                    ? "text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/50"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
                )}
              >
                {link.name}
              </Link>
            ))}
          </div>

          {/* Desktop Auth + Toggles */}
          <div className="hidden md:flex items-center gap-2">
            {/* Language Toggle */}
            {mounted && <LanguageMenu />}

            {/* Theme Toggle */}
            {mounted && (
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                className="h-9 w-9"
                aria-label={t.ui.toggleTheme}
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4 text-slate-300" />
                ) : (
                  <Moon className="h-4 w-4 text-slate-600" />
                )}
              </Button>
            )}

            {user ? (
              <>
                <NotificationBell key={user.name} media="(min-width: 768px)" />
                <Link href={`/dashboard/${user.role}`}>
                  <Button variant="ghost" size="sm" className="gap-2">
                    <LayoutDashboard className="h-4 w-4" />
                    {t.nav.dashboard}
                  </Button>
                </Link>

                <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-700">
                  <Link href="/account" title={t.sec.account} className="flex items-center gap-2 rounded-lg px-1 text-sm text-slate-700 hover:text-teal-700 dark:text-slate-200">
                    <div className="h-8 w-8 rounded-full bg-teal-100 dark:bg-teal-900/50 flex items-center justify-center">
                      <User className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                    </div>
                    <span className="font-medium max-w-[120px] truncate">
                      {user.name}
                    </span>
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleLogout}
                    className="gap-1.5"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    {t.nav.logout}
                  </Button>
                </div>
              </>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm">
                    {t.nav.login}
                  </Button>
                </Link>
                <Link href="/register">
                  <Button size="sm" className="bg-teal-600 hover:bg-teal-700 text-white">
                    {t.nav.signup}
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu button + Toggles */}
          <div className="md:hidden flex items-center gap-1">
            {mounted && user && <NotificationBell key={user.name} media="(max-width: 767px)" />}
            {mounted && <LanguageMenu compact />}

            {mounted && (
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                className="h-9 w-9"
                aria-label={t.ui.toggleTheme}
              >
                {theme === "dark" ? (
                  <Sun className="h-5 w-5" />
                ) : (
                  <Moon className="h-5 w-5" />
                )}
              </Button>
            )}

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              aria-label={isMenuOpen ? t.ui.closeMenu : t.ui.openMenu}
              aria-expanded={isMenuOpen}
            >
              {isMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <div
        className={cn(
          "md:hidden overflow-hidden transition-all duration-300 ease-in-out border-t border-slate-200 dark:border-slate-800",
          isMenuOpen
            ? "max-h-[500px] opacity-100"
            : "max-h-0 opacity-0 border-t-0"
        )}
      >
        <div className="px-4 pt-3 pb-4 space-y-1 bg-white dark:bg-slate-950">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setIsMenuOpen(false)}
              className={cn(
                "block px-3 py-2.5 rounded-lg text-base font-medium transition-colors",
                isActive(link.href)
                  ? "bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400"
                  : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              )}
            >
              {link.name}
            </Link>
          ))}

          <div className="pt-4 mt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            {user ? (
              <>
                <div className="px-3 py-2 flex items-center gap-3">
                  <div className="h-9 w-9 rounded-full bg-teal-100 dark:bg-teal-900/50 flex items-center justify-center">
                    <User className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      {user.name}
                    </p>
                    <Link href="/account" onClick={() => setIsMenuOpen(false)} className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-300">
                      {t.sec.account}
                    </Link>
                  </div>
                </div>

                <Link
                  href={`/dashboard/${user.role}`}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <Button variant="outline" className="w-full justify-start gap-2">
                    <LayoutDashboard className="h-4 w-4" />
                    {t.nav.dashboard}
                  </Button>
                </Link>

                <Button
                  variant="ghost"
                  className="w-full justify-start gap-2 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30"
                  onClick={handleLogout}
                >
                  <LogOut className="h-4 w-4" />
                  {t.nav.logout}
                </Button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setIsMenuOpen(false)}>
                  <Button variant="outline" className="w-full">
                    {t.nav.login}
                  </Button>
                </Link>
                <Link href="/register" onClick={() => setIsMenuOpen(false)}>
                  <Button className="w-full bg-teal-600 hover:bg-teal-700 text-white">
                    {t.nav.signup}
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}