"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import BookForm from "@/components/BookForm";
import { Loading, primaryButton } from "@/components/ui";
import { useDatabase } from "@/context/DatabaseContext";

function EditBook() {
  const id = useSearchParams().get("id");
  const { arcs, updateARC } = useDatabase();
  const book = arcs.find((item) => item.id === id);
  if (!book) return <><h1 className="display mt-10 mb-8 text-[34px]">This book isn&apos;t here</h1><Link href="/library" className={primaryButton}>Go to your library</Link></>;
  return <><title>{`Edit ${book.title} | Next Chapter`}</title><BookForm key={book.id} book={book} onSave={(data) => updateARC(book.id, data)} /></>;
}

export default function EditPage() {
  return <Suspense fallback={<Loading />}><EditBook /></Suspense>;
}
