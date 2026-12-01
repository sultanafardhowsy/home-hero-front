"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Zap, Droplet, Wrench, ThermometerSun, Hammer, Key, CheckCircle2 } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { bnDigits } from "@/lib/i18n";

const backgrounds = [
  "url('/home_hero_bg.png')",
  "url('/home_hero_bg_2.jpg')"
];

// Icons for the six popular services; their names and descriptions come from translations.
const serviceIcons = [Zap, Droplet, Wrench, ThermometerSun, Hammer, Key];

export default function Home() {
  const { t, language } = useLanguage();
  const h = t.home;
  const [currentBg, setCurrentBg] = useState(0);
  const router = useRouter();
  const [q, setQ] = useState("");
  const [area, setArea] = useState("");
  const search = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (area.trim()) params.set("area", area.trim());
    router.push(`/search${params.toString() ? `?${params}` : ""}`);
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentBg((prev) => (prev + 1) % backgrounds.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex flex-col w-full">
      {/* Hero Section */}
      <section 
        className="min-h-[80vh] bg-cover bg-center bg-no-repeat flex flex-col justify-start items-start p-8 md:p-24 transition-all duration-1000 ease-in-out relative"
        style={{ backgroundImage: backgrounds[currentBg] }}
      >
        <div className="absolute inset-0 bg-black/10 z-0"></div>
        <main className="max-w-2xl space-y-8 mt-4 md:mt-12 bg-white/70 backdrop-blur-md p-8 md:p-10 rounded-3xl shadow-xl border border-white/40 text-left relative z-10">
          <h1 className="text-5xl font-extrabold tracking-tight text-slate-900 sm:text-6xl">
            {h.welcome} <span className="text-teal-700">HomeHero</span>
          </h1>
          <p className="text-xl text-slate-800 font-medium leading-relaxed">
            {h.heroText}
          </p>

          <form onSubmit={search} role="search" className="flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-md ring-1 ring-slate-200 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input
                aria-label={t.pub.search}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t.pub.heroSearchPlaceholder}
                className="w-full rounded-xl bg-transparent py-3 pl-10 pr-3 text-slate-900 outline-none placeholder:text-slate-400"
              />
            </div>
            <input
              aria-label={t.pub.serviceArea}
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder={t.pub.areaPlaceholder}
              className="rounded-xl bg-slate-50 px-3 py-3 text-slate-900 outline-none placeholder:text-slate-400 sm:w-44"
            />
            <Button type="submit" size="lg" className="rounded-xl px-6 font-semibold">
              {t.pub.search}
            </Button>
          </form>
          
          <div className="flex flex-col sm:flex-row items-center justify-start gap-4 pt-4">
            <Link href="/login" className="w-full sm:w-auto">
              <Button size="lg" className="w-full px-8 shadow-md hover:shadow-lg transition-all text-lg font-semibold">
                {h.login}
              </Button>
            </Link>
            <Link href="/register" className="w-full sm:w-auto">
              <Button size="lg" variant="outline" className="w-full px-8 bg-white/50 border-slate-300 text-slate-800 hover:bg-white hover:text-slate-900 shadow-sm text-lg font-semibold">
                {h.register}
              </Button>
            </Link>
          </div>
        </main>
      </section>

      {/* Popular Services Grid */}
      <section className="py-24 px-6 md:px-12 lg:px-24 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-slate-900 mb-4">{h.popularTitle}</h2>
            <p className="text-xl text-slate-600 max-w-2xl mx-auto">{h.popularText}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {h.services.map((service, idx) => {
              const Icon = serviceIcons[idx] ?? Wrench;
              return (
              <Link key={idx} href="/services" className="flex flex-col">
                <div className="p-8 h-full rounded-2xl border border-slate-200 shadow-sm hover:shadow-xl hover:border-teal-200 transition-all bg-white flex flex-col items-center text-center group cursor-pointer">
                  <div className="h-20 w-20 bg-teal-50 text-teal-600 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-teal-600 group-hover:text-white transition-colors shadow-sm">
                    <Icon size={36} />
                  </div>
                  <h3 className="text-2xl font-bold mb-3 text-slate-900">{service.name}</h3>
                  <p className="text-slate-600 mb-6">{service.desc}</p>
                  <Button variant="ghost" className="mt-auto text-teal-600 font-semibold group-hover:bg-teal-50">{h.bookNow} &rarr;</Button>
                </div>
              </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      {/* Footer-teal background behind white step cards (cards keep the original colors) */}
      <section className="py-24 px-6 md:px-12 lg:px-24 bg-teal-600">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl font-bold text-center mb-16 text-white">{h.howTitle}</h2>
          <div className="flex flex-col md:flex-row gap-8 relative">
            {/* Connecting Line */}
            <div className="hidden md:block absolute top-1/2 left-[10%] right-[10%] h-0.5 bg-teal-400 z-0"></div>

            {h.steps.map((item, idx) => (
              <div
                key={idx}
                className="flex-1 flex flex-col items-center text-center relative z-10 bg-white rounded-2xl p-8 shadow-xl transition-transform hover:-translate-y-1"
              >
                <div className="w-16 h-16 bg-teal-600 text-white rounded-full flex items-center justify-center text-2xl font-bold mb-8 shadow-xl ring-8 ring-teal-50">
                  {language === "bn" ? bnDigits(idx + 1) : idx + 1}
                </div>
                <h3 className="text-2xl font-bold mb-4 text-slate-900">{item.title}</h3>
                <p className="text-slate-600 text-lg leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Home Hero? */}
      <section className="py-24 px-6 md:px-12 lg:px-24 bg-white">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-16">
          <div className="flex-1 space-y-10">
            <h2 className="text-4xl font-bold text-slate-900 mb-4">{h.whyTitle}</h2>
            
            <div className="space-y-8">
              {h.why.map((item, idx) => (
                <div key={idx} className="flex gap-5">
                  <div className="flex-shrink-0 mt-1">
                    <div className="w-10 h-10 rounded-full bg-teal-100 text-teal-600 flex items-center justify-center shadow-sm">
                      <CheckCircle2 size={24} />
                    </div>
                  </div>
                  <div>
                    <h4 className="text-xl font-bold text-slate-900 mb-2">{item.title}</h4>
                    <p className="text-slate-600 text-lg">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex-1 w-full">
            <div className="aspect-[4/3] bg-slate-200 rounded-[2rem] overflow-hidden relative shadow-2xl">
              <div className="absolute inset-0 bg-teal-900/10 mix-blend-overlay z-10"></div>
              <img src="/home_hero_bg_2.jpg" alt={h.imageAlt} className="w-full h-full object-cover" />
            </div>
          </div>
        </div>
      </section>

      {/* Social Proof (Testimonials) & Stats */}
      <section className="py-24 px-6 md:px-12 lg:px-24 bg-teal-600 text-white relative overflow-hidden">
        {/* Abstract Background element */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-white opacity-5 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2"></div>
        
        <div className="max-w-4xl mx-auto text-center space-y-12 relative z-10">
          <div className="flex justify-center mb-6">
            {[...Array(5)].map((_, i) => (
              <svg key={i} className="w-8 h-8 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            ))}
          </div>
          <h2 className="text-3xl md:text-4xl font-medium leading-relaxed italic">
            &ldquo;{h.testimonial}&rdquo;
          </h2>
          <p className="text-xl font-semibold opacity-90">{h.testimonialBy}</p>
          
          <div className="pt-16 border-t border-white/20 grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-8">
            {h.stats.map((stat) => (
              <div key={stat.label}>
                <div className="text-5xl font-extrabold mb-3">{stat.value}</div>
                <div className="text-lg opacity-90 font-medium">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dual CTA */}
      <section className="py-16 md:py-24 px-6 md:px-12 lg:px-24 bg-slate-100">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12">
          {/* Teal Card 1 */}
          <div className="bg-teal-700 text-white p-10 md:p-16 rounded-3xl shadow-xl border border-teal-600 hover:shadow-2xl transition-all flex flex-col justify-between items-center text-center relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-2xl transform translate-x-1/3 -translate-y-1/3 pointer-events-none"></div>
            <div className="relative z-10 space-y-6">
              <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight">{h.cta1Title}</h2>
              <p className="text-lg md:text-xl text-teal-100 max-w-md mx-auto leading-relaxed">
                {h.cta1Text}
              </p>
            </div>
            <div className="relative z-10 pt-8 w-full sm:w-auto">
              <Link href="/services">
                <Button size="lg" className="w-full sm:w-auto bg-white text-teal-900 hover:bg-teal-50 px-10 py-7 text-lg font-bold rounded-full shadow-lg transition-transform group-hover:scale-105">
                  {h.cta1Button}
                </Button>
              </Link>
            </div>
          </div>

          {/* Teal Card 2 */}
          <div className="bg-teal-800 text-white p-10 md:p-16 rounded-3xl shadow-xl border border-teal-700 hover:shadow-2xl transition-all flex flex-col justify-between items-center text-center relative overflow-hidden group">
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/5 rounded-full blur-2xl transform -translate-x-1/3 translate-y-1/3 pointer-events-none"></div>
            <div className="relative z-10 space-y-6">
              <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight">{h.cta2Title}</h2>
              <p className="text-lg md:text-xl text-teal-100 max-w-md mx-auto leading-relaxed">
                {h.cta2Text}
              </p>
            </div>
            <div className="relative z-10 pt-8 w-full sm:w-auto">
              <Link href="/register">
                <Button size="lg" variant="outline" className="w-full sm:w-auto border-2 border-white text-white hover:bg-white/10 px-10 py-7 text-lg font-bold rounded-full bg-transparent shadow-sm transition-transform group-hover:scale-105">
                  {h.cta2Button}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
      
      {/* Footer */}
      <footer className="bg-teal-600 text-white py-16 px-6 md:px-12 lg:px-24">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 mb-16">
          <div className="lg:col-span-2">
            <h3 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
              <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-teal-600 shadow-sm">
                <Hammer size={18} />
              </div>
              Home Hero
            </h3>
            <p className="mb-6 max-w-sm leading-relaxed text-teal-50">{h.footerText}</p>
            {/* App Badges Placeholder */}
            <div className="flex gap-4">
              <div className="h-12 w-36 bg-teal-700 rounded-lg border border-teal-500 flex items-center justify-center text-white text-sm font-semibold hover:bg-teal-800 hover:border-teal-400 shadow-sm cursor-pointer transition-colors">
                {h.appStore}
              </div>
              <div className="h-12 w-36 bg-teal-700 rounded-lg border border-teal-500 flex items-center justify-center text-white text-sm font-semibold hover:bg-teal-800 hover:border-teal-400 shadow-sm cursor-pointer transition-colors">
                {h.googlePlay}
              </div>
            </div>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-6 text-lg">{h.company}</h4>
            <ul className="space-y-4">
              {h.companyLinks.map((label) => (
                <li key={label}><Link href="#" className="text-teal-50 hover:text-white transition-colors">{label}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-6 text-lg">{h.servicesHeading}</h4>
            <ul className="space-y-4">
              {h.serviceLinks.map((label) => (
                <li key={label}><Link href="/services" className="text-teal-50 hover:text-white transition-colors">{label}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-6 text-lg">{h.support}</h4>
            <ul className="space-y-4">
              {h.supportLinks.map((label) => (
                <li key={label}><Link href="#" className="text-teal-50 hover:text-white transition-colors">{label}</Link></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto pt-8 border-t border-teal-500 flex flex-col md:flex-row justify-between items-center gap-4 text-teal-100">
          <p>{h.rights}</p>
          <div className="flex space-x-8">
            <Link href="#" className="text-teal-100 hover:text-white transition-colors">{h.privacy}</Link>
            <Link href="#" className="text-teal-100 hover:text-white transition-colors">{h.terms}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
