import PickMany from '@/components/juice/pick-many';
import { number, plain, type Entry } from './entry';
import { Fit } from './fit';

const SKILLS = ['Accessibility', 'Animation', 'Branding', 'Copywriting', 'Figma', 'Illustration', 'Prototyping', 'React', 'Research', 'TypeScript'].map(label => ({ value: label.toLowerCase(), label }));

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
  }
];
