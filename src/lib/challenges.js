// One challenge a week, starting on a Monday. The list repeats when it ends, so add new ones before then.
const START = Date.UTC(2026, 11, 28), WEEK = 7 * 864e5;
export const CHALLENGES = [
  { title: 'Explain your job with one picture', text: 'Ask Claude to draw a simple diagram that a ten-year-old would understand.', hint: 'Say what people always get wrong about your job.', icon: 'you' },
  { title: 'Save yourself one hour', text: 'Pick a boring task you do every week and hand it to Claude. Show the before and the after.', hint: 'Let Claude ask you questions about the task first.', icon: 'clock' },
  { title: 'Build a tiny game', text: 'Make a game that someone can learn in ten seconds and finish in one minute.', hint: 'Ask for one page and one rule. Add more only when it is fun.', icon: 'target' },
  { title: 'Make a 30-second film', text: 'Turn one true story into a short video with a video skill.', hint: 'Write the last sentence first.', icon: 'clock' },
  { title: 'Teach one hard idea', text: 'Choose something you found hard at school and make the page you needed then.', hint: 'Test it on a person before you send it.', icon: 'doc' },
  { title: 'Help a local shop', text: 'Make something useful for a small business near you: a price list, a poster or a simple page.', hint: 'Ask the owner first, and keep private details out.', icon: 'box' },
  { title: 'Connect two apps', text: 'Use an MCP server to do something that normally needs copy and paste.', hint: 'Begin with reading only.', icon: 'plug' },
  { title: 'Write a skill of your own', text: 'Teach Claude one thing you know well, in a single SKILL.md file.', hint: 'Include one good example and one bad one.', icon: 'puzzle' },
  { title: 'Turn numbers into a story', text: 'Take a public data set and show the one thing in it that surprises people.', hint: 'Link to the source, and check two numbers by hand.', icon: 'chart' },
  { title: 'Make the web easier for someone', text: 'Build a page or tool for a person who finds normal websites hard to use.', hint: 'Try it with the keyboard only.', icon: 'globe' },
  { title: 'Fix something old', text: 'Give Claude an old project, document or website and bring it back to life.', hint: 'Keep a copy of the original for the before picture.', icon: 'gear' },
  { title: 'Catch Claude being wrong', text: 'Find a question where Claude gives a confident wrong answer, then find the prompt that fixes it.', hint: 'Show how you checked the right answer.', icon: 'search' },
  { title: 'Your best prompt', text: 'Share the one prompt you use most, and show the result it gives.', hint: 'Explain why each line is there.', icon: 'trophy' },
];
const iso = (t) => new Date(t).toISOString().slice(0, 10);
export const weekOf = (date) => Math.floor((new Date(date).getTime() - START) / WEEK);
export function challenge(now = Date.now()) {
  const n = Math.max(0, weekOf(now));
  return { ...CHALLENGES[n % CHALLENGES.length], n: n + 1, from: iso(START + n * WEEK), to: iso(START + n * WEEK + 6 * 864e5) };
}
