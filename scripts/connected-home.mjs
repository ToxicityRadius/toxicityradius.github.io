import {renderJourney} from './journey-map.mjs';
import {renderProjectBox} from './project-box.mjs';
import {renderEngineeringSpaces} from './engineering-spaces.mjs';
import {projects,evidence,milestones} from './portfolio-content.mjs';

const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const landmarkPaths={
 campus:'M3 10h18L12 4zM5 10v9m5-9v9m4-9v9m5-9v9M3 20h18',
 workshop:'M20.8 7.1a5 5 0 0 1-6.5 6.5l-6.7 6.7a2.1 2.1 0 0 1-3-3l6.7-6.7a5 5 0 0 1 6.5-6.5L15 7l2 2z',
 library:'M12 6c-2.8-2-6-2.6-9-1v13c3-1.6 6.2-1 9 1 2.8-2 6-2.6 9-1V5c-3-1.6-6.2-1-9 1Zm0 0v13'
};
export const previewCopy={
 'student-advising-portal':'Academic advising brings together curriculum rules, student records, and decisions that change over time. I co-created this platform to connect those pieces in one workflow for Computer Engineering programs. Students can review their academic progress, while advisers and program chairs work with academic records, versioned study plans, prerequisite checks, and course-demand forecasting. My contribution spans a shared system where access follows each person’s responsibilities.',
 formproof:'Finding an accessibility warning is only the beginning. I created FormProof to connect a rendered browser finding to likely source files, a human-approved repair, and evidence of what changed. The CLI captures a baseline, constrains the Codex edit, rescans the application, and runs a regression command before reporting an outcome. The aim is a repair developers can inspect, with clear limits when the evidence cannot establish correctness.',
 claimcheck:'A convincing answer should come with passages you can inspect. I created ClaimCheck to help examine whether supplied sources support a claim. The workspace brings text extraction, browser OCR, passage retrieval, and human review together, keeping missing evidence distinct from contradiction. Its public sample uses illustrative fixtures. It checks what the supplied sources support, while leaving the final judgment with the person reviewing the evidence.'
};

export function renderConnectedHome(entrance,{arrow,email}){
 const start=entrance.indexOf('<section class="track">'),end=entrance.indexOf('<section id="after">');
 if(start<0||end<start)throw new Error('Valley entrance markup is incomplete');
 let valley=entrance.slice(start,end).replaceAll('/review/animatic/','/world/animatic/');
 valley=valley.replace('class="stage is-loading"','class="stage"');
 valley=valley.replace(/<nav class="destinations"[^>]*>[\s\S]*?<\/nav>/,`<nav class="destinations" aria-label="Project destinations">${projects.map(project=>{
  const landmark=project.building.slice(4);
  const location=landmark[0].toUpperCase()+landmark.slice(1);
  const icon=`<svg class="landmark-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${landmarkPaths[landmark]}"/></svg>`;
  return `<a class="${landmark}" data-project-open="${project.slug}" href="/projects/${project.slug}/">${icon}<span class="landmark-copy"><span>${location}</span><strong>${escape(project.name)}</strong></span>${arrow}</a>`;
 }).join('')}</nav>`);
 valley=valley.replace('<h1>Dexter Soriano.</h1><p>AI &amp; web builder.</p>','<h1><span class="hero-opening">Curious enough to ask.</span><br><span class="marker hero-marker">Ready to build.</span></h1><p class="hero-specialty">Web applications &amp; developer tools.</p><p class="hero-identity">Computer Engineering student · T.I.P. Manila</p>');
 // Group the upper-left editorial copy independently of building landmarks.
 valley=valley.replace('<div class="intro">','<div class="valley-introduction"><div class="intro">');
 valley=valley.replace('<nav class="destinations"','</div><nav class="destinations"');
 return `<div class="experience-shell connected-home" data-scene="entrance" data-motion-paused="false" data-preview-open="false">
 <section id="home" class="valley-pane" aria-label="Explore Dexter’s valley">
 <header class="experience-header"><div class="scene-controls"><button id="scene-motion" type="button" aria-pressed="false">Pause scene motion</button><button id="intro-control" type="button" disabled>Preparing entrance…</button><button class="theme-toggle" type="button" aria-label="Switch to night mode" aria-pressed="false"><span>Day</span></button></div></header>
 ${valley}</section>
 <div class="paper-seam" aria-hidden="true"></div><section class="world-introduction" aria-labelledby="introduction-title"><div class="introduction-copy"><h2 id="introduction-title">How I build</h2><p class="introduction-story">I like figuring out <span class="marker marker-blue">where a process gets confusing</span> and what would make the <span class="marker story-circle">next step clearer.</span> Sometimes that means building a tool. Other times, it starts with <span class="marker marker-peach">listening,</span> questioning an assumption, or testing a small idea. What matters to me is making something people can <span class="marker marker-blue">follow, use, and improve.</span></p></div><div class="introduction-notes"><span class="note-move-hint" aria-hidden="true">these notes move <svg viewBox="0 0 64 32" fill="none"><path d="M3 25C17 4 34 3 55 12m-10-8 12 8-12 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span id="note-move-help" class="note-move-help">Drag a note within this section, or focus its move button and use arrow keys. Shift moves faster. Home resets its position. Escape cancels a drag.</span><div class="intro-note-position"><div class="note-float"><div class="note-flight"><p class="intro-sign"><span class="sign-title">Start with the problem.</span><strong>Understand what needs to work.</strong><button type="button" class="note-drag-handle" aria-label="Move note 1" aria-describedby="note-move-help"></button></p></div></div></div><div class="intro-note-position"><div class="note-float"><div class="note-flight"><p class="intro-sign"><span class="sign-title">Build with people.</span><strong>Listen, make, test, and revisit.</strong><button type="button" class="note-drag-handle" aria-label="Move note 2" aria-describedby="note-move-help"></button></p></div></div></div></div></section>
 ${renderJourney(milestones,arrow)}
 <div class="paper-seam paper-seam-surface" aria-hidden="true"></div><section id="work" class="connected-work" aria-labelledby="work-title"><div class="workbench-room" data-workbench-room><div class="workbench-wall"><h2 id="work-title">Project files</h2></div></div>${renderProjectBox(projects,evidence,arrow)}<a class="world-archive" href="/projects/">Open the notebook · 11 more builds and experiments ${arrow}</a></section>
 ${renderEngineeringSpaces(projects,evidence,arrow)}
 <section id="services" class="workshop-services" aria-labelledby="services-title">
   <h2 id="services-title">What we can build.</h2>
   <div class="service-descriptions">
     <p>Websites with a clear story.</p>
     <p>Web applications that connect a workflow.</p>
     <p>AI integrations with useful inputs, inspectable outputs, and room for human judgment.</p>
   </div>
 </section>
 <nav class="experience-nav" aria-label="Explore this portfolio"><a href="#home" aria-current="location">Home</a><a href="#journey">Journey</a><a href="#work">Work</a><a href="#about">About</a><a href="#contact">Contact</a><a class="nav-cv" href="mailto:${email}?subject=CV%20request" aria-label="Curriculum Vitae — request by email"><span class="cv-full">Curriculum Vitae</span><span class="cv-short" aria-hidden="true">CV</span></a></nav>
 <dialog class="project-preview" aria-label="Project preview"><div class="preview-panel"><div class="preview-toolbar"><button class="preview-close" type="button" aria-label="Close project preview"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>${projects.map(project=>{const item=evidence[project.slug];const sentences=previewCopy[project.slug].split(/(?<=\.)\s+/);const paragraphs=[sentences.slice(0,2).join(' '),sentences.slice(2).join(' ')].filter(Boolean);return `<article class="preview-project" data-preview="${project.slug}" hidden aria-labelledby="preview-${project.slug}"><h2 id="preview-${project.slug}" tabindex="-1">${escape(project.name)}</h2><p class="preview-role">${escape(project.role)}</p><h3>${escape(project.headline)}</h3><div class="preview-overview">${paragraphs.map(text=>`<p>${escape(text)}</p>`).join('')}</div><figure><a href="/images/${item.file}" target="_blank" rel="noopener noreferrer" aria-label="Inspect full-size ${escape(project.name)} screenshot"><img src="/images/${item.file}" alt="${escape(item.alt)}" width="${item.width}" height="${item.height}" loading="lazy"></a><figcaption>${escape(item.caption)}</figcaption></figure><div class="preview-actions"><a class="preview-case" href="/projects/${project.slug}/">Read full case study ${arrow}</a></div></article>`;}).join('')}</div></dialog>
 <footer class="entrance-debug" hidden><button id="play" type="button">Play sequence</button><label for="position">Camera progress</label><input id="position" type="range" min="0" max="100" value="0"><output id="phase" for="position">Overlook</output></footer>
 </div>`;
}
