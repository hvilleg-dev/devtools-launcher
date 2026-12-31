import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export function project(files: Record<string, unknown>): string {
  const dir = mkdtempSync(join(tmpdir(), 'dtl-'));
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(dir, name), typeof content === 'string' ? content : JSON.stringify(content));
  }
  return dir;
}

export function sink(): { text: string; write(chunk: string): boolean } {
  const s = {
    text: '',
    write(chunk: string) {
      s.text += chunk;
      return true;
    },
  };
  return s;
}

/** A command that prints a line, portable across shells. */
export function echo(text: string, code = 0): string {
  return `node -e "console.log('${text}'); process.exit(${code})"`;
}
