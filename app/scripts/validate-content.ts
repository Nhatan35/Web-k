import { LESSONS } from '../src/content/lessons';
import { MODULES } from '../src/content/modules';

const errors: string[] = [];
const slugs = new Set<string>();

for (const lesson of LESSONS) {
  if (slugs.has(lesson.slug)) {
    errors.push(`[${lesson.slug}] Duplicate slug`);
  }
  slugs.add(lesson.slug);

  const nodeIds = new Set(lesson.nodes.map((n) => n.id));

  for (const edge of lesson.edges) {
    if (!nodeIds.has(edge.from)) errors.push(`[${lesson.slug}] Edge.from missing node: ${edge.from}`);
    if (!nodeIds.has(edge.to)) errors.push(`[${lesson.slug}] Edge.to missing node: ${edge.to}`);
  }

  if (lesson.steps.length < 5) {
    errors.push(`[${lesson.slug}] Expected at least 5 steps, found ${lesson.steps.length}`);
  }

  lesson.steps.forEach((step, idx) => {
    for (const id of step.visibleNodes) {
      if (!nodeIds.has(id)) errors.push(`[${lesson.slug}] Step ${idx + 1} visibleNodes missing: ${id}`);
    }
    for (const id of step.highlight ?? []) {
      if (!nodeIds.has(id)) errors.push(`[${lesson.slug}] Step ${idx + 1} highlight missing: ${id}`);
    }
    for (const pkt of step.packets) {
      if (!nodeIds.has(pkt.from)) errors.push(`[${lesson.slug}] Step ${idx + 1} packet.from missing: ${pkt.from}`);
      if (!nodeIds.has(pkt.to)) errors.push(`[${lesson.slug}] Step ${idx + 1} packet.to missing: ${pkt.to}`);
    }
  });

  if (lesson.theory.sections.length === 0) {
    errors.push(`[${lesson.slug}] Theory has no sections`);
  }
  if (!lesson.theory.beginnerAnalogy || lesson.theory.beginnerAnalogy.mapping.length < 3) {
    errors.push(`[${lesson.slug}] Missing beginnerAnalogy with >= 3 everyday mappings`);
  }
  if (!lesson.theory.edgeCases || lesson.theory.edgeCases.length === 0) {
    errors.push(`[${lesson.slug}] Missing Layer 2 edgeCases`);
  }
  if (!lesson.theory.juniorVsSenior || lesson.theory.juniorVsSenior.length === 0) {
    errors.push(`[${lesson.slug}] Missing Layer 3 juniorVsSenior`);
  }
  if (!lesson.deliverable) {
    errors.push(`[${lesson.slug}] Missing Layer 4 deliverable`);
  }
  if (!lesson.viva || lesson.viva.length === 0) {
    errors.push(`[${lesson.slug}] Missing Viva questions`);
  }
  if (lesson.realWorld.length === 0) {
    errors.push(`[${lesson.slug}] RealWorld has no stories`);
  }
  if (lesson.lab.steps.length === 0) {
    errors.push(`[${lesson.slug}] Lab has no steps`);
  }
  if (lesson.quiz.length < 5) {
    errors.push(`[${lesson.slug}] Expected at least 5 quiz questions, found ${lesson.quiz.length}`);
  }
  for (const q of lesson.quiz) {
    if (q.correctIndex < 0 || q.correctIndex >= q.options.length) {
      errors.push(`[${lesson.slug}] Quiz ${q.id} has out-of-range correctIndex`);
    }
  }
}

// Verify available lessons in MODULES match LESSONS
for (const mod of MODULES) {
  for (const item of mod.lessons) {
    if (item.available && !slugs.has(item.slug)) {
      errors.push(`[modules.ts] Marked available but missing lesson implementation: ${item.slug}`);
    }
  }
}

if (errors.length > 0) {
  console.error('❌ Content validation failed:');
  for (const e of errors) console.error('  -', e);
  throw new Error(`Content validation failed with ${errors.length} error(s)`);
}

console.log(`✅ Validated ${LESSONS.length} lessons across ${MODULES.length} modules — 0 errors.`);
