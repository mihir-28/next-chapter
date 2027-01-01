"use client";

import BookForm from "@/components/BookForm";
import { useDatabase } from "@/context/DatabaseContext";

export default function AddPage() {
  const { addARC } = useDatabase();
  return <><title>New book | Next Chapter</title><BookForm onSave={addARC} /></>;
}
