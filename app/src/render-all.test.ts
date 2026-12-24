// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LESSONS } from './content/lessons';
import { TheoryView } from './components/TheoryView';
import { RealWorldView } from './components/RealWorldView';
import { LabView } from './components/LabView';
import { StepPanel } from './components/StepPanel';
import { QuizEngine } from './quiz/QuizEngine';
import { MentorView } from './components/MentorView';
import { PracticalGoalCard } from './components/PracticalGoalCard';

const noop = () => {};

function stripTags(html: string): string {
  // drop <pre>/<code>/<textarea> blocks: raw markers are legitimate inside code & AI prompt templates
  return html
    .replace(/<pre[\s\S]*?<\/pre>/g, '')
    .replace(/<code[\s\S]*?<\/code>/g, '')
    .replace(/<textarea[\s\S]*?<\/textarea>/g, '')
    .replace(/<[^>]+>/g, ' ');
}

describe('Render all 6 tabs of all 69 lessons without crashes or leaked markdown', () => {
  for (const lesson of LESSONS) {
    it(`${lesson.slug}`, () => {
      const views: Record<string, string> = {
        goal: renderToStaticMarkup(
          createElement(PracticalGoalCard, {
            lesson,
            defaultExpanded: true,
            onNavigateGlossary: noop,
          })
        ),
        theory: renderToStaticMarkup(
          createElement(TheoryView, { lesson, onNavigateGlossary: noop, onNextTab: noop })
        ),
        realworld: renderToStaticMarkup(
          createElement(RealWorldView, { lesson, onNavigateGlossary: noop, onNextTab: noop })
        ),
        lab: renderToStaticMarkup(
          createElement(LabView, { lesson, onNavigateGlossary: noop, onNextTab: noop })
        ),
        quiz: renderToStaticMarkup(
          createElement(QuizEngine, {
            lesson,
            onSubmitScore: noop,
            onSaveFeynman: noop,
            onNavigateGlossary: noop,
          })
        ),
        mentor: renderToStaticMarkup(
          createElement(MentorView, {
            lesson,
            onSaveDeliverable: noop,
            onNavigateGlossary: noop,
          })
        ),
      };
      lesson.steps.forEach((step, i) => {
        views[`step${i}`] = renderToStaticMarkup(
          createElement(StepPanel, {
            step,
            stepIndex: i,
            totalSteps: lesson.steps.length,
            outcomes: lesson.outcomes,
            diagramCompleted: false,
            onPrev: noop,
            onNext: noop,
            onGoToTheory: noop,
          })
        );
      });
      for (const [name, html] of Object.entries(views)) {
        expect(html.length, `${lesson.slug}/${name} empty`).toBeGreaterThan(200);
        const text = stripTags(html);
        const bt = text.indexOf('`');
        const snippet = bt >= 0 ? text.slice(Math.max(0, bt - 40), bt + 40).replace(/\s+/g, ' ') : '';
        const boldIdx = text.search(/\*\*\S/);
        const boldSnippet = boldIdx >= 0 ? text.slice(Math.max(0, boldIdx - 40), boldIdx + 40).replace(/\s+/g, ' ') : '';
        expect(boldIdx, `${lesson.slug}/${name} raw ** near: ${boldSnippet}`).toBe(-1);
        expect(bt, `${lesson.slug}/${name} raw backtick near: ${snippet}`).toBe(-1);
      }
    });
  }
});
