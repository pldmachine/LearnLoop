import Link from 'next/link';
import { readSkill, SKILL_PATH, SKILL_NAME, generatorSettings } from '@/lib/generator';
import SkillEditor from './SkillEditor';

export const dynamic = 'force-dynamic';

export default function AppSettings() {
  const g = generatorSettings();
  return (
    <>
      <p><Link href="/">← Projekty</Link></p>
      <h1>⚙ Ustawienia aplikacji</h1>
      <h2>Instrukcje generowania tematu (skill {SKILL_NAME})</h2>
      <p className="muted small">
        Claude dostaje ten tekst przy każdym generowaniu, razem z ustawieniami nauki projektu i planem wszystkich tematów.
        To zwykły skill Claude Code w <code>{SKILL_PATH}</code>, więc działa też w Claude Code poza aplikacją.
      </p>
      <SkillEditor initial={readSkill()} />
      <h2>Claude Code</h2>
      <div className="kv settings-kv">
        <span>Program</span><b><code>{g.claudePath}</code></b>
        <span>Model</span><b>{g.model || 'domyślny z Claude Code'}</b>
        <span>Wyszukiwanie w sieci</span><b>{g.allowWeb ? 'dozwolone' : 'wyłączone'}</b>
        <span>Uprawnienia</span><b>odczyt folderu projektu, zapis tylko w <code>tematy\</code>, bez poleceń systemowych</b>
      </div>
      <p className="muted small">Zmienisz to w sekcji <code>generator</code> w <code>config\projects.json</code> (<code>claudePath</code>, <code>model</code>, <code>allowWeb</code>).</p>
    </>
  );
}
