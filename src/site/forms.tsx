import { useState } from 'react';
import CrowdRange from '@/components/juice/crowd-range';
import EditInPlace from '@/components/juice/edit-in-place';
import FeedbackPill from '@/components/juice/feedback-pill';
import MentionField from '@/components/juice/mention-field';
import OneLineCard from '@/components/juice/one-line-card';
import PickMany from '@/components/juice/pick-many';
import PromiseButton from '@/components/juice/promise-button';
import PromoField from '@/components/juice/promo-field';
import QuickPoll from '@/components/juice/quick-poll';
import SplitAction from '@/components/juice/split-action';
import { number, plain, toggle, type Entry, type Settings } from './entry';
import { Fit, wait } from './fit';

type Demo = { settings: Settings; small?: boolean };

// A fixed spread of nightly prices, so the page looks the same on the server and in the browser.
const NIGHTS = Array.from({ length: 420 }, (_, i) => {
  const r = (n: number) => Math.abs(Math.sin(i * n) * 9973) % 1;
  return Math.round(Math.min(498, i % 9 ? 44 + (r(12.9) + r(4.1) + r(7.7)) * 92 : 300 + (r(3.3) + r(8.8)) * 88));
});
const PEOPLE = [
  { id: 'ana', name: 'Ana Duarte', about: 'Design' }, { id: 'tom', name: 'Tom Okafor', about: 'Support' }, { id: 'mei', name: 'Mei Lin', about: 'Product' },
  { id: 'jonas', name: 'Jonas Weber', about: 'Engineering' }, { id: 'priya', name: 'Priya Nair', about: 'Engineering' }, { id: 'luca', name: 'Luca Romano', about: 'Sales' }
];
const SKILLS = ['Accessibility', 'Animation', 'Branding', 'Copywriting', 'Figma', 'Illustration', 'Prototyping', 'React', 'Research', 'TypeScript'].map(label => ({ value: label.toLowerCase(), label }));
const MERGES = [
  { id: 'publish', label: 'Publish now', about: 'Goes live for everyone at once' },
  { id: 'schedule', label: 'Schedule', about: 'Pick a day and time for it to go live' },
  { id: 'draft', label: 'Save as draft', about: 'Only your team can see it' }
];
const POLL = [{ id: 'week', label: 'A four-day week', votes: 412 }, { id: 'remote', label: 'Work from anywhere', votes: 388 }, { id: 'hours', label: 'Flexible hours', votes: 203 }, { id: 'budget', label: 'A learning budget', votes: 91 }];

function Save({ settings, small }: Demo) {
  const [tries, setTries] = useState(0);
  return (
    <Fit small={small}>
      <div style={{ display: 'grid', gap: 18, justifyItems: 'center' }}>
        <PromiseButton {...settings} busy="Saving" done="Saved" action={() => wait(1300)}>Save changes</PromiseButton>
        {/* Fails the first time, to show what happens. */}
        <PromiseButton {...settings} busy="Sending" done="Sent" failed="No connection. Try again" action={async () => { await wait(1100); setTries(tries + 1); if (tries % 2 === 0) throw new Error('offline'); }}>Send invoice</PromiseButton>
      </div>
    </Fit>
  );
}
function Title({ settings, small }: Demo) {
  const [name, setName] = useState('Spring campaign');
  const [owner, setOwner] = useState('Ana Duarte');
  const keep = (set: (text: string) => void) => async (text: string) => { await wait(900); set(text); };
  return (
    <Fit small={small}>
      <div style={{ display: 'grid', gap: 16, width: 380, maxWidth: '100%' }}>
        <div style={{ fontSize: 34, fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1.2 }}><EditInPlace {...settings} label="Project name" value={name} onSave={keep(setName)} /></div>
        <div style={{ color: 'var(--muted-foreground)' }}>Owned by <span style={{ color: 'var(--foreground)' }}><EditInPlace {...settings} label="Owner" value={owner} onSave={keep(setOwner)} /></span></div>
      </div>
    </Fit>
  );
}
function Split({ settings, small }: Demo) {
  const [ran, setRan] = useState('');
  return (
    <Fit small={small}>
      <div style={{ display: 'grid', justifyItems: 'center', gap: 14, paddingBottom: 190 }}>
        <SplitAction {...settings} actions={MERGES} onAction={id => setRan(MERGES.find(one => one.id === id)!.label)} />
        <span role="status" style={{ position: 'absolute', marginTop: -36, color: 'var(--muted-foreground)' }}>{ran && `“${ran}” pressed`}</span>
      </div>
    </Fit>
  );
}

const box = plain('className, style', 'string, CSSProperties', '', 'Passed to the outer element.');
export const FORMS: Entry[] = [
  {
    slug: 'pick-many', category: 'components', name: 'Pick Many',
    about: 'A searchable list for several choices. The option you pick flies out of the list and becomes a chip in the field.',
    tip: 'Pick a few skills, type to search, and press Backspace to take the last one out.',
    draws: 'HTML and CSS', idle: 'Runs only when something changes', reduced: 'Chips appear in place',
    props: [
      plain('label', 'string', 'required', 'Label above the field.'),
      plain('options', '{ value, label }[]', 'required', 'Everything people can choose from.'),
      plain('value, defaultValue', 'string[]', '[]', 'The chosen values, in the order they were picked.'),
      plain('onValueChange', '(value: string[]) => void', '', 'Receives the new list of values.'),
      plain('name', 'string', '', 'Sends the choices with a form.'),
      plain('placeholder, empty', 'string', "'Search'", 'Text in the empty field and in an empty list.'),
      number('max', 'Most choices allowed.', 5, 1, 10, 1),
      number('duration', 'How long a choice takes to fly into the field, in milliseconds.', 460, 150, 1200, 10), box
    ],
    usage: a => `import PickMany from '@/components/juice/pick-many';\n\n<PickMany${a}\n  label="Skills"\n  options={[\n    { value: 'react', label: 'React' },\n    { value: 'figma', label: 'Figma' }\n  ]}\n  onValueChange={setSkills}\n/>`,
    Demo: ({ settings, small }) => <Fit small={small}><div style={{ width: 400, maxWidth: '100%', paddingBottom: 210 }}><PickMany {...settings} label="What are you good at?" options={SKILLS} defaultValue={['react', 'animation']} placeholder="Search skills" /></div></Fit>
  },
  {
    slug: 'crowd-range', category: 'components', name: 'Crowd Range',
    about: 'A range slider that shows how many results sit at each value, and lets go of the ones you leave out.',
    tip: 'Drag either handle and watch the count.',
    draws: 'HTML and CSS', idle: 'Runs only when something changes', reduced: 'Bars change at once',
    props: [
      plain('label', 'string', 'required', 'What is being filtered.'),
      plain('values', 'number[]', 'required', 'Every price, size or age you have. The bars are counted from these.'),
      plain('value, defaultValue', '[number, number]', 'the full range', 'Lowest and highest value allowed.'),
      plain('onValueChange', '(range, matches) => void', '', 'Receives the range and how many values are inside it.'),
      plain('min, max', 'number', 'from the values', 'Ends of the slider.'),
      plain('format', '(value: number) => string', 'String', 'Writes the two values, for example as money.'),
      plain('unit', '[string, string]', "['result', 'results']", 'Name of one result and of several.'),
      number('bars', 'Number of bars.', 36, 8, 60, 1),
      number('height', 'Height of the tallest bar in pixels.', 84, 30, 160, 2),
      number('step', 'Distance between two values.', 5, 1, 50, 1), box
    ],
    usage: a => `import CrowdRange from '@/components/juice/crowd-range';\n\n<CrowdRange${a}\n  label="Price per night"\n  values={stays.map(stay => stay.price)}\n  format={price => \`$\${price}\`}\n  unit={['stay', 'stays']}\n  onValueChange={setRange}\n/>`,
    Demo: ({ settings, small }) => <Fit small={small}><div style={{ width: 400, maxWidth: '100%' }}><CrowdRange {...settings} label="Price per night" values={NIGHTS} min={40} max={500} defaultValue={[110, 240]} format={price => `$${price}`} unit={['stay', 'stays']} /></div></Fit>
  },
  {
    slug: 'mention-field', category: 'components', name: 'Mention Field',
    about: 'A text field for comments. Type @ and a list opens at the caret; the name you pick is inked into the line.',
    tip: 'Type @ followed by a letter, then use the arrow keys and Enter.',
    draws: 'HTML and CSS', idle: 'Runs only when something changes', reduced: 'Opens and highlights at once',
    props: [
      plain('label', 'string', 'required', 'Name of the field for screen readers.'),
      plain('people', '{ id, name, about?, picture? }[]', 'required', 'Who can be mentioned.'),
      plain('value, defaultValue', 'string', "''", 'The text.'),
      plain('onValueChange', '(text, mentioned: string[]) => void', '', 'Receives the text and the ids of everyone mentioned.'),
      plain('placeholder', 'string', '', 'Text in the empty field.'),
      number('rows', 'Lines of text the field shows.', 4, 2, 8, 1),
      number('limit', 'Most names to offer at once.', 4, 1, 6, 1), box
    ],
    usage: a => `import MentionField from '@/components/juice/mention-field';\n\n<MentionField${a}\n  label="Comment"\n  people={[{ id: 'ana', name: 'Ana Duarte', about: 'Design' }]}\n  onValueChange={(text, mentioned) => save(text, mentioned)}\n/>`,
    Demo: ({ settings, small }) => <Fit small={small}><div style={{ width: 440, maxWidth: '100%', paddingBottom: 150 }}><MentionField {...settings} label="Comment" people={PEOPLE} placeholder="Add a comment. Type @ to mention someone" defaultValue="The new header is ready. @Mei Lin can you check the copy before Friday? " /></div></Fit>
  },
  {
    slug: 'one-line-card', category: 'components', name: 'One Line Card',
    about: 'A card form on one line. A finished number folds down to its last four digits and makes room for the rest.',
    tip: 'Type the test number 4242 4242 4242 4242.',
    draws: 'HTML and SVG', idle: 'Runs only when something changes', reduced: 'Folds at once',
    props: [
      plain('label', 'string', "'Card details'", 'Label above the field.'),
      plain('onChange', '(details: CardDetails) => void', '', 'Receives number, expiry, cvc, brand and complete. Hand them to your payment provider and never store them: handling raw card numbers has its own security rules (PCI DSS).'),
      number('duration', 'How long the number takes to fold away, in milliseconds.', 520, 150, 1200, 10),
      plain('words', '{ … }', 'English', 'Every text inside, so you can translate it.'),
      toggle('disabled', 'Locks the form.', false), box
    ],
    usage: a => `import OneLineCard from '@/components/juice/one-line-card';\n\n<OneLineCard${a} onChange={card => setReady(card.complete)} />`,
    Demo: ({ settings, small }) => <Fit small={small}><div style={{ width: 400, maxWidth: '100%' }}><OneLineCard {...settings} /></div></Fit>
  },
  {
    slug: 'promo-field', category: 'components', name: 'Promo Field',
    about: 'A discount code field. A good code becomes a ticket, and the total counts down to the new price.',
    tip: 'Try the code FRESH20, then a wrong one.',
    draws: 'HTML and CSS', idle: 'Sleeps once the total has settled', reduced: 'Shows the new price at once',
    props: [
      plain('total', 'number', 'required', 'Total before the discount.'),
      plain('onApply', '(code: string) => Promise<number | null>', 'required', 'Checks a code on your server. Return the amount off, or null.'),
      plain('value, defaultValue', '{ code, off } | null', 'null', 'The code in use.'),
      plain('onValueChange', '(promo) => void', '', 'Called when a code is added or removed.'),
      plain('format', '(amount: number) => string', 'dollars', 'Writes the amounts.'),
      plain('prompt, error', 'string', '', 'The link that opens the field, and the message for a bad code.'),
      plain('words', '{ … }', 'English', 'Every text inside, so you can translate it.'), box
    ],
    usage: a => `import PromoField from '@/components/juice/promo-field';\n\n<PromoField${a} total={cart.total} onApply={code => checkCode(code)} />`,
    Demo: ({ settings, small }) => <Fit small={small}><div style={{ width: 340, maxWidth: '100%' }}><PromoField {...settings} total={148} onApply={async code => { await wait(800); return code === 'FRESH20' ? 29.6 : null; }} /><p style={{ marginTop: 14, color: 'var(--muted-foreground)', fontSize: 14 }}>Demo code: FRESH20</p></div></Fit>
  },
  {
    slug: 'quick-poll', category: 'components', name: 'Quick Poll',
    about: 'A poll whose answers turn into the chart. Vote, and each button fills up to its share.',
    tip: 'Choose an answer, change your mind, or press it again to take it back.',
    draws: 'HTML and CSS', idle: 'Sleeps once the numbers have settled', reduced: 'Shows the result at once',
    props: [
      plain('question', 'string', 'required', 'Heading above the answers.'),
      plain('options', '{ id, label, votes }[]', 'required', 'Votes so far, without the vote of the person looking at it.'),
      plain('value, defaultValue', 'string | null', 'null', 'The chosen answer.'),
      plain('onVote', '(id: string | null) => void', '', 'Receives the answer, or null when it is taken back.'),
      number('duration', 'Seconds for the bars to fill.', 0.8, 0.2, 2, 0.1),
      toggle('open', 'Shows the results before anyone has voted.', false), box
    ],
    usage: a => `import QuickPoll from '@/components/juice/quick-poll';\n\n<QuickPoll${a}\n  question="What matters most in a job?"\n  options={[\n    { id: 'remote', label: 'Work from anywhere', votes: 388 },\n    { id: 'hours', label: 'Flexible hours', votes: 203 }\n  ]}\n  onVote={id => sendVote(id)}\n/>`,
    Demo: ({ settings, small }) => <Fit small={small}><div style={{ width: 400, maxWidth: '100%' }}><QuickPoll {...settings} question="Which perk would you choose?" options={POLL} /></div></Fit>
  },
  {
    slug: 'promise-button', category: 'micro', name: 'Promise Button',
    about: 'A button that runs your async work and tells the truth about it: waiting, done, or failed and ready to retry.',
    tip: 'The second button fails the first time. Press it again.',
    draws: 'HTML and SVG', idle: 'Runs only while your work does', reduced: 'Changes its label without moving',
    props: [
      plain('action', '() => Promise<unknown>', 'required', 'Your work. The button waits for it, and shows the failure if it throws.'),
      plain('children', 'ReactNode', 'required', 'The first label.'),
      plain('busy, done, failed', 'string', "'Saving', 'Saved', …", 'Labels for the other states.'),
      number('reset', 'Seconds before the first label comes back. 0 keeps the result.', 2.4, 0, 8, 0.2),
      toggle('disabled', 'Turns the button off.', false), box
    ],
    usage: a => `import PromiseButton from '@/components/juice/promise-button';\n\n<PromiseButton${a} action={() => saveProfile(form)} busy="Saving" done="Saved">\n  Save changes\n</PromiseButton>`,
    Demo: Save
  },
  {
    slug: 'split-action', category: 'micro', name: 'Split Action',
    about: 'A button with a menu of alternatives. The one you pick rolls into the button and stays there.',
    tip: 'Open the arrow and choose another action.',
    draws: 'HTML and CSS', idle: 'Runs only when something changes', reduced: 'Swaps the label at once',
    props: [
      plain('actions', '{ id, label, about? }[]', 'required', 'The choices. The first one starts in the button.'),
      plain('onAction', '(id: string) => void', 'required', 'Runs when the main part is pressed.'),
      plain('value, defaultValue', 'string', 'the first action', 'The action in the button.'),
      plain('onValueChange', '(id: string) => void', '', 'Called when another action is chosen, so you can remember it.'),
      number('duration', 'How long the menu takes to open, in milliseconds.', 260, 100, 800, 10),
      toggle('disabled', 'Turns the button off.', false), box
    ],
    usage: a => `import SplitAction from '@/components/juice/split-action';\n\n<SplitAction${a}\n  actions={[\n    { id: 'publish', label: 'Publish now', about: 'Goes live at once' },\n    { id: 'draft', label: 'Save as draft' }\n  ]}\n  onAction={id => run(id)}\n/>`,
    Demo: Split
  },
  {
    slug: 'edit-in-place', category: 'micro', name: 'Edit in Place',
    about: 'Text you can click and change where it stands. A line runs out from your click, and nothing around it moves.',
    tip: 'Click the title, type, and press Enter. Escape puts the old text back.',
    draws: 'HTML and CSS', idle: 'Runs only when something changes', reduced: 'Shows the line at once',
    props: [
      plain('label', 'string', 'required', 'What is being edited, for screen readers.'),
      plain('value', 'string', 'required', 'The saved text.'),
      plain('onSave', '(value: string) => unknown', 'required', 'Saves the text. Return a promise to show progress; throw to keep the editor open.'),
      plain('placeholder, error', 'string', "'Empty'", 'Text for an empty value, and the message when saving fails.'),
      plain('allowEmpty', 'boolean', 'false', 'Lets people clear the text.'),
      number('maxLength', 'Most characters allowed.', 40, 5, 200, 1),
      number('line', 'Thickness of the line in pixels.', 2, 1, 5, 0.5), box
    ],
    usage: a => `import EditInPlace from '@/components/juice/edit-in-place';\n\n<h1>\n  <EditInPlace${a} label="Project name" value={name} onSave={rename} />\n</h1>`,
    Demo: Title
  },
  {
    slug: 'feedback-pill', category: 'micro', name: 'Feedback Pill',
    about: '“Was this helpful?” in a small pill. An answer opens it into a note, and sending folds it up again.',
    tip: 'Press a thumb, write a note or skip it.',
    draws: 'HTML and CSS', idle: 'Runs only when something changes', reduced: 'Changes size at once',
    props: [
      plain('onSend', '({ helpful, note? }) => void', 'required', 'Called with the answer straight away, and again with a note if one is sent.'),
      plain('question, thanks', 'string', "'Was this page helpful?'", 'The question, and what it says at the end.'),
      plain('prompts', '{ yes, no }', '', 'What to ask after a yes and after a no.'),
      plain('words', '{ … }', 'English', 'Every text inside, so you can translate it.'),
      number('duration', 'How long the pill takes to change shape, in milliseconds.', 480, 150, 1200, 10), box
    ],
    usage: a => `import FeedbackPill from '@/components/juice/feedback-pill';\n\n<FeedbackPill${a} onSend={answer => track('feedback', answer)} />`,
    Demo: ({ settings, small }) => {
      const [round, setRound] = useState(0);
      return <Fit small={small}><div style={{ display: 'grid', justifyItems: 'center', gap: 18 }}><FeedbackPill key={round} {...settings} onSend={() => {}} /><button type="button" className="button" onClick={() => setRound(round + 1)}>Start again</button></div></Fit>;
    }
  }
];
