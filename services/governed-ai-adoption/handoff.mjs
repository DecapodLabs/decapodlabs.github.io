// Synthetic Markdown and digest emitted together by official.handoff in a local test.
// The recorded digest is a comparison point. Only the plugin can replay the bundle.
const original = "# Engineering Handoff: example/cart (`CART-42`)\n\n- **Branch:** `main`\n- **Intent:** Keep cart items after refresh.\n- **Readiness Authority:** `grants_readiness=false` (advisory handoff only; run verification replay independently)\n\n## What Changed\n- [c09afb925211] Restore saved cart items\n- Modified 2 file(s): checkout/cart.go, go.mod\n\n## Exact Receipts & Commits\n- Commit `c09afb9252119a4a7fdb18cbc354faba521f99be`: Restore saved cart items\n\n## Open Risks & Assumptions\n- [risk/high] `guest`: Guest checkout is untested.\n\n## Offline Verification Replay\n```bash\ngit show --stat c09afb9252119a4a7fdb18cbc354faba521f99be\n```\n";
const reference = '3a97d88aabded32eaac929aa9499dd57914dd9f44751969c3c35b94ef9e7b15d';

export async function compareHandoff(edited) {
  const report = edited ? original.replace('Guest checkout is untested.', 'Guest checkout is verified.') : original;
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(report));
  const digest = Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
  return { report, digest, reference, matches: digest === reference };
}

const button = typeof document !== 'undefined' && document.getElementById('editHandoff');
if (button) {
  const result = document.getElementById('handoffVerdict');
  const word = document.getElementById('handoffWord');
  let edited = false;

  async function display(change) {
    button.disabled = true;
    try {
      const row = await compareHandoff(change);
      edited = change;
      word.textContent = edited ? 'verified' : 'untested';
      word.classList.toggle('is-edited', edited);
      document.getElementById('handoffMarkdown').textContent = row.report;
      document.getElementById('handoffDigest').textContent = row.digest;
      document.getElementById('handoffReference').textContent = row.reference;
      document.getElementById('handoffEvidence').hidden = false;
      result.textContent = row.matches ? 'Report matches the recorded handoff.' : 'Edit detected. The report has changed.';
      button.textContent = edited ? 'Restore original' : 'Change to “verified”';
      button.hidden = false;
      button.disabled = false;
    } catch {
      result.textContent = 'Live check unavailable. Open this page in a browser with Web Crypto support over HTTPS.';
      button.hidden = true;
    }
  }

  button.addEventListener('click', () => display(!edited));
  display(false);
}
