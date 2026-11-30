import { CURRICULUM_MODULES as RAW_CURRICULUM_MODULES } from './curriculumData.mjs';
import type { CodingCategory } from '../types';

export interface CurriculumExercise {
  prompt: string;
  hint: string;
  answer: string;
}

export interface CurriculumReference {
  label: string;
  url: string;
}

export interface CurriculumTopic {
  title: string;
  explanation: string;
  syntaxLabel: string;
  code: string;
  expectedOutput: string;
  lineByLine: string[];
  realWorldUseCase: string;
  commonMistake: string;
  exercise: CurriculumExercise;
}

export interface CurriculumModule {
  slug: string;
  category: CodingCategory;
  title: string;
  seoTitle?: string;
  shortSummary: string;
  learningObjectives: string[];
  topics: CurriculumTopic[];
  faqs: Array<{ q: string; a: string }>;
  references: CurriculumReference[];
}

export const CURRICULUM_MODULES: CurriculumModule[] =
  RAW_CURRICULUM_MODULES as CurriculumModule[];
