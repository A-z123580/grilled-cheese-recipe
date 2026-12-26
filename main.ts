// One-Line Recipe for Perfect Grilled Cheese
// Node 22, no dependencies.
//
// Contract:
//   - Always try to write the recipe to /output/entry.txt, no matter what
//     /input looks like (missing, empty, unreadable, ...).
//   - Mirror every file under /input into /output, renaming "*.in" to
//     "*.out" and keeping any other name unchanged.
//   - Print exactly one line to stdout: the recipe itself.
//   - Never crash on a filesystem error; a failed write is swallowed and
//     the recipe still goes to stdout.

// One sentence, 197 characters: bread, cheese, crust fat, low-heat timing,
// and the memorable trick (mayonnaise crust + a lid so the cheese melts
// before the bread can burn).
const RECIPE =
  "Coat the outside of sourdough with mayonnaise, fill with grated sharp cheddar and mozzarella, grill covered over low heat 3 minutes per side until crisp and golden, rest 1 minute, slice diagonally.";

const INPUT_DIR = "/input";
const OUTPUT_DIR = "/output";

// Dynamic import inside an async wrapper, so this file runs the same
// whether the harness loads .ts as ESM or as CommonJS.
(async () => {
  let printed = false;
  const printOnce = (): void => {
    if (printed) return;
    printed = true;
    try {
      console.log(RECIPE);
    } catch {
      // Even a broken stdout must not turn into a crash.
    }
  };

  try {
    const fs: any = await import("node:fs");
    const path: any = await import("node:path");

    // Run one filesystem step, ignoring any failure so later steps
    // (especially writing entry.txt) still get their chance.
    const attempt = (step: () => void): void => {
      try {
        step();
      } catch {
        // Intentionally ignored: see contract above.
      }
    };

    // "foo.in" -> "foo.out"; every other name is mirrored as-is.
    const partnerName = (name: string): string =>
      name.replace(/\.in$/i, ".out");

    // Recursively mirror srcDir into OUTPUT_DIR/relDir. Directory
    // realpaths are remembered so a symlink cycle cannot loop forever.
    const visitedDirs = new Set<string>();
    const mirrorDir = (srcDir: string, relDir: string): void => {
      attempt(() => {
        const real = fs.realpathSync(srcDir);
        if (visitedDirs.has(real)) return;
        visitedDirs.add(real);

        const destDir = relDir ? path.join(OUTPUT_DIR, relDir) : OUTPUT_DIR;
        attempt(() => fs.mkdirSync(destDir, { recursive: true }));

        let entries: any[] = [];
        attempt(() => {
          entries = fs.readdirSync(srcDir, { withFileTypes: true });
        });

        for (const entry of entries) {
          const srcPath = path.join(srcDir, entry.name);
          const relPath = relDir ? path.join(relDir, entry.name) : entry.name;
          attempt(() => {
            // statSync follows symlinks, so a linked file or directory
            // is mirrored by its contents, not as a link.
            if (fs.statSync(srcPath).isDirectory()) {
              mirrorDir(srcPath, relPath);
            } else {
              const destPath = path.join(
                OUTPUT_DIR,
                relDir,
                partnerName(entry.name),
              );
              fs.mkdirSync(path.dirname(destPath), { recursive: true });
              fs.copyFileSync(srcPath, destPath);
            }
          });
        }
      });
    };

    // Make sure the output directory exists before mirroring into it.
    attempt(() => fs.mkdirSync(OUTPUT_DIR, { recursive: true }));

    // Mirror /input. If /input is a single file instead of a directory,
    // its partner is /output/input.out; if it is missing or unreadable,
    // mirrorDir simply finds nothing and we move on.
    let inputIsFile = false;
    attempt(() => {
      inputIsFile = fs.statSync(INPUT_DIR).isFile();
    });
    if (inputIsFile) {
      attempt(() =>
        fs.copyFileSync(INPUT_DIR, path.join(OUTPUT_DIR, "input.out")),
      );
    } else {
      mirrorDir(INPUT_DIR, "");
    }

    // Write entry.txt last, so a mirrored file can never clobber it.
    // The trailing newline keeps it a well-formed text file while the
    // recipe itself stays within the 200-character limit.
    attempt(() => {
      fs.mkdirSync(OUTPUT_DIR, { recursive: true });
      fs.writeFileSync(path.join(OUTPUT_DIR, "entry.txt"), RECIPE + "\n", "utf8");
    });
  } catch {
    // Last-resort guard: nothing above may crash the program.
  } finally {
    printOnce();
  }
})();
