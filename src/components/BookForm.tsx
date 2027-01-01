"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, ImageUp, Star } from "lucide-react";
import { toast } from "sonner";
import { moveTo, STAGES, stageOf, type ARC, type NewARCData, type Stage } from "@/lib/books";
import { shrinkCover } from "@/lib/cover";
import { findInCatalogue, type FoundBook } from "@/lib/lookup";
import BookCover from "./BookCover";
import { BackButton, Field, fieldInput, primaryButton, quietButton, Select } from "./ui";

const EMPTY: NewARCData = { title: "", author: "", deadline: "", readingStatus: "To Read", reviewStatus: "Not Started", progress: 0, rating: 0 };

/** Suggestions while typing a new title. Stays quiet when offline or when nothing is found. */
function useSuggestions(title: string, enabled: boolean) {
  const [found, setFound] = useState<{ text: string; books: FoundBook[] }>({ text: "", books: [] });
  const text = title.trim();
  useEffect(() => {
    if (!enabled || text.length < 3) return;
    const request = new AbortController();
    const timer = setTimeout(() => {
      findInCatalogue(text, request.signal).then((books) => setFound({ text, books }), () => {});
    }, 450);
    return () => { clearTimeout(timer); request.abort(); };
  }, [text, enabled]);
  return enabled && found.text === text ? found.books : [];
}

export default function BookForm({ book, onSave }: { book?: ARC; onSave: (data: NewARCData) => Promise<void> }) {
  const router = useRouter();
  const [form, setForm] = useState<NewARCData>(book ?? EMPTY);
  const [stage, setStage] = useState<Stage>(book ? stageOf(book) : "to-read");
  const [chosen, setChosen] = useState("");
  const suggestions = useSuggestions(form.title, !book && form.title !== chosen);
  const back = book ? `/book?id=${book.id}` : "/";

  const set = (patch: Partial<NewARCData>) => setForm((current) => ({ ...current, ...patch }));
  const text = (name: "title" | "author" | "deadline" | "releaseDate" | "dateReceived" | "dateFinished" | "reviewLink" | "goodreadsUrl" | "storygraphUrl" | "amazonUrl" | "notes") => ({
    value: form[name] ?? "",
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set({ [name]: event.target.value }),
  });

  const pickCover = async (file?: File) => {
    if (!file) return;
    try {
      set({ coverUrl: await shrinkCover(file) });
    } catch {
      toast.error("Couldn't open that picture", { description: "Try a JPG or PNG." });
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const moved = book && stageOf(book) === stage ? {} : moveTo(form as ARC, stage);
    const data: NewARCData = {
      title: form.title.trim(), author: form.author.trim(), deadline: form.deadline,
      readingStatus: form.readingStatus, reviewStatus: form.reviewStatus, progress: form.progress ?? 0, rating: form.rating ?? 0,
      coverUrl: form.coverUrl?.trim() ?? "", releaseDate: form.releaseDate ?? "", dateReceived: form.dateReceived ?? "", dateFinished: form.dateFinished ?? "",
      notes: form.notes?.trim() ?? "", reviewLink: form.reviewLink?.trim() ?? "", goodreadsUrl: form.goodreadsUrl?.trim() ?? "", storygraphUrl: form.storygraphUrl?.trim() ?? "", amazonUrl: form.amazonUrl?.trim() ?? "",
      ...moved,
    };
    await onSave(data);
    toast(book ? "Saved" : `${data.title} added`);
    router.replace(back, { transitionTypes: ["down"] });
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-4">
      <div className="mb-8 grid grid-cols-[48px_1fr_48px] items-center gap-3">
        <BackButton href={back} close label="Cancel" />
        <h1 className="display text-center text-[25px]">{book ? "Edit book" : "New book"}</h1>
      </div>

      <div className="flex items-end gap-5 pb-4">
        <BookCover title={form.title || "Title"} author={form.author || "Author"} coverUrl={form.coverUrl} className="w-[30%] max-w-[170px]" />
        <label className="min-w-0 flex-1">
          <span className="text-[17px] text-soft">What&apos;s it called?</span>
          <textarea required autoFocus={!book} rows={1} maxLength={200} placeholder="Title" {...text("title")} onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} className="display mt-1 field-sizing-content block max-h-[4.5em] w-full resize-none border-b-2 border-raised bg-transparent pb-2 text-[32px] outline-none placeholder:text-soft/50 focus:border-act lg:text-[42px]" />
        </label>
      </div>

      {suggestions.length > 0 && (
        <div className="rounded-[28px] bg-card p-4">
          <p className="px-2 pt-1 pb-3 text-base text-soft">Is it one of these?</p>
          {suggestions.map((found) => (
            <button key={found.key} type="button" onClick={() => { setChosen(found.title); set({ title: found.title, author: found.author || form.author, coverUrl: found.coverUrl ?? form.coverUrl }); }} className="flex w-full items-center gap-4 rounded-[20px] p-2 text-left transition hover:bg-raised">
              <BookCover title={found.title} author={found.author} coverUrl={found.coverUrl} className="w-12" />
              <span className="min-w-0"><span className="block truncate text-[18px] font-semibold">{found.title}</span><span className="block truncate text-base text-soft">{found.author}</span></span>
            </button>
          ))}
        </div>
      )}

      <Field label="Who wrote it?"><input required maxLength={200} placeholder="Author" {...text("author")} className={fieldInput} /></Field>
      <Field label="When is the review due?"><input required type="date" {...text("deadline")} className={fieldInput} /></Field>

      <details open={!!book} className="group pt-2">
        <summary className="flex h-14 items-center justify-between rounded-full px-2 text-[18px] font-semibold">
          {book ? "Everything else" : "Add more details"} <ChevronDown className="size-6 text-soft transition group-open:rotate-180" />
        </summary>
        <div className="space-y-4 pt-3">
          <div className="px-2">
            <p className="mb-3 text-[17px] text-soft">Where is it now?</p>
            <Select aria-label="Where is it now?" value={stage} onChange={(event) => setStage(event.target.value as Stage)} className="[&>select]:bg-card">
              {STAGES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </Select>
          </div>
          {stage === "reading" && <Field label="Percent read"><input type="number" inputMode="numeric" min={0} max={99} value={form.progress || ""} placeholder="0" onChange={(event) => set({ progress: Math.min(99, Math.max(0, Math.round(Number(event.target.value)))) })} className={fieldInput} /></Field>}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className={`${quietButton} min-h-[92px]! cursor-pointer rounded-[24px]! bg-card! focus-within:outline-3 focus-within:outline-act`}>
              <ImageUp className="size-6" /> {form.coverUrl ? "Change cover" : "Add a cover"}
              <input type="file" accept="image/*" onChange={(event) => void pickCover(event.target.files?.[0])} className="sr-only" />
            </label>
            {form.coverUrl
              ? <button type="button" onClick={() => set({ coverUrl: "" })} className={`${quietButton} min-h-[92px]! rounded-[24px]! bg-card!`}>Remove cover</button>
              : <Field label="Or paste a picture link"><input type="url" placeholder="https://" onBlur={(event) => event.target.validity.valid && set({ coverUrl: event.target.value })} className={fieldInput} /></Field>}
            <Field label="Release date"><input type="date" {...text("releaseDate")} className={fieldInput} /></Field>
            <Field label="Date you got it"><input type="date" {...text("dateReceived")} className={fieldInput} /></Field>
          </div>

          {["to-review", "sent", "posted"].includes(stage) && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Date you finished it"><input type="date" {...text("dateFinished")} className={fieldInput} /></Field>
              <div className="rounded-[24px] bg-card px-6 py-5">
                <p className="text-[15px] text-soft">Rating</p>
                <div role="group" aria-label="Rating" className="-ml-2 flex">
                  {[1, 2, 3, 4, 5].map((star) => <button key={star} type="button" onClick={() => set({ rating: star === form.rating ? 0 : star })} aria-label={`${star} ${star === 1 ? "star" : "stars"}`} aria-pressed={star === form.rating} className="grid size-11 place-items-center"><Star className={`size-7 ${star <= (form.rating || 0) ? "fill-gold text-gold" : "text-soft"}`} /></button>)}
                </div>
              </div>
              <Field label="Link to your review"><input type="url" placeholder="https://" {...text("reviewLink")} className={fieldInput} /></Field>
              <Field label="Goodreads"><input type="url" placeholder="https://" {...text("goodreadsUrl")} className={fieldInput} /></Field>
              <Field label="StoryGraph"><input type="url" placeholder="https://" {...text("storygraphUrl")} className={fieldInput} /></Field>
              <Field label="Amazon"><input type="url" placeholder="https://" {...text("amazonUrl")} className={fieldInput} /></Field>
            </div>
          )}
          <Field label="Notes"><textarea rows={4} maxLength={10000} placeholder="Thoughts, quotes, names to remember" {...text("notes")} className={`${fieldInput} field-sizing-content min-h-28 resize-none text-[18px] leading-relaxed font-normal!`} /></Field>
        </div>
      </details>

      <div className="pt-4"><button className={primaryButton}>{book ? "Save changes" : "Add book"}</button></div>
    </form>
  );
}
