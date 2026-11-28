const TIMEOUT_MS = 5_000;

async function main(args) {
  const [input] = args;
  const endpoint = args.length === 1 && URL.canParse(input) ? new URL(input) : null;

  if (!endpoint || !["http:", "https:"].includes(endpoint.protocol)
      || endpoint.username || endpoint.password) {
    console.error("Usage: node examples/release-healthcheck.mjs <HTTP(S) health URL>");
    return 2;
  }

  const deadline = AbortSignal.timeout(TIMEOUT_MS);

  try {
    const response = await fetch(endpoint, {
      headers: { Accept: "application/json" },
      redirect: "manual",
      signal: deadline,
    });

    if (!response.ok) {
      console.error(`Health check failed: HTTP ${response.status}.`);
      await response.body?.cancel();
      return 1;
    }

    const health = await response.json();
    if (health?.status !== "ok") {
      console.error('Health check failed: expected status "ok".');
      return 1;
    }

    console.log("Health check passed.");
    return 0;
  } catch (error) {
    if (deadline.aborted) {
      console.error(`Health check failed: timed out after ${TIMEOUT_MS} ms.`);
    } else if (error instanceof SyntaxError) {
      console.error("Health check failed: the response is not valid JSON.");
    } else {
      console.error("Health check failed: could not read the response.");
    }
    return 1;
  }
}

process.exitCode = await main(process.argv.slice(2));
