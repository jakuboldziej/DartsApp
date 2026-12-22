import { expect, test } from 'vitest';
import { registerSchema } from './auth';

const valid = { email: 'ania@example.com', nick: 'Ania', password: 'dziesiec10' };

test('registration cleans the email and nick but not the password', () => {
  const input = { email: ' Ania@Example.com ', nick: ' Ania ', password: ' spacja na brzegu ' };

  expect(registerSchema.parse(input)).toEqual({ ...valid, password: input.password });
});

test.each([
  ['email', 'ania'],
  ['nick', '  '],
  ['nick', 'a'.repeat(31)],
  ['password', 'za-krotke'],
  ['password', 'a'.repeat(129)],
])('registration rejects %s "%s"', (field, value) => {
  expect(registerSchema.safeParse({ ...valid, [field]: value }).success).toBe(false);
});
