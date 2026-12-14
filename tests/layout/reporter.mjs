// A short node:test reporter for the layout checks (run.mjs uses it). It
// prints one line for each test, then every failure line together at the
// end, in the form `/ at 320px: ...`. A check that throws, rather than
// fails an assertion, also prints its stack, because that is a bug in the
// check.

/** The message of a failed test, and whether the test threw rather than failed an assertion. */
function failure(details) {
  const error = details.error?.cause ?? details.error;
  const message = String(error?.message ?? error).trim();
  return { message, threw: error?.code !== 'ERR_ASSERTION', stack: error?.stack };
}

export default async function* layoutReporter(source) {
  const failed = [];
  let passed = 0;
  for await (const { type, data } of source) {
    // Each test file reports as a test too: count only the tests in it.
    if (data?.file && data.name === data.file) continue;
    if (type === 'test:pass' && !data.skip) {
      passed++;
      yield `ok    ${data.name}\n`;
    } else if (type === 'test:fail') {
      const f = failure(data.details);
      failed.push({ name: data.name, ...f });
      yield `FAIL  ${data.name}\n`;
    } else if (type === 'test:stderr' || type === 'test:stdout') {
      yield data.message;
    }
  }
  yield `\n${passed} passed, ${failed.length} failed\n`;
  for (const f of failed) {
    yield `\n${f.name}\n${f.threw ? f.stack ?? f.message : f.message}\n`;
  }
}
