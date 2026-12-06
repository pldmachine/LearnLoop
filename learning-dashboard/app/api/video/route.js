// Film z tematu przez X Pilot.
//   GET  ?projectId&topicId                    → stan (odświeżany z X Pilot najwyżej co 5 s) + saldo kredytów (?credits=1)
//   POST { projectId, topicId, action, ... }   → akcja: script | saveScript | outline | revise | confirm | render | stop | retry | reset
import { findProjectTopic } from '@/lib/scan';
import { videoAction, refreshVideo, publicVideo, credits, hasApiKey } from '@/lib/video';
import { getVideo } from '@/lib/db';

export const dynamic = 'force-dynamic';

function topicOf(projectId, topicId) {
  const found = projectId && topicId ? findProjectTopic(projectId, topicId) : null;
  return found?.topic ? found : null;
}

export async function GET(req) {
  const sp = new URL(req.url).searchParams;
  const found = topicOf(sp.get('projectId'), sp.get('topicId'));
  if (!found) return Response.json({ error: 'Nie znaleziono tematu.' }, { status: 404 });
  const v = await refreshVideo(found);
  return Response.json({
    video: publicVideo(v || getVideo(found.topic.key)),
    hasKey: hasApiKey(),
    credits: sp.get('credits') && hasApiKey() ? await credits() : undefined,
  });
}

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const found = topicOf(body.projectId, body.topicId);
  if (!found) return Response.json({ error: 'Nie znaleziono tematu.' }, { status: 404 });
  try {
    const v = await videoAction(found, body.action, body);
    return Response.json({ video: publicVideo(v) });
  } catch (e) {
    return Response.json({ error: e.message, video: publicVideo(getVideo(found.topic.key)) }, { status: 400 });
  }
}
