import type { ReactNode } from 'react';
import { Link } from 'react-router';
import ElasticType from '@/components/juice/elastic-type';
import GlassFocus from '@/components/juice/glass-focus';
import NeonRelay from '@/components/juice/neon-relay';
import PressProof from '@/components/juice/press-proof';
import PrismSplit from '@/components/juice/prism-split';
import RibbonType from '@/components/juice/ribbon-type';
import SatinStitch from '@/components/juice/satin-stitch';
import Sundial from '@/components/juice/sundial';
import TideLine from '@/components/juice/tide-line';
import TypeBuoy from '@/components/juice/type-buoy';

const LINES: [slug: string, name: string, word: ReactNode][][] = [
  [['satin-stitch', 'Satin Stitch', <SatinStitch color="#ff5a3d" thread={2.4}>Handmade</SatinStitch>], ['prism-split', 'Prism Split', <PrismSplit>Stereo</PrismSplit>]],
  [['ribbon-type', 'Ribbon Type', <RibbonType>Unfold</RibbonType>], ['tide-line', 'Tide Line', <TideLine color="#2fb7ff">High tide</TideLine>]],
  [['sundial', 'Sundial', <Sundial color="#ffb648">Noon</Sundial>], ['neon-relay', 'Neon Relay', <NeonRelay>Signal</NeonRelay>], ['type-buoy', 'Type Buoy', <TypeBuoy>Adrift</TypeBuoy>]],
  [['glass-focus', 'Glass Focus', <GlassFocus>Clarity</GlassFocus>], ['press-proof', 'Press Proof', <PressProof>Fresh ink</PressProof>]],
  [['elastic-type', 'Elastic Type', <ElasticType>Bounce</ElasticType>]]
];

/** A poster set entirely in the library's own text effects. */
export default function Words() {
  return (
    <section className="words" aria-labelledby="words">
      <header>
        <h2 id="words">Every word is a component</h2>
        <p>Run your pointer over them. Click one to get it.</p>
      </header>
      <div className="words-poster">
        {LINES.map((line, i) => (
          <div key={i}>
            {line.map(([slug, name, word]) => <Link key={slug} to={`/text/${slug}`} aria-label={name}>{word}<small aria-hidden>{name}</small></Link>)}
            {i === LINES.length - 1 && <Link className="words-all" to="/components?category=text">All 27 text effects</Link>}
          </div>
        ))}
      </div>
    </section>
  );
}
