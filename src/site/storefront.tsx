import { useEffect, useRef, useState, type ReactNode } from 'react';
import ChatThread, { type ChatMessage } from '@/components/juice/chat-thread';
import CodeSteps from '@/components/juice/code-steps';
import LaneBoard from '@/components/juice/lane-board';
import LogoRelay from '@/components/juice/logo-relay';
import OpenSlots from '@/components/juice/open-slots';
import SeatPricing from '@/components/juice/seat-pricing';
import SwatchCard from '@/components/juice/swatch-card';
import TidyCart from '@/components/juice/tidy-cart';
import { number, plain, type Entry, type Settings } from './entry';
import { Fit, wait } from './fit';

type Demo = { settings: Settings; small?: boolean };

/** One armchair in any fabric, drawn for the product card. */
const Chair = ({ seat, side, dark }: { seat: string; side: string; dark: string }) => (
  <svg viewBox="0 0 300 300" aria-hidden>
    <ellipse cx="150" cy="252" rx="96" ry="9" fill="#000" opacity=".16" />
    <path d="M84 214 74 250M216 214l10 36M108 218l-3 26M192 218l3 26" stroke="#4a3526" strokeWidth="8" strokeLinecap="round" />
    <path d="M92 96q0-34 34-34h48q34 0 34 34v76H92Z" fill={side} />
    <path d="M104 100q0-27 27-27h38q27 0 27 27v66h-92Z" fill={seat} />
    <path d="M150 74v88" stroke={dark} strokeWidth="2" opacity=".35" />
    <path d="M62 142q0-19 19-19t19 19v44h100v-44q0-19 19-19t19 19v60q0 18-18 18H80q-18 0-18-18Z" fill={side} />
    <path d="M100 160q0-9 9-9h82q9 0 9 9v24q0 7-7 7h-86q-7 0-7-7Z" fill={seat} />
    <path d="M100 189h100v5H100z" fill={dark} opacity=".3" />
    <path d="M70 144q0-12 11-12M230 144q0-12-11-12" fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="3" strokeLinecap="round" />
  </svg>
);
const CHAIRS = [
  { id: 'clay', label: 'Clay', color: '#c8603f', backdrop: '#f0cdb9', picture: <Chair seat="#d9714f" side="#bd5637" dark="#7a2f1a" /> },
  { id: 'moss', label: 'Moss', color: '#6c7f4c', backdrop: '#d5dcbd', picture: <Chair seat="#7f935c" side="#64774a" dark="#35431f" /> },
  { id: 'ink', label: 'Ink', color: '#2f4468', backdrop: '#b9c9e2', picture: <Chair seat="#3d5580" side="#2b3f63" dark="#121f38" /> },
  { id: 'oat', label: 'Oat', color: '#dccbaa', backdrop: '#a98f6b', picture: <Chair seat="#eadcc0" side="#d4c19c" dark="#8d7748" /> },
  { id: 'plum', label: 'Plum', color: '#6d3a58', backdrop: '#dcbccd', picture: <Chair seat="#814868" side="#66354f" dark="#331525" />, soldOut: true }
];
const thing = (back: string, art: ReactNode) => <svg viewBox="0 0 52 52" aria-hidden style={{ stroke: 'none' }}><rect width="52" height="52" fill={back} />{art}</svg>;
const GOODS = [
  { id: 'mug', name: 'Stoneware mug', note: 'Sand', price: 18, quantity: 2, picture: thing('#e7d7bf', <><path d="M14 17h20v17q0 5-5 5H19q-5 0-5-5Z" fill="#8a5a3c" stroke="none" /><path d="M34 21h3q4 0 4 5t-4 5h-3" stroke="#8a5a3c" strokeWidth="3" /><path d="M14 17h20v4H14z" fill="#a87350" stroke="none" /></>) },
  { id: 'beans', name: 'Coffee beans', note: '500 g, medium roast', price: 14.5, quantity: 1, picture: thing('#cfdccb', <><path d="M16 14h20l2 27H14Z" fill="#2f5d4a" stroke="none" /><path d="M15.5 13h21v4h-21z" fill="#1f4435" stroke="none" /><ellipse cx="26" cy="29" rx="5" ry="6.5" fill="#e9dfc7" stroke="none" /><path d="M26 23q-2 6 0 12" stroke="#2f5d4a" strokeWidth="1.6" /></>) },
  { id: 'kettle', name: 'Pour-over kettle', note: 'Matte black', price: 46, quantity: 1, picture: thing('#f0c9a8', <><path d="M19 20h17l4 20H16Z" fill="#26262b" stroke="none" /><path d="M17 36Q10 32 9 20" stroke="#26262b" strokeWidth="3" /><path d="M36 22q10 1 7 15" stroke="#7b4a2b" strokeWidth="3" /><path d="M24 20v-3h7v3" stroke="#26262b" strokeWidth="3" /></>) }
];
// Free times on the working days of two fixed weeks, so the demo never runs out.
const TIMES = [4, 5, 6, 7, 8, 11, 12, 13, 14].flatMap((day, n) =>
  ['09:00', '09:30', '10:30', '11:00', '13:00', '14:30', '15:00', '16:30'].filter((_, i) => (i * 5 + n * 3) % 7 > (n % 3)).slice(-6).map(time => `2027-01-${String(day).padStart(2, '0')}T${time}:00Z`));
const LANES = [{ id: 'todo', title: 'To do' }, { id: 'doing', title: 'In progress', limit: 2 }, { id: 'done', title: 'Done' }];
const CARDS = [
  { id: '1', lane: 'todo', title: 'Write the welcome email', foot: 'Due Friday' }, { id: '2', lane: 'todo', title: 'Shorter sign-up form', foot: 'Design' }, { id: '3', lane: 'todo', title: 'Ask five customers about exports' },
  { id: '4', lane: 'doing', title: 'Dark mode for invoices', foot: 'Design' }, { id: '5', lane: 'doing', title: 'Speed up search', foot: 'Due Tuesday' }, { id: '6', lane: 'done', title: 'New pricing page', foot: 'Live since Monday' }
];
const STEPS = [
  { title: 'Start with a button', text: 'It only shows a number for now.', code: `export function Counter() {\n  return (\n    <button>\n      Count is 0\n    </button>\n  );\n}` },
  { title: 'Give it a memory', text: 'useState keeps the number between two renders.', code: `import { useState } from 'react';\n\nexport function Counter() {\n  const [count, setCount] = useState(0);\n  return (\n    <button>\n      Count is {count}\n    </button>\n  );\n}` },
  { title: 'Make it count', text: 'Each press asks React for a number that is one higher.', code: `import { useState } from 'react';\n\nexport function Counter() {\n  const [count, setCount] = useState(0);\n  return (\n    <button onClick={() => setCount(count + 1)}>\n      Count is {count}\n    </button>\n  );\n}` },
  { title: 'Move the logic out', text: 'Now any component can count.', code: `import { useState } from 'react';\n\nfunction useCounter() {\n  const [count, setCount] = useState(0);\n  return { count, add: () => setCount(count + 1) };\n}\n\nexport function Counter() {\n  const { count, add } = useCounter();\n  return (\n    <button onClick={add}>\n      Count is {count}\n    </button>\n  );\n}` }
];
// Made-up companies.
const LOGOS = ([
  ['Halden', 'M4 4h5v16H4zM15 4h5v16h-5zM9 10h6v4H9z'], ['Ostro', 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 6a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z'], ['Fernhill', 'M12 2c6 5 7 12 0 20C5 14 6 7 12 2Z'], ['Kite', 'M12 2 21 10 12 22 3 10Z'],
  ['Bluebird', 'M2 13c6 0 8-9 17-8l3 2-3 1c0 8-6 12-12 11 3-1 4-2 5-3-5 1-8-1-10-3Z'], ['Maple', 'M12 2l3 6 6-1-3 6 3 3-7 1-1 5h-2l-1-5-7-1 3-3-3-6 6 1Z'], ['Northwind', 'M3 8h12a3 3 0 1 0-3-3h3M3 12h17M3 16h10a3 3 0 1 1-3 3h3'], ['Quarry', 'M2 20 9 6l4 7 3-4 6 11Z'],
  ['Tandem', 'M8 4a8 8 0 0 0 0 16h2V4Zm6 0v16h2a8 8 0 0 0 0-16Z'], ['Lumen', 'M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.5 15.5 19 19M19 5l-3.5 3.5M8.5 15.5 5 19']
] as const).map(([name, d]) => {
  const open = name === 'Northwind' || name === 'Lumen';
  return { name, logo: <span style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 19, fontWeight: 650, letterSpacing: '-0.03em' }}><svg viewBox="0 0 24 24" width="23" height="23" fill={open ? 'none' : 'currentColor'} fillRule="evenodd" stroke={open ? 'currentColor' : 'none'} strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d={d} /></svg>{name}</span> };
});

const ANSWERS = ['Yes, we can. What is the order number?', 'Got it. I changed the address and the parcel is still on time for Thursday.', 'Happy to help! Anything else I can look at?'];
function Support({ settings, small }: Demo) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: '1', text: 'Hi, this is Tom from support.' }, { id: '2', text: 'How can I help today?', note: '10:02' }, { id: '3', mine: true, text: 'I moved last week. Can you send my order to the new place?', note: '10:03' }, { id: '4', text: ANSWERS[0], note: '10:03' }
  ]);
  const [typing, setTyping] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const send = (text: string) => {
    const turn = messages.filter(message => message.mine).length;
    setMessages(all => [...all, { id: `${all.length + 1}`, mine: true, text, note: 'Now' }]);
    timers.current.push(
      setTimeout(() => setTyping(true), 700),
      setTimeout(() => { setTyping(false); setMessages(all => [...all, { id: `${all.length + 1}`, text: ANSWERS[1 + (turn + 1) % 2], note: 'Now' }]); }, 2500)
    );
  };
  return <Fit small={small} scale={0.58}><div style={{ width: 380, maxWidth: '100%' }}><ChatThread {...settings} name="Tom" messages={messages} typing={typing || !!small} onSend={send} /></div></Fit>;
}

const box = plain('className, style', 'string, CSSProperties', '', 'Passed to the outer element.');
export const STOREFRONT: Entry[] = [
  {
    slug: 'lane-board', category: 'components', name: 'Lane Board',
    about: 'A task board. Pick a card up and it leans into the move, while the others step aside to show where it will land.',
    tip: 'Drag a card to another lane. From the keyboard, press Space and use the arrow keys.',
    draws: 'HTML and CSS', idle: 'Runs only when something changes', reduced: 'Cards change places at once',
    props: [
      plain('lanes', '{ id, title, limit? }[]', 'required', 'The columns. The count turns red above the limit.'),
      plain('cards, defaultCards', '{ id, lane, title, foot? }[]', '[]', 'The cards in order.'),
      plain('onCardsChange', '(cards) => void', '', 'Receives every card in its new order once one is put down.'),
      plain('label', 'string', "'Board'", 'Name for screen readers.'),
      number('tilt', 'How far a card leans while you carry it, in degrees.', 5, 0, 15, 1),
      number('duration', 'How long cards take to make room, in milliseconds.', 340, 100, 1000, 10), box
    ],
    usage: a => `import LaneBoard from '@/components/juice/lane-board';\n\n<LaneBoard${a}\n  lanes={[{ id: 'todo', title: 'To do' }, { id: 'done', title: 'Done' }]}\n  defaultCards={[{ id: '1', lane: 'todo', title: 'Write the welcome email' }]}\n  onCardsChange={save}\n/>`,
    Demo: ({ settings, small }) => <Fit small={small} scale={0.5}><div style={{ width: 760, maxWidth: '100%', overflowX: 'auto', padding: 4 }}><LaneBoard {...settings} lanes={LANES} defaultCards={CARDS} /></div></Fit>
  },
  {
    slug: 'open-slots', category: 'components', name: 'Open Slots',
    about: 'A booking calendar under a small sky. The sun moves to the hour you point at, so you see what time of day you are choosing.',
    tip: 'Run over the times and watch the sun, then book one.',
    draws: 'HTML and CSS', idle: 'Runs only when something changes', reduced: 'Changes at once',
    props: [
      plain('slots', 'string[]', 'required', 'Free start times as ISO dates.'),
      plain('onBook', '(slot: string) => unknown', 'required', 'Books a time. Return a promise to show progress; throw to let people choose again.'),
      plain('timeZone', 'string', "'UTC'", 'Time zone for the times shown. Pass the visitor’s.'),
      plain('locale', 'string', "'en'", 'Language of the days and times.'),
      plain('title, choose, confirm, booked, none, error, change', 'string', '', 'The texts.'),
      plain('free', '(count: number) => string', '', 'Says how many times are free on a day.'),
      plain('names', '{ earlier, later, day }', '', 'Names of the week buttons and the days, for screen readers.'),
      number('weekStart', 'First day of the week, from 0 for Sunday.', 1, 0, 6, 1), box
    ],
    usage: a => `import OpenSlots from '@/components/juice/open-slots';\n\n<OpenSlots${a}\n  slots={['2027-03-02T09:30:00Z', '2027-03-02T11:00:00Z']}\n  timeZone="Europe/Paris"\n  onBook={slot => book(slot)}\n/>`,
    Demo: ({ settings, small }) => <Fit small={small} scale={0.52}><div style={{ width: 400, maxWidth: '100%' }}><OpenSlots {...settings} slots={TIMES} title="Book a fitting" onBook={() => wait(900)} /></div></Fit>
  },
  {
    slug: 'tidy-cart', category: 'components', name: 'Tidy Cart',
    about: 'A shopping cart that keeps itself in order. Rows close the gap when one leaves, the total counts, and a van drives up to free shipping.',
    tip: 'Add another mug, then remove something and undo it.',
    draws: 'HTML and SVG', idle: 'Sleeps once the total has settled', reduced: 'Changes at once',
    props: [
      plain('items, defaultItems', '{ id, name, price, quantity, note?, picture? }[]', '[]', 'What is in the cart.'),
      plain('onItemsChange', '(items) => void', '', 'Called when an amount changes or something is removed.'),
      plain('onCheckout', '(items) => void', '', 'Runs when the button is pressed.'),
      plain('format', '(amount: number) => string', 'dollars', 'Writes the prices.'),
      plain('title, checkout, empty', 'string', '', 'The heading, the button and the note for an empty cart.'),
      plain('words', '{ … }', 'English', 'Every text inside, so you can translate it.'),
      number('freeFrom', 'Order value that ships for free. 0 hides the bar.', 120, 0, 300, 5),
      number('duration', 'How long rows take to close a gap, in milliseconds.', 420, 150, 1200, 10), box
    ],
    usage: a => `import TidyCart from '@/components/juice/tidy-cart';\n\n<TidyCart${a}\n  defaultItems={[{ id: 'mug', name: 'Stoneware mug', price: 18, quantity: 2 }]}\n  onCheckout={items => pay(items)}\n/>`,
    Demo: ({ settings, small }) => <Fit small={small} scale={0.52}><div style={{ width: 420, maxWidth: '100%' }}><TidyCart {...settings} defaultItems={GOODS} /></div></Fit>
  },
  {
    slug: 'swatch-card', category: 'components', name: 'Swatch Card',
    about: 'A product card where the color you pick spreads over the picture from the very dot you pressed.',
    tip: 'Press the color dots, quickly if you like.',
    draws: 'HTML and CSS', idle: 'Runs only when something changes', reduced: 'Changes color at once',
    props: [
      plain('name, price', 'string', 'required', 'The texts under the picture.'),
      plain('options', '{ id, label, color, backdrop, picture, soldOut? }[]', 'required', 'One entry per color. picture can be an image or your own drawing.'),
      plain('value, defaultValue', 'string', 'the first option', 'The chosen color.'),
      plain('onValueChange', '(id: string) => void', '', 'Receives the chosen color.'),
      plain('children', 'ReactNode', '', 'Anything below the dots, such as an “Add to cart” button.'),
      number('ratio', 'Shape of the picture, width divided by height.', 1, 0.6, 1.8, 0.05),
      number('duration', 'How long a new color takes to spread, in milliseconds.', 720, 200, 2000, 20), box
    ],
    usage: a => `import SwatchCard from '@/components/juice/swatch-card';\n\n<SwatchCard${a}\n  name="Lounge chair"\n  price="$480"\n  options={[{ id: 'clay', label: 'Clay', color: '#c8603f', backdrop: '#f0cdb9', picture: <img src="/clay.webp" alt="" /> }]}\n/>`,
    Demo: ({ settings, small }) => <Fit small={small} scale={0.62}><div style={{ width: 310, maxWidth: '100%' }}><SwatchCard {...settings} name="Lounge chair" price="$480" options={CHAIRS} /></div></Fit>
  },
  {
    slug: 'seat-pricing', category: 'components', name: 'Seat Pricing',
    about: 'Pricing by team size. Seats fill up as you slide, and the price per seat drops a step each time you reach a new tier.',
    tip: 'Slide past 25 and 75, then switch to yearly.',
    draws: 'HTML and CSS', idle: 'Sleeps once the price has settled', reduced: 'Shows each price at once',
    props: [
      plain('tiers', '{ from, price }[]', 'required', 'Price of one seat per month, by team size. Each applies to every seat once the team reaches it.'),
      plain('value, defaultValue', 'number', '12', 'Number of seats.'),
      plain('onValueChange', '(seats, total) => void', '', 'Receives the seats and the monthly total.'),
      plain('format', '(amount: number) => string', 'dollars', 'Writes the prices.'),
      plain('unit', '[string, string]', "['seat', 'seats']", 'Name of one seat and of several.'),
      plain('words', '{ … }', 'English', 'Every text inside, so you can translate it.'),
      number('max', 'Most seats on the slider.', 120, 10, 500, 10),
      number('yearlyMonths', 'Months to pay for when paying yearly. 0 hides the switch.', 10, 0, 12, 1), box
    ],
    usage: a => `import SeatPricing from '@/components/juice/seat-pricing';\n\n<SeatPricing${a}\n  tiers={[{ from: 1, price: 12 }, { from: 25, price: 9 }, { from: 75, price: 7 }]}\n  onValueChange={(seats, total) => setPlan({ seats, total })}\n/>`,
    Demo: ({ settings, small }) => <Fit small={small} scale={0.56}><div style={{ width: 440, maxWidth: '100%' }}><SeatPricing {...settings} tiers={[{ from: 1, price: 12 }, { from: 25, price: 9 }, { from: 75, price: 7 }]} /></div></Fit>
  },
  {
    slug: 'chat-thread', category: 'components', name: 'Chat Thread',
    about: 'A chat window. Your words lift out of the text box into a bubble, and the typing dots grow into the reply.',
    tip: 'Write something and press Enter.',
    draws: 'HTML and CSS', idle: 'Moves only while someone is typing', reduced: 'Messages appear in place',
    props: [
      plain('messages', '{ id, text, mine?, note? }[]', 'required', 'The conversation, oldest first.'),
      plain('onSend', '(text: string) => void', 'required', 'Receives what was written. Add it to messages.'),
      plain('name', 'string', 'required', 'Who you are talking to.'),
      plain('typing', 'boolean', 'false', 'Shows that the other side is writing.'),
      plain('placeholder', 'string', "'Write a message'", 'Text in the empty box.'),
      number('height', 'Height in pixels.', 420, 260, 640, 10),
      number('bounce', 'How much a bubble springs when it lands.', 0.5, 0, 1, 0.05), box
    ],
    usage: a => `import ChatThread from '@/components/juice/chat-thread';\n\n<ChatThread${a}\n  name="Tom"\n  messages={messages}\n  typing={typing}\n  onSend={text => send(text)}\n/>`,
    Demo: Support
  },
  {
    slug: 'code-steps', category: 'components', name: 'Code Steps',
    about: 'Code that explains itself. Between steps, lines you already know slide to their new place and only the new ones light up.',
    tip: 'Press Next and follow the lines.',
    draws: 'HTML and CSS', idle: 'Runs only when something changes', reduced: 'Changes step at once',
    props: [
      plain('steps', '{ title, text?, code }[]', 'required', 'The same file at each step of the explanation.'),
      plain('step, defaultStep', 'number', '0', 'The current step.'),
      plain('onStepChange', '(step: number) => void', '', 'Receives the new step.'),
      plain('file', 'string', '', 'File name above the code.'),
      plain('numbers', 'boolean', 'true', 'Shows line numbers.'),
      number('duration', 'How long lines take to move, in milliseconds.', 480, 150, 1500, 10), box
    ],
    usage: a => `import CodeSteps from '@/components/juice/code-steps';\n\n<CodeSteps${a}\n  file="counter.tsx"\n  steps={[\n    { title: 'Start with a button', code: first },\n    { title: 'Give it a memory', code: second }\n  ]}\n/>`,
    Demo: ({ settings, small }) => <Fit small={small} scale={0.56}><CodeSteps {...settings} file="counter.tsx" steps={STEPS} defaultStep={small ? 1 : 0} /></Fit>
  },
  {
    slug: 'logo-relay', category: 'components', name: 'Logo Relay',
    about: 'A customer wall for more logos than you have room for. One place changes at a time, so every logo holds still long enough to read.',
    tip: 'Watch for a moment. It waits while your pointer is on it.',
    draws: 'HTML and CSS', idle: 'Sleeps off screen', reduced: 'Shows the first logos and stays still',
    props: [
      plain('logos', '{ name, logo, href? }[]', 'required', 'Every logo you have. logo can be an image or an SVG.'),
      plain('label', 'string', "'Customers'", 'Name for screen readers.'),
      number('places', 'Logos on screen at once.', 6, 2, 9, 1),
      number('every', 'Seconds between two changes.', 1.6, 0.5, 5, 0.1),
      number('width', 'Narrowest a place gets before the row wraps, in pixels.', 170, 90, 260, 5), box
    ],
    usage: a => `import LogoRelay from '@/components/juice/logo-relay';\n\n<LogoRelay${a}\n  logos={[{ name: 'Halden', logo: <img src="/halden.svg" alt="" height={24} /> }]}\n/>`,
    Demo: ({ settings, small }) => <Fit small={small}><div style={{ width: 620, maxWidth: '100%' }}><LogoRelay {...settings} logos={LOGOS} /></div></Fit>
  }
];
