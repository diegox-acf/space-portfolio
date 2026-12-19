import type { Role } from './schema.ts'

// Five roles: the number is real, the details are placeholders (FR-022).
const role = (
  n: number,
  start: string,
  end: string,
  stack: string[],
  color: Role['patch']['color'],
): Role => ({
  slug: `role-${n}`,
  company: `[Company ${n}]`,
  title: '[Role title]',
  start,
  end,
  location: '[City, Country]',
  summary: '[What the team did and what Diego owned.]',
  shipped: ['[Shipped 1]', '[Shipped 2]'],
  stack,
  patch: { motto: '[Patch motto]', color },
})

export const roles: Role[] = [
  role(1, '[2023-05]', 'present', ['Java', 'Spring', 'AWS', 'Kubernetes'], 'orange'),
  role(2, '[2021-08]', '[2023-04]', ['Node.js', 'Express', 'React', 'Docker'], 'teal'),
  role(3, '[2020-02]', '[2021-07]', ['Java', 'SQL', 'Terraform'], 'red'),
  role(4, '[2019-03]', '[2020-01]', ['React', 'TypeScript', 'NoSQL'], 'sun'),
  role(5, '[2018-01]', '[2019-02]', ['Java', 'Linux'], 'horizon'),
]
