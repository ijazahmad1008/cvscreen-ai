import { z } from 'zod';

export const educationEntrySchema = z.object({
  degree: z.string().default(''),
  university: z.string().default(''),
  graduationYear: z.string().default(''),
  cgpa: z.string().default(''),
  cgpaType: z.string().optional(),
  coursework: z.string().optional(),
});

export const extractedCvSchema = z.object({
  name: z.string().default(''),
  email: z.string().default(''),
  phone: z.string().default(''),
  location: z.string().default(''),
  linkedin: z.string().default(''),
  github: z.string().default(''),
  summary: z.string().default(''),
  education: z.array(educationEntrySchema).default([]),
  skills: z.array(z.string()).default([]),
  experience: z.array(z.any()).default([]),
  projects: z.array(z.any()).default([]),
  certifications: z.array(z.string()).default([]),
});

export const geminiEnrichmentSchema = z.object({
  summary: z.string().min(1).max(1000),
  strengths: z.array(z.string()).max(10).default([]),
  gaps: z.array(z.string()).max(10).default([]),
});

export const breakdownItemSchema = z.object({
  key: z.string(),
  label: z.string(),
  weight: z.number().min(0).max(100),
  enabled: z.boolean().optional(),
  score: z.number().min(0).max(100),
  points: z.number().min(0).max(100),
  matched: z.array(z.string()).default([]),
  missing: z.array(z.string()).default([]),
});

export const screeningResultSchema = z.object({
  score: z.number().int().min(0).max(100),
  breakdown: z.array(breakdownItemSchema),
  strengths: z.array(z.string()).max(10),
  gaps: z.array(z.string()).max(10),
  summary: z.string(),
  recommendation: z.enum(['priority_review', 'review', 'manual_review']),
  autoFlagThreshold: z.number().min(0).max(100),
  needsManualReview: z.boolean(),
  provider: z.string(),
  disclaimer: z.string(),
  screenedAt: z.string(),
});
