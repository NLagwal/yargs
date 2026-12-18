import {NotEmptyArray} from './typings/common-types.js';

export function parseCommand(cmd: string) {
  const extraSpacesStrippedCommand = cmd.replace(/\s{2,}/g, ' ');
  const splitCommand = splitCommandString(extraSpacesStrippedCommand);

  const firstCommand = splitCommand.shift();
  if (!firstCommand) throw new Error(`No command found in: ${cmd}`);

  const parsedCommand: ParsedCommand = {
    cmd: stripBrackets(firstCommand),
    demanded: [],
    optional: [],
  };
  splitCommand.forEach((cmd, i) => {
    let variadic = false;
    cmd = cmd.replace(/\s/g, '');
    if (
      i === splitCommand.length - 1 &&
      (cmd.includes('.]') || cmd.includes('.>'))
    )
      variadic = true;
    if (/^\[/.test(cmd)) {
      parsedCommand.optional.push({
        cmd: stripBrackets(cmd).split('|') as NotEmptyArray<string>,
        variadic,
      });
    } else {
      parsedCommand.demanded.push({
        cmd: stripBrackets(cmd).split('|') as NotEmptyArray<string>,
        variadic,
      });
    }
  });
  return parsedCommand;
}

const whitespaceRegex = /\s/;

// Equivalent to splitting on /\s+(?![^[]*]|[^<]*>)/ but runs in linear time.
function splitCommandString(command: string): string[] {
  const partsReversed: string[] = [];
  let closeBracketAhead = false;
  let closeAngleAhead = false;
  let end = command.length;
  let i = command.length - 1;
  while (i >= 0) {
    if (whitespaceRegex.test(command[i])) {
      const runEnd = i;
      while (i > 0 && whitespaceRegex.test(command[i - 1])) i--;
      if (!closeBracketAhead && !closeAngleAhead) {
        partsReversed.push(command.slice(runEnd + 1, end));
        end = i;
      }
      i--;
      continue;
    }
    const ch = command[i];
    if (ch === '[') closeBracketAhead = false;
    else if (ch === ']') closeBracketAhead = true;
    if (ch === '<') closeAngleAhead = false;
    else if (ch === '>') closeAngleAhead = true;
    i--;
  }
  partsReversed.push(command.slice(0, end));
  return partsReversed.reverse();
}

// Equivalent to command.replace(/\.*[\][<>]/g, '') without backtracking.
function stripBrackets(command: string): string {
  const chars: string[] = [];
  for (const ch of command) {
    if (ch === ']' || ch === '[' || ch === '<' || ch === '>') {
      while (chars.length > 0 && chars[chars.length - 1] === '.') chars.pop();
    } else {
      chars.push(ch);
    }
  }
  return chars.join('');
}

export interface ParsedCommand {
  cmd: string;
  demanded: Positional[];
  optional: Positional[];
}

export interface Positional {
  cmd: NotEmptyArray<string>;
  variadic: boolean;
}
