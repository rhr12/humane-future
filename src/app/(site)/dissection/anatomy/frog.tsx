"use client";
import { useMemo, useState } from "react";

type Part = { id: string; name: string; fill: string; d: string; fact: string; clue: string };
/** Original schematic, ventral view. Positions are simplified for learning, not to scale. */
const PARTS: Part[] = [
  { id: "lungs", name: "Lungs", fill: "#d9a2a0", d: "M146 176c-16 2-27 20-26 42 1 15 9 21 17 16 9-6 14-24 14-41 0-10-1-16-5-17zM214 176c16 2 27 20 26 42-1 15-9 21-17 16-9-6-14-24-14-41 0-10 1-16 5-17z", fact: "Two small, elastic sacs. A frog pushes air into them with its throat, because it has no diaphragm or ribs to help. It also takes in oxygen through its moist skin.", clue: "Two elastic sacs that work alongside the skin to take in oxygen." },
  { id: "heart", name: "Heart", fill: "#a8433c", d: "M180 172c10-9 25-3 24 11-1 14-13 24-24 32-11-8-23-18-24-32-1-14 14-20 24-11z", fact: "A frog’s heart has three chambers: two atria and one ventricle. A human heart has four. Blood from the lungs and from the body both pass through the single ventricle.", clue: "It has three chambers, where a human’s has four." },
  { id: "liver", name: "Liver", fill: "#7d4a35", d: "M178 220c-20-6-46-2-55 16-6 14 1 34 14 38 15 4 32-10 41-24zM184 220c20-6 46-2 54 14 7 14 1 30-13 32-16 2-33-6-41-18z", fact: "The largest organ in the body cavity, divided into lobes. It makes bile, stores energy as glycogen and helps process nutrients.", clue: "The largest organ in the cavity. It makes bile." },
  { id: "gallbladder", name: "Gallbladder", fill: "#5f8f52", d: "M176 254c7 0 11 6 10 13s-6 11-11 10-9-7-8-13 4-10 9-10z", fact: "A small green sac tucked between the lobes of the liver. It stores bile and releases it into the small intestine to help digest fat.", clue: "A small green sac that stores bile." },
  { id: "stomach", name: "Stomach", fill: "#d8b48a", d: "M232 268c13 6 18 24 12 42-6 17-22 29-39 28-7 0-9-7-3-11 14-8 17-21 15-36-1-14 4-27 15-23z", fact: "A curved muscular pouch on the frog’s left side. Frogs swallow prey whole, so the stomach does the first real work of breaking food down.", clue: "A curved pouch where whole prey begins to break down." },
  { id: "small-intestine", name: "Small intestine", fill: "#e3c3a0", d: "M201 336c-10 13-32 5-30-8 2-12 22-11 21 2-1 14-34 18-42 4-7-14 8-27 24-27 18 0 32 10 31 24-1 19-24 29-44 26-16-2-27-12-26-22l-9 1c0 17 15 30 35 32 27 3 53-11 54-35z", fact: "A long, coiled tube where most digestion and absorption happens. Adult frogs are carnivores, so theirs is short compared with that of a plant-eating tadpole.", clue: "A coiled tube where most nutrients are absorbed." },
  { id: "large-intestine", name: "Large intestine", fill: "#b98d6b", d: "M170 366c8-3 19-3 25 0 3 14-1 27-5 38h-13c-5-11-9-24-7-38z", fact: "A short, wide tube that takes water out of waste. It leads to the cloaca, a single opening shared by the digestive, urinary and reproductive systems.", clue: "A short, wide tube that recovers water and leads to the cloaca." },
  { id: "kidneys", name: "Kidneys", fill: "#8d3f4a", d: "M127 318c8-4 14 6 14 22s-3 34-11 35-12-14-11-31c0-13 2-23 8-26zM238 322c8 2 9 13 8 27-1 15-5 28-13 27s-9-16-7-31c1-13 5-24 12-23z", fact: "Two flat, dark red organs against the back wall. They filter waste from the blood. In a dissection they are hidden behind the other organs.", clue: "A pair of dark red organs that filter the blood." },
  { id: "fat-bodies", name: "Fat bodies", fill: "#e2b23f", d: "M122 288c-10-3-19 2-18 7 1 4 8 2 11 5-9 0-15 6-13 11 3 5 10-1 14 2-6 4-8 11-4 14 6 3 11-6 13-14 3-10 4-22-3-25zM246 286c10-3 18 2 17 7-1 4-7 2-10 5 8 0 14 6 12 11-3 5-10-1-13 2 5 4 7 11 3 14-6 3-11-6-12-14-3-10-4-22 3-25z", fact: "Yellow, finger-shaped stores of fat attached near the kidneys. They supply energy through hibernation and the breeding season.", clue: "Yellow, finger-shaped energy stores used in winter." },
];
const LAYERS = ["Skin", "Muscle", "Organs"] as const;

export function Frog() {
  const [layer, setLayer] = useState<(typeof LAYERS)[number]>("Organs");
  const [selected, setSelected] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<{ order: string[]; at: number; score: number; answer: string | null } | null>(null);
  const part = PARTS.find((p) => p.id === selected);
  const asked = quiz && PARTS.find((p) => p.id === quiz.order[quiz.at]);
  const ordered = useMemo(() => [...PARTS].sort((a, b) => a.name.localeCompare(b.name)), []);

  const choose = (id: string) => {
    if (!quiz) return setSelected(id);
    if (!asked || quiz.answer) return;
    setQuiz({ ...quiz, answer: id, score: quiz.score + (id === asked.id ? 1 : 0) });
  };
  const start = () => {
    setLayer("Organs");
    setSelected(null);
    setQuiz({ order: PARTS.map((p) => p.id).sort(() => Math.random() - 0.5), at: 0, score: 0, answer: null });
  };
  const highlighted = quiz ? (quiz.answer ? asked?.id : null) : selected;

  return (
    <div className="grid gap-x-14 gap-y-9 lg:grid-cols-[1fr_1fr]">
      <div>
        {!quiz && (
          <fieldset className="mb-4"><legend className="label">Layer</legend>
            <div className="inline-flex rounded-[3px] border border-control">
              {LAYERS.map((l) => <label key={l} className="cursor-pointer px-4 py-2 font-semibold has-checked:bg-brand has-checked:text-on-brand has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-[var(--focus)]"><input type="radio" name="layer" className="sr-only" checked={layer === l} onChange={() => { setLayer(l); if (l !== "Organs") setSelected(null); }} />{l}</label>)}
            </div>
          </fieldset>
        )}
        <svg viewBox="0 0 360 500" className="mx-auto w-full max-w-[30rem] rounded-[3px] bg-sunken" role="img" aria-label={layer === "Organs" ? `Diagram of a frog seen from below, showing internal organs${part && !quiz ? `. ${part.name} is highlighted` : ""}` : `Diagram of a frog seen from below, showing the ${layer.toLowerCase()} layer`}>
          <g fill={layer === "Skin" ? "#7f9c62" : "#91a878"} stroke="#4c6340" strokeWidth="2" strokeLinejoin="round">
            <path d="M118 182c-26 4-50 22-60 44-6 13-14 24-24 32-6 5-3 10 4 8l10-4-9 12c-3 6 3 9 8 4l9-10-2 14c0 6 7 7 9 1l5-19c10-22 30-38 56-40zM242 182c26 4 50 22 60 44 6 13 14 24 24 32 6 5 3 10-4 8l-10-4 9 12c3 6-3 9-8 4l-9-10 2 14c0 6-7 7-9 1l-5-19c-10-22-30-38-56-40z" />
            <path d="M124 372c-32-12-66-8-84 14-14 18-4 42 18 50 14 5 24 12 22 22-2 8-14 14-22 20-5 5 0 9 6 7l14-6-5 11c-1 6 5 7 9 2l7-12 4 13c3 5 9 3 8-3l-2-15c14-18 8-40-14-50-12-6-16-14-8-20 12-8 32-2 54 10zM236 372c32-12 66-8 84 14 14 18 4 42-18 50-14 5-24 12-22 22 2 8 14 14 22 20 5 5 0 9-6 7l-14-6 5 11c1 6-5 7-9 2l-7-12-4 13c-3 5-9 3-8-3l2-15c-14-18-8-40 14-50 12-6 16-14 8-20-12-8-32-2-54 10z" />
            <path d="M180 30c36 0 62 26 70 60 5 20 2 40-4 56 20 30 28 74 26 128-2 60-26 150-92 150S90 334 88 274c-2-54 6-98 26-128-6-16-9-36-4-56 8-34 34-60 70-60z" />
          </g>
          <ellipse cx="124" cy="72" rx="15" ry="18" fill="#c9b458" stroke="#4c6340" strokeWidth="2" /><ellipse cx="236" cy="72" rx="15" ry="18" fill="#c9b458" stroke="#4c6340" strokeWidth="2" />
          <path d="M128 118c30 22 74 22 104 0" fill="none" stroke="#4c6340" strokeWidth="2" strokeLinecap="round" />
          {layer === "Skin" && <g fill="#5f7a48" opacity=".6"><circle cx="150" cy="210" r="8" /><circle cx="210" cy="240" r="10" /><circle cx="140" cy="290" r="7" /><circle cx="205" cy="330" r="8" /><circle cx="165" cy="370" r="6" /><circle cx="232" cy="190" r="6" /></g>}
          {layer !== "Skin" && <path d="M180 156c34 0 60 12 68 34 10 28 12 60 10 92-3 52-24 126-78 126s-75-74-78-126c-2-32 0-64 10-92 8-22 34-34 68-34z" fill={layer === "Muscle" ? "#cf9187" : "#f3e3da"} stroke="#8c5a50" strokeWidth="2" />}
          {layer === "Muscle" && <g fill="none" stroke="#a5635a" strokeWidth="2"><path d="M180 158v248M108 210c24 14 48 20 72 20s48-6 72-20M104 262c26 8 50 10 76 10s50-2 76-10M108 314c24 4 48 6 72 6s48-2 72-6M124 360c18 2 38 3 56 3s38-1 56-3" /></g>}
          {layer === "Organs" && [...PARTS].sort((a) => (a.id === "kidneys" ? -1 : 1)).map((p) => (
            <path key={p.id} d={p.d} fill={p.fill} stroke={highlighted === p.id ? "#10261a" : "#4a2f27"} strokeWidth={highlighted === p.id ? 4.500 : 1.500} strokeLinejoin="round" opacity={highlighted && highlighted !== p.id ? 0.45 : 1} className="cursor-pointer transition-opacity duration-200" onClick={() => choose(p.id)}><title>{quiz ? "Organ" : p.name}</title></path>
          ))}
        </svg>
      </div>
      <div>
        {quiz ? (
          asked ? (
            <div>
              <p className="text-muted">Question {quiz.at + 1} of {quiz.order.length}</p>
              <h2 className="mt-1 text-[1.700rem]">{asked.clue}</h2>
              <p className="mt-2 text-muted">Choose from the list or the diagram.</p>
              <div className="mt-5 grid gap-2 sm:grid-cols-2">{ordered.map((p) => <button key={p.id} type="button" disabled={!!quiz.answer} onClick={() => choose(p.id)} className="btn btn-quiet justify-start">{p.name}</button>)}</div>
              <div aria-live="polite" className="mt-6">{quiz.answer && <><p className="font-semibold">{quiz.answer === asked.id ? "That’s right." : `Not quite. The answer is ${asked.name.toLowerCase()}.`}</p><p className="mt-1 text-muted">{asked.fact}</p></>}</div>
              {quiz.answer && <button type="button" className="btn mt-5" onClick={() => setQuiz({ ...quiz, at: quiz.at + 1, answer: null })}>{quiz.at + 1 < quiz.order.length ? "Next question" : "See my score"}</button>}
            </div>
          ) : (
            <div role="status"><h2 className="text-[1.700rem]">You got {quiz.score} of {quiz.order.length}.</h2><p className="mt-2 text-muted">No frogs were harmed.</p><div className="mt-5 flex gap-3"><button type="button" className="btn" onClick={start}>Try again</button><button type="button" className="btn btn-quiet" onClick={() => setQuiz(null)}>Back to exploring</button></div></div>
          )
        ) : (
          <>
            <h2 className="text-[1.500rem]">Organs</h2>
            <ul className="mt-3 grid grid-cols-2 gap-x-6 border-t border-line">
              {ordered.map((p) => <li key={p.id} className="border-b border-line"><button type="button" aria-pressed={selected === p.id} onClick={() => { setLayer("Organs"); setSelected(p.id); }} className="flex w-full items-center gap-3 py-2.5 text-left underline-offset-4 hover:underline aria-pressed:font-bold"><span aria-hidden="true" className="h-4 w-4 shrink-0 rounded-full border border-[#4a2f27]" style={{ background: p.fill }} />{p.name}</button></li>)}
            </ul>
            <div aria-live="polite" className="mt-7 min-h-40 border-l-[3px] border-sage pl-5">
              {part ? <><h3 className="text-[1.400rem]">{part.name}</h3><p className="mt-2">{part.fact}</p></> : <p className="text-muted">{layer === "Skin" ? "Frog skin is thin and moist. Oxygen passes through it, which is why clean water matters so much to frogs." : layer === "Muscle" ? "Beneath the skin, broad sheets of muscle support the belly. A pale line runs down the center, where the two sides meet." : "Choose an organ to learn what it does."}</p>}
            </div>
            <button type="button" className="btn mt-6" onClick={start}>Test yourself</button>
          </>
        )}
      </div>
    </div>
  );
}
