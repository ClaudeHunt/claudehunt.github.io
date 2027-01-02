// Turns the chosen add-ons into as few steps as possible: [title, text, link?].
const NPX = 'npx claude-code-templates@latest';
export function commands(chosen) {
  const flags = new Map(), inside = [], terminal = [], prompts = [], byHand = [];
  for (const { name, command, link } of chosen) {
    if (!command) byHand.push([name, 'Follow the steps on its page', link]);
    else if (command.startsWith(`${NPX} `)) {
      const [flag, path] = command.slice(NPX.length + 1).split(' ');
      flags.set(flag, [...(flags.get(flag) ?? []), path]);
    } else if (command.startsWith('/loop')) prompts.push([`When you need it: ${name}`, command]);
    else (command.startsWith('/') ? inside : terminal).push(command);
  }
  if (flags.size) terminal.unshift([NPX, ...[...flags].map(([f, p]) => `${f} ${p.join(',')}`)].join(' '));
  return [
    ...(terminal.length ? [['In a terminal, inside your project folder', terminal.join('\n')]] : []),
    ...(inside.length ? [['In Claude Code, one line at a time', inside.join('\n')]] : []),
    ...prompts, ...byHand,
  ];
}
