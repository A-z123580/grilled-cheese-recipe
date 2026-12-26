// The perfect grilled cheese, in one sentence.
//
// How the answer is delivered:
//   - For every regular file sitting in /input, a partner file appears in
//     /output holding the recipe. A name ending in ".in" swaps that suffix
//     for ".out"; any other name simply gains ".out" on the end.
//   - When there is nothing in /input to answer, or /output refuses the
//     writes, the recipe is printed to stdout instead, so running this
//     file by hand always shows the sandwich.
import { mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// One sentence, 198 characters: sourdough for structure, mayo outside for
// an even golden crust (so the pan itself stays dry), two grated cheeses
// for melt plus bite, low heat so the middle liquefies before the bread
// scorches, and a scatter of cheddar under the flip that fries into a
// lacy cheese crust.
const LINE =
  "Mayo the outsides of two sourdough slices, pile grated sharp cheddar and Gruyère edge to edge, cook low in a dry pan 4 minutes a side, scattering more cheddar under the flip for a lacy cheese crust.";

// "test.in" answers as "test.out"; "notes" answers as "notes.out".
function partnerName(inputName: string): string {
  if (inputName.endsWith(".in")) {
    return inputName.slice(0, inputName.length - ".in".length) + ".out";
  }
  return inputName + ".out";
}

// Names of the plain files in /input, skipping dotfiles and directories.
// A missing or unreadable /input is not an error here; it just means the
// stdout fallback below will handle delivery.
function pendingInputs(): string[] {
  let names: string[];
  try {
    names = readdirSync("/input");
  } catch {
    return [];
  }
  return names
    .filter((name) => !name.startsWith("."))
    .filter((name) => {
      try {
        return statSync(join("/input", name)).isFile();
      } catch {
        return false;
      }
    })
    .sort();
}

function main(): void {
  const inputs = pendingInputs();
  let written = 0;

  if (inputs.length > 0) {
    try {
      mkdirSync("/output", { recursive: true });
      for (const name of inputs) {
        try {
          writeFileSync(join("/output", partnerName(name)), LINE + "\n");
          written += 1;
        } catch {
          // One bad name should not cost the rest their answers.
        }
      }
    } catch {
      // /output could not be created; fall through to stdout.
    }
  }

  if (written === 0) {
    console.log(LINE);
  }
}

main();
