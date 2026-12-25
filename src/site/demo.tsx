import { Suspense, use } from 'react';
import { entryOf, type Listed } from './catalog';
import { startSettings, type Settings } from './entry';

function Loaded({ entry, settings, small }: { entry: Listed; settings?: Settings; small?: boolean }) {
  const full = use(entryOf(entry));
  return <full.Demo small={small} settings={settings ?? startSettings(full)} />;
}

/** A live component. Its code loads the first time one from the same file is shown. */
export const Demo = (props: { entry: Listed; settings?: Settings; small?: boolean }) => <Suspense><Loaded {...props} /></Suspense>;
