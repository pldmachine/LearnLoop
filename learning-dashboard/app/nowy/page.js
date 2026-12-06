import Link from 'next/link';
import { listProjectDefs } from '@/lib/scan';
import { readIntent, INTENT_FIELDS } from '@/lib/intent';
import { getNewProjectJob, findSkillFile } from '@/lib/newProject';
import NewProjectForm from './NewProjectForm';

export const dynamic = 'force-dynamic';

export default function NewProjectPage() {
  // Podpowiedzi z istniejących projektów: styl i długość zwykle są te same (tło zależy od dziedziny).
  const prefill = {};
  for (const d of listProjectDefs().defs) {
    const { values } = readIntent(d);
    for (const id of ['styl', 'dlugosc']) if (!prefill[id] && values[id]) prefill[id] = values[id];
  }
  const skill = findSkillFile();
  return (
    <>
      <p><Link href="/">← Projekty</Link></p>
      <h1>✨ Nowy projekt nauki</h1>
      <p className="muted small">
        Dowolna dziedzina: technologia, język obcy (np. angielski), muzyka, matematyka… Claude założy bazę wiedzy według skilla <b>nauka-technologii</b>
        dopasowanego do dziedziny: plan z poziomami A1–C1 i postępem %, komendy, testy i ćwiczenia, a w trybie nauki także słownik i pierwszy rozdział. Projekt pojawi się w panelu, gdy skończy (zwykle 5–15 minut).
        Ustawienia zapiszą się w <code>intencja.md</code> nowego projektu, więc później zmienisz je w „⚙ Ustawienia nauki”.
        {!skill && <span className="warn"> Nie znaleziono pliku skilla – Claude dostanie instrukcje zastępcze.</span>}
      </p>
      <NewProjectForm fields={INTENT_FIELDS} prefill={prefill} initialJob={getNewProjectJob()} />
    </>
  );
}
