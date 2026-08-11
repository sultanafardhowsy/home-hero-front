import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="flex-1 bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
      <main className="max-w-3xl space-y-8">
        <h1 className="text-5xl font-extrabold tracking-tight text-slate-900 sm:text-6xl">
          Welcome to <span className="text-blue-600">HomeHero</span>
        </h1>
        <p className="text-xl text-slate-600">
          The trusted on-demand home service marketplace. Find verified local professionals for all your home needs.
        </p>
        
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/login">
            <Button size="lg" className="w-full sm:w-auto px-8">
              Login
            </Button>
          </Link>
          <Link href="/register">
            <Button size="lg" variant="outline" className="w-full sm:w-auto px-8">
              Register
            </Button>
          </Link>
        </div>
      </main>
    </div>
  );
}
