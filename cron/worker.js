// Starts the "Refresh data & deploy" GitHub workflow every hour, so the "right now" temperature follows the model hour by
// hour. GitHub's own `schedule` trigger is best effort and skipped most runs in November 2026; Cloudflare cron triggers fire
// on time.
// Secret: GITHUB_TOKEN, a fine-grained token limited to this repository with "Actions: Read and write".
// Deploy: npx wrangler@4 deploy --config cron/wrangler.toml
const WORKFLOW = 'https://api.github.com/repos/YoamFarges/tempeau/actions/workflows/build.yml/dispatches';

export default {
  async scheduled(_event, env) {
    const res = await fetch(WORKFLOW, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'seatemp-cron',
      },
      body: JSON.stringify({ ref: 'main' }),
    });
    // A thrown error shows up as a failed run in the Worker's logs (Cloudflare dashboard → Workers → seatemp-cron).
    if (!res.ok) throw new Error(`GitHub answered ${res.status}: ${await res.text()}`);
  },
};
