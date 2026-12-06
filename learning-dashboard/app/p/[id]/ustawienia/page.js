import Link from 'next/link';
import { notFound } from 'next/navigation';
import { listProjectDefs, scanProject } from '@/lib/scan';
import { readIntent, INTENT_FIELDS, INTENT_FILE } from '@/lib/intent';
import IntentForm from './IntentForm';

export const dynamic = 'force-dynamic';

export default async function ProjectSettings({ params }) {
  const { id } = await params;
  const def = listProjectDefs().defs.find((d) => d.id === id);
  if (!def) notFound();
  const project = scanProject(def);
  const intent = readIntent(project);
  return (
    <>
      <p><Link href={`/p/${project.id}`}>← {project.name}</Link></p>
      <h1>⚙ Ustawienia nauki – {project.name}</h1>
      <p className="muted small">
        Claude czyta te ustawienia przy każdym generowaniu tematu. Zapisują się w <code>{project.path}\{INTENT_FILE}</code>.
        Instrukcje wspólne dla wszystkich projektów (jak pisać temat) edytujesz w <Link href="/ustawienia">ustawieniach aplikacji</Link>.
      </p>
      <IntentForm projectId={project.id} fields={INTENT_FIELDS} initial={intent.values} />
    </>
  );
}
