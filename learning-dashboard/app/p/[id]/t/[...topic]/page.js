import Link from 'next/link';
import { notFound } from 'next/navigation';
import { findProjectTopic, slugify } from '@/lib/scan';
import { contentIndex, getTopicContent, markdownToHtml, topicIdOf } from '@/lib/content';
import { getIterations, totals, getActiveTopic } from '@/lib/db';
import { getJob, runningJob } from '@/lib/generator';
import { formatDuration, formatDate } from '@/lib/format';
import StudyShell from './StudyShell';
import GeneratePanel from './GeneratePanel';
import AutoActive from './AutoActive';
import QuestionsPanel from './QuestionsPanel';
import { listQuestions } from '@/lib/ask';
import VersionBanner from './VersionBanner';
import VideoPanel from './VideoPanel';
import { getVideo } from '@/lib/db';
import { publicVideo, hasApiKey, STYLES, DURATIONS } from '@/lib/video';
import { LOCAL_VOICES } from '@/lib/localVideo';
import { LENGTHS, listVersions, readVersion, archiveCurrent } from '@/lib/versions';
import { defaultLength } from '@/lib/generator';

export const dynamic = 'force-dynamic';

const vscodeLink = (p) => `vscode://file/${p.replace(/\\/g, '/')}`;
const topicHref = (projectId, id) => `/p/${projectId}/t/${id.split('/').map(encodeURIComponent).join('/')}`;

export default async function StudyPage({ params, searchParams }) {
  const { id, topic: segs } = await params;
  const { v: viewId } = await searchParams;
  const topicId = segs.map(decodeURIComponent).join('/');
  const found = findProjectTopic(id, topicId);
  if (!found) notFound();
  const { project, chapter, topic } = found;
  if (!topic) notFound();

  const idx = contentIndex(project);
  const nav = project.chapters.map((ch) => ({
    num: ch.num,
    name: ch.name,
    topics: ch.topics.map((t) => {
      const tid = topicIdOf(project, t);
      return { key: t.key, title: t.title, href: topicHref(project.id, tid), has: idx.has(t) };
    }),
  }));

  const content = getTopicContent(project, topic);
  // Treść wygenerowana przed wprowadzeniem historii: zapisz ją jako pierwszą wersję
  if (content?.source === 'generated' && !listVersions(project, topic).length) archiveCurrent(project, topic);
  const versions = listVersions(project, topic);
  const viewing = viewId ? readVersion(project, topic, viewId) : null;
  const shown = viewing && !versions.find((v) => v.id === viewId)?.current ? viewing : null;
  const html = shown ? markdownToHtml(shown.markdown) : content ? markdownToHtml(content.markdown) : null;
  const lastLen = versions.find((v) => v.current)?.length;
  const exportMd = shown ? shown.markdown : content?.markdown || null;
  const exportName = `${project.id}-${topicId.replace(/[\/]/g, '-')}-${slugify(topic.title).slice(0, 60)}${shown ? `-${shown.version.id}` : ''}.md`;
  const t = totals(getIterations(topic.key));
  const flat = nav.flatMap((c) => c.topics);
  const pos = flat.findIndex((x) => x.key === topic.key);
  const prev = flat[pos - 1];
  const next = flat[pos + 1];

  return (
    <StudyShell nav={nav} currentKey={topic.key} projectName={project.name} projectHref={`/p/${project.id}`}
      aside={<QuestionsPanel projectId={project.id} topicId={topicId} initial={listQuestions(topic.key)} />}>
      <AutoActive topicKey={topic.key} activeKey={getActiveTopic()} />
      <div className="study-head">
        <Link href={`/p/${project.id}#t-${encodeURIComponent(topic.key)}`} className="back-btn" title="Wróć do listy tematów">←</Link>
        <div className="study-title">
          <div className="muted small">{project.name}{chapter && <> · {chapter.num} {chapter.name}</>}</div>
          <h1>{topic.title}</h1>
          <div className="muted small">
            {t.count} iteracji · ⏱ {formatDuration(t.total)}{t.count > 0 && <> · średnio {formatDuration(t.avg)}</>}
            {content && <> · {content.source === 'generated' ? 'treść z' : 'sekcja z'} <a href={vscodeLink(content.file)}>{content.file.replace(project.path, '').replace(/^[\\/]/, '')}</a> ({formatDate(content.mtime)})</>}
          </div>
        </div>
      </div>

      <GeneratePanel projectId={project.id} topicId={topicId} topicKey={topic.key}
        hasContent={!!content} contentSource={content?.source || null}
        lengths={LENGTHS} defaultLength={lastLen || defaultLength(project)}
        versions={versions.map(({ id, createdAt, lengthLabel, note, current }) => ({ id, createdAt, lengthLabel, note, current }))}
        viewingId={shown ? shown.version.id : null}
        exportMd={exportMd} exportName={exportName}
        initialJob={getJob(topic.key)} initialRunning={runningJob()} />

      <VideoPanel projectId={project.id} topicId={topicId} initial={publicVideo(getVideo(topic.key))}
        hasKey={hasApiKey()} styles={STYLES} durations={DURATIONS} localVoices={LOCAL_VOICES} hasContent={!!content} />

      {shown && <VersionBanner projectId={project.id} topicId={topicId}
        version={{ id: shown.version.id, createdAt: shown.version.createdAt, lengthLabel: shown.version.lengthLabel, note: shown.version.note }} />}

      {html ? (
        <article className="md" dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <div className="empty-topic">
          <p>Ten temat nie ma jeszcze treści.</p>
          <p className="muted small">Wybierz długość i kliknij <b>Generuj</b>, a Claude Code przygotuje go w tle, według ustawień nauki projektu i całego planu.</p>
        </div>
      )}

      <nav className="study-pager">
        {prev ? <Link href={prev.href}>← {prev.title}</Link> : <span />}
        {next ? <Link href={next.href}>{next.title} →</Link> : <span />}
      </nav>
    </StudyShell>
  );
}
