import { renderPhotoWall } from './photo-wall.mjs';

const escape = value => String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));

export function renderEngineeringSpaces(projects, evidence, arrow) {
  const bySlug = Object.fromEntries(projects.map(project => [project.slug, project]));
  const shelves = [
    ['Web systems', 'student-advising-portal', 'Students, advisers, and program chairs use the portal to work with curriculum rules, academic records, and versioned study plans.'],
    ['Developer tooling', 'formproof', 'FormProof traces a browser finding to a proposed source edit. After approval, it rescans the page and runs regression checks.'],
    ['Evidence workflows', 'claimcheck', 'ClaimCheck connects source extraction, passage retrieval, and human review. The public sample uses illustrative fixtures; live inference is disabled.'],
  ];
  return `<section class="engineering-toolbox section" id="toolbox" aria-labelledby="toolbox-title">
    <h2 id="toolbox-title">On the tool shelves</h2>
    <div class="engineering-tool-chest">${shelves.map(([name, slug, detail]) => {
      const project = bySlug[slug];
      return `<details class="engineering-drawer"><summary><strong>${name}</strong><span class="engineering-drawer-toggle" aria-hidden="true">+</span></summary><div class="engineering-drawer-content"><ul aria-label="${name} technologies">${project.tech.map(tech => `<li>${escape(tech)}</li>`).join('')}</ul><p>${escape(detail)}</p><a href="/projects/${slug}/" data-project-open="${slug}">Inspect ${escape(project.name)} ${arrow}</a></div></details>`;
    }).join('')}</div>
  </section>
  <section class="engineering-about section" id="about" aria-labelledby="desk-title">
    <div class="engineering-desk">
      <figure class="engineering-desk-portrait"><img src="/images/about-portrait.jpg" alt="Dexter Soriano" width="1676" height="2048" loading="lazy" decoding="async"></figure>
      <div class="engineering-desk-notebook"><h2 id="desk-title">Dexter Soriano</h2><p>I’m a Computer Engineering student at T.I.P. Manila. I co-created the Student Advising Portal and built FormProof to help developers trace a browser finding to a source change and check the repair.</p>
      <h3>Built with people.</h3><p>On the portal, students need to see their progress. Advisers need the records and rules behind it. Working on both sides of that conversation shapes how I build.</p>
      <dl><div><dt>Supreme Student Council President</dt><dd>T.I.P. Manila · 2025–2026 · Past role</dd></div><div><dt>Globe Digital Thumbprint Program<br>Campus Ambassador Head</dt><dd>April 2025–Present</dd></div></dl></div>
    </div>
    ${renderPhotoWall()}
  </section>`;
}
