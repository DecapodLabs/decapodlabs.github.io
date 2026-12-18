const base = new URL("../research/rollback/", import.meta.url);
const read = (name: string) => Deno.readTextFile(new URL(name, base));
function check(ok: boolean, why: string) {
  if (!ok) throw new Error(why);
}

Deno.test("Rollback experiment marks use a single solid ink and matching geometry", async () => {
  const paths = [];
  for (const [variant, ink] of [["black", "#000"], ["white", "#fff"]]) {
    const svg = await read("brand/rollback-trays-" + variant + ".svg");
    check(
      svg.includes("<title") && svg.includes("<desc") &&
        svg.includes('role="img"'),
      "missing accessible description",
    );
    check(
      !/opacity|gradient|filter|style|href|script|image|url\(/i.test(svg),
      "mark needs standalone opaque geometry",
    );
    check(
      svg.includes('stroke="' + ink + '"') && svg.includes('fill="none"'),
      "wrong ink",
    );
    check(svg.match(/#[0-9a-f]+/gi)?.length === 1, "multiple inks");
    paths.push(svg.match(/<path[^>]+>/g)?.join(""));
  }
  check(!!paths[0] && paths[0] === paths[1], "ink variants diverged");
});

Deno.test("Rollback artwork is discoverable with direct downloads and intact fixture bytes", async () => {
  check(
    (await read("index.html")).includes('href="brand/"'),
    "missing download guide",
  );
  const guide = await read("brand/index.html");
  for (
    const name of [
      "rollback-trays-black.svg",
      "rollback-trays-white.svg",
      "rollback-square-1080.png",
      "../rollback-social-1200x630.png",
      "../rollback-captioned.mp4",
      "../rollback-captioned.vtt",
    ]
  ) {
    check(
      guide.includes('download href="' + name + '"'),
      "missing direct link for " + name,
    );
    check(
      (await Deno.stat(new URL("brand/" + name, base))).size > 0,
      "empty download",
    );
  }
  for (
    const [file, expected] of [
      [
        "rollback-offline.zip",
        "3981a84a031c855f1a1325c69ed42a82b7cee88041222cc2f636b8830bde0e7f",
      ],
      [
        "recorded.json",
        "e9c293331dd195375379360dacf43c72160a76bac3574d1004fc91a3a08e17ea",
      ],
    ]
  ) {
    const bytes = await Deno.readFile(new URL(file, base));
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    check(
      Array.from(digest, (b) => b.toString(16).padStart(2, "0")).join("") ===
        expected,
      file + " changed",
    );
  }
});
