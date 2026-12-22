// Облікові дані навчального стенду публічні, тому зберігаються в коді.
// У реальному проєкті такі значення передають через змінні середовища.
export const USERS = {
  standard: { username: 'standard_user', password: 'secret_sauce' },
  locked: { username: 'locked_out_user', password: 'secret_sauce' },
  slow: { username: 'performance_glitch_user', password: 'secret_sauce' },
  problem: { username: 'problem_user', password: 'secret_sauce' },
} as const;

export type User = (typeof USERS)[keyof typeof USERS];
