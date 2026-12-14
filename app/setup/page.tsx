import Link from "next/link";
import { universities } from "@/lib/universities";
import { SetupForm } from "./SetupForm";

export const metadata = { title: "Institution setup · AcademiA+" };

/**
 * First-run page for a university that has just received the platform.
 *
 * There is deliberately no student sign-up anywhere in the product: accounts
 * are issued by the registrar. This page exists once per university to create
 * the administrator who will do that issuing.
 */
export default function SetupPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center px-5 py-10">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0b4a8f]">
        Institution setup
      </p>
      <h1 className="mt-2 text-2xl font-semibold text-slate-900">
        Create the first administrator
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">
        Use this once, when your university receives AcademiA+. It works only
        while no administrator exists for the selected university. Afterwards,
        every student and teacher is registered by that administrator, and this
        page refuses to create another one.
      </p>
      <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[12px] leading-relaxed text-slate-600">
        Students do not register themselves. The administrator enters each
        student&apos;s name, roll number and details, then hands over the login.
      </p>

      <SetupForm
        universities={universities.map((university) => ({
          slug: university.slug,
          name: university.name,
          domains: university.domains,
        }))}
      />

      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link href="/signin" className="font-medium text-[#0b4a8f] underline">
          Sign in
        </Link>
      </p>
    </main>
  );
}
