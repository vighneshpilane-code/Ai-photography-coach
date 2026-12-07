import React from "react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { CoachStudio } from "@/features/coach/coach-studio";

export default function CoachAppPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main id="main-content" className="pb-safe flex-1">
        <CoachStudio />
      </main>
      <Footer />
    </div>
  );
}
