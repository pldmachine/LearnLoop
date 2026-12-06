import Link from 'next/link';
import { notFound } from 'next/navigation';
import { listProjectDefs, scanProject, getIntervals } from '@/lib/scan';
import { getAllIterations, getActiveTopic } from '@/lib/db';
import { formatDuration } from '@/lib/format';
import ProjectTopics from './ProjectTopics';
import { contentIndex, topicIdOf } from '@/lib/content';

export const dynamic = 'force-dynamic';

const vscodeLink = (p) => `vscode://file/${p.replace(/\\/g, '/')}`;

export default async function ProjectPage({ params }) {
  const { id } = await params;
  const def = listProjectDefs().defs.find((d) => d.id === id);
  if (!def) notFound();
  const project = scanProject(def);
  const all = getAllIterations();
  const iterations = Object.fromEntries(Object.entries(all).filter(([k]) => k.startsWith(`${project.id}/`)));
  const totalTime = Object.values(iterations).flat().reduce((s, x) => s + (x.seconds || 0), 0);
  const totalCount = Object.values(iterations).reduce((s, l) => s + l.length, 0);

  const idx = contentIndex(project);
  const parts = [];
  for (const ch of project.chapters) {
    const name = ch.part || 'Rozdziały';
    let g = parts.find((x) => x.name === name);
    if (!g) parts.push((g = { name, chapters: [] }));
    g.chapters.push({
      num: ch.num, name: ch.name, status: ch.status, level: ch.level, percent: ch.percent, hasFile: ch.hasFile,
      fileLink: ch.file ? vscodeLink(ch.file) : null,
      topics: ch.topics.map((t) => ({
        key: t.key, title: t.title, level: t.level || null, planned: !!t.planned, has: idx.has(t),
        href: `/p/${project.id}/t/${topicIdOf(project, t).split('/').map(encodeURIComponent).join('/')}`,
      })),
    });
  }

  return (
    <>
      <p><Link href="/">← Wszystkie projekty</Link></p>
      <div className="head-row">
        <h1>{project.name}</h1>
        <Link href={`/p/${project.id}/ustawienia`} className="btn ghost">⚙ Ustawienia nauki</Link>
      </div>
      {project.title !== project.name && <p className="muted">{project.title}</p>}
      <p className="muted small">
        {project.path} · <a href={vscodeLink(project.path)}>otwórz w VS Code</a>
        {project.progress !== null && <> · postęp {project.progress}%</>}
        {project.updated && <> · aktualizacja {project.updated}</>}
        {' · źródło: '}{project.source}
        {totalCount > 0 && <> · {totalCount} iteracji · ⏱ {formatDuration(totalTime)}</>}
      </p>
      {project.warnings.map((w) => <p key={w} className="warn">{w}</p>)}
      <p className="muted small">
        Kółko 🍅 wybiera temat, do którego Pomodoro zapisze czas przyciskiem „Publikuj”. Kliknij nazwę tematu albo ▸, żeby zobaczyć i edytować iteracje. „Ucz się →” otwiera tryb nauki (📖 = temat ma treść, ✨ = do wygenerowania).
      </p>
      <ProjectTopics projectId={project.id} parts={parts} initialIterations={iterations}
        initialActive={getActiveTopic()} intervals={getIntervals()} />
    </>
  );
}
