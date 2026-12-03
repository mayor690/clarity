import type { Metadata } from "next";
import { CreateForm } from "@/components/create-form";

export const metadata: Metadata = { title: "Create a market" };

export default function CreatePage() {
  return (
    <div className="space-y-8">
      <header className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Create a market</h1>
        <p className="mt-3 text-subtle">Ask a question with a clear Yes or No answer. You (or a resolver you choose) will record the outcome after trading closes.</p>
      </header>
      <CreateForm />
    </div>
  );
}
