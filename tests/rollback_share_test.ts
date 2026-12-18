const replay = await Deno.readTextFile(new URL("../research/rollback/replay.html", import.meta.url));
const code = replay.match(/<script>([\s\S]+?)<\/script>/)?.[1];
const fixture = replay.match(/<script type="application\/json" id="recorded">([\s\S]+?)<\/script>/)?.[1];
if (!code || !fixture) throw new Error("Missing public replay script or recorded trace");

const traces = JSON.parse(fixture) as {
  build: string;
  cases: { order: string[]; policy: string; steps: { restored: boolean }[] }[];
};
const start = new Function("document", "location", "navigator", "window", code);
const canonical = "https://decapodlabs.ai/research/rollback/replay.html";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

class Element {
  textContent = "";
  value = "";
  href = "";
  hidden = true;
  disabled = false;
  listeners = new Map<string, () => unknown>();
  addEventListener(event: string, handler: () => unknown) {
    this.listeners.set(event, handler);
  }
}

function loadReplay(fragment = "", clipboardWorks = true, shareAvailable = true) {
  const elements = new Map<string, Element>();
  const clipboard: string[] = [];
  const shared: { title: string; url: string }[] = [];
  const location = { hash: fragment, search: "?repo=intentionally-unshared&source=local" };
  const windowEvents = new Map<string, () => void>();
  let selection = "";
  let ranged = "";
  function get(id: string) {
    if (!elements.has(id)) elements.set(id, new Element());
    return elements.get(id)!;
  }
  get("recorded").textContent = fixture!;
  get("order").value = "east";
  get("policy").value = "stale";
  start(
    {
      getElementById: get,
      createRange: () => ({
        selectNodeContents: (node: Element) => {
          ranged = node.textContent;
        },
      }),
    },
    location,
    {
      clipboard: {
        async writeText(url: string) {
          if (!clipboardWorks) throw new Error("denied");
          clipboard.push(url);
        },
      },
      share: shareAvailable
        ? async (payload: { title: string; url: string }) => {
          shared.push(payload);
        }
        : undefined,
    },
    {
      addEventListener: (event: string, handler: () => void) => {
        windowEvents.set(event, handler);
      },
      getSelection: () => ({
        removeAllRanges() {
          selection = "";
        },
        addRange() {
          selection = ranged;
        },
      }),
    },
  );
  return {
    get,
    clipboard,
    shared,
    selection: () => selection,
    navigate(hash: string) {
      location.hash = hash;
      windowEvents.get("hashchange")?.();
    },
  };
}

const linkFor = (step: string) =>
  `${canonical}#experiment=last-rollback&revision=${traces.build}&step=${step}`;

Deno.test("rollback links restore every approved case and step on a fresh replay", () => {
  let visited = 0;
  for (const recorded of traces.cases) {
    recorded.steps.forEach((entry, index) => {
      const step = `${recorded.order[0]}-${recorded.policy}-${index + 1}`;
      const url = linkFor(step);
      const { get } = loadReplay(new URL(url).hash);
      assert(get("order").value === recorded.order[0], `wrong order for ${step}`);
      assert(get("policy").value === recorded.policy, `wrong policy for ${step}`);
      assert(get("heading").textContent.startsWith(`Step ${index + 1} of `), `wrong step for ${step}`);
      assert(get("restore").textContent.startsWith(entry.restored ? "Restore succeeded" : "Restore failed"),
        `wrong trace outcome for ${step}`);
      assert(get("share-link").href === url, `noncanonical share link for ${step}`);
      visited++;
    });
  }
  assert(visited === 26, "the six public cases must cover all 26 step links");
});

Deno.test("rollback rejects extra, repeated, incorrect and out-of-range share fields", () => {
  const valid = new URL(linkFor("west-recheck-5")).hash;
  for (const invalid of [
    valid + "&repo=intentionally-unshared",
    valid + "&step=east-stale-4",
    valid.replace("experiment=", "source="),
    valid.replace("last-rollback", "another-experiment"),
    valid.replace(traces.build, "unknown-build"),
    valid.replace("west-recheck-5", "west-stale-5"),
    valid.replace("west-recheck-5", "west-recheck-0"),
    valid.replace("west-recheck-5", "west-recheck-6"),
    valid.replace("west-recheck-5", "west-recheck-05"),
    valid.replace("west-recheck-5", "north-stale-4"),
    valid.replace("west-recheck-5", "west-any-policy-4"),
  ]) {
    const { get } = loadReplay(invalid);
    assert(get("share-link").href === linkFor("east-stale-1"), "invalid detail changed the default replay");
  }
});

Deno.test("rollback clipboard, native share and manual selection use only the current canonical link", async () => {
  const initial = new URL(linkFor("east-stale-3")).hash;
  const { get, clipboard, shared } = loadReplay(initial);
  assert(clipboard.length === 0 && shared.length === 0, "reading a replay must never share");
  await get("next").listeners.get("click")!();
  await get("copy-link").listeners.get("click")!();
  await get("native-share").listeners.get("click")!();
  assert(clipboard.join() === linkFor("east-stale-4"), "clipboard leaked context or missed exact step");
  assert(shared.length === 1 && shared[0].url === linkFor("east-stale-4"), "native share did not use exact canonical link");

  const fallback = loadReplay(initial, false, false);
  await fallback.get("copy-link").listeners.get("click")!();
  assert(fallback.get("native-share").hidden, "unsupported native share must stay hidden");
  assert(fallback.selection() === linkFor("east-stale-3"), "manual copy fallback selected other content");
});


Deno.test("rollback restores address and history changes in the same document", () => {
  const west = new URL(linkFor("west-recheck-4")).hash;
  const east = new URL(linkFor("east-stale-4")).hash;
  const { get, navigate } = loadReplay(west);

  navigate(east);
  assert(get("order").value === "east" && get("policy").value === "stale", "navigation retained the prior case");
  assert(get("restore").textContent.startsWith("Restore failed"), "navigation retained the prior outcome");
  assert(get("share-link").href === linkFor("east-stale-4"), "navigation retained the prior share link");

  navigate(west);
  assert(get("share-link").href === linkFor("west-recheck-4"), "history did not restore the preceding case");
  navigate(east);
  assert(get("share-link").href === linkFor("east-stale-4"), "history did not restore the subsequent case");

  navigate(east + "&repo=intentionally-unshared");
  assert(get("share-link").href === linkFor("east-stale-1"), "invalid navigation did not restore the canonical default");
  assert(get("share-status").textContent.includes("Showing the first step"), "invalid navigation did not explain the fallback");
  navigate("");
  assert(get("share-link").href === linkFor("east-stale-1"), "clearing the fragment did not restore the default");
  assert(get("share-status").textContent === "", "canonical default retained a stale error notice");
});
