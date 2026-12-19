import type { StackItem } from './schema.ts'

// The 17 technologies are real. Tiers wait for Diego's confirmation (T019); Go is occasional:
// learned, not used in a job (content-model.md).
export const stack: StackItem[] = [
  { name: 'Java', category: 'language', tier: 'core' },
  { name: 'TypeScript', category: 'language', tier: 'core' },
  { name: 'Go', category: 'language', tier: 'occasional' },
  { name: 'React', category: 'frontend', tier: 'core' },
  { name: 'Next.js', category: 'frontend', tier: 'regular' },
  { name: 'Tailwind CSS', category: 'frontend', tier: 'regular' },
  { name: 'Spring', category: 'backend', tier: 'core' },
  { name: 'Node.js', category: 'backend', tier: 'core' },
  { name: 'Express', category: 'backend', tier: 'regular' },
  { name: 'AWS', category: 'infra', tier: 'core' },
  { name: 'Terraform', category: 'infra', tier: 'core' },
  { name: 'Terragrunt', category: 'infra', tier: 'regular' },
  { name: 'Kubernetes', category: 'infra', tier: 'regular' },
  { name: 'Docker', category: 'infra', tier: 'regular' },
  { name: 'SQL', category: 'data', tier: 'regular' },
  { name: 'NoSQL', category: 'data', tier: 'regular' },
  { name: 'Linux', category: 'tool', tier: 'regular' },
]
