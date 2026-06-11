// Terminal progress bar — renders e.g.  [████████░░░░░░░░] 126/250  (spec #14).

const FILLED = "█";
const EMPTY = "░";

export function renderBar(current: number, total: number, width = 16): string {
  const ratio = total > 0 ? Math.min(current / total, 1) : 0;
  const filled = Math.round(ratio * width);
  const bar = FILLED.repeat(filled) + EMPTY.repeat(Math.max(0, width - filled));
  const pct = String(Math.round(ratio * 100)).padStart(3, " ");
  return `[${bar}] ${current}/${total} (${pct}%)`;
}

/**
 * Live, single-line progress reporter. Call `.tick(label)` after each item and
 * `.done()` when finished. Falls back to plain lines when stdout is not a TTY.
 */
export function createProgress(total: number, title = "Progress") {
  let current = 0;
  const isTty = Boolean(process.stdout.isTTY);

  const draw = (label: string) => {
    const line = `${title} ${renderBar(current, total)} ${label}`.trimEnd();
    if (isTty) {
      process.stdout.clearLine?.(0);
      process.stdout.cursorTo?.(0);
      process.stdout.write(line.slice(0, (process.stdout.columns ?? 120) - 1));
    } else {
      process.stdout.write(line + "\n");
    }
  };

  return {
    tick(label = "") {
      current += 1;
      draw(label);
    },
    log(message: string) {
      // Print a message on its own line without disturbing the bar.
      if (isTty) {
        process.stdout.clearLine?.(0);
        process.stdout.cursorTo?.(0);
      }
      process.stdout.write(message + "\n");
      draw("");
    },
    done(label = "complete") {
      draw(label);
      process.stdout.write("\n");
    },
  };
}
