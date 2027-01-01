import { BackButton } from "./ui";

/** Privacy, terms and account deletion. */
export default function Document({ title, updated, sections }: { title: string; updated: string; sections: [string, React.ReactNode][] }) {
  return (
    <article className="pb-12">
      <BackButton href="/" />
      <h1 className="display mt-8 text-[42px] lg:text-[54px]">{title}</h1>
      <p className="mt-3 text-[17px] text-soft">Last updated {updated}</p>
      {sections.map(([heading, body]) => (
        <section key={heading} className="mt-10">
          <h2 className="display text-[26px]">{heading}</h2>
          <div className="mt-3 space-y-3 text-[18px] leading-relaxed text-soft [&_a]:font-semibold [&_a]:text-act [&_li]:ml-5 [&_li]:list-disc">{body}</div>
        </section>
      ))}
    </article>
  );
}
