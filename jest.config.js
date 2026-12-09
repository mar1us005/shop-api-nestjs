// Unit tests (src, *.spec.ts) and end-to-end tests on a real PostgreSQL (test, *.e2e-spec.ts).
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testRegex: '.*\\.(spec|e2e-spec)\\.ts$',
  moduleFileExtensions: ['ts', 'js', 'json'],
};
