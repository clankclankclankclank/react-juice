import { Link } from 'react-router';

const PRO = 'https://pro.reactjuice.dev';
export const TEMPLATES = [
  { slug: 'smallhours', name: 'Smallhours', kind: 'AI product', price: 'Pro', about: 'An agent that works the night shift. Scroll from sunset to sunrise.' },
  { slug: 'weir', name: 'Weir', kind: 'Finance', price: 'Pro', about: 'A business account drawn as a river of payments you can steer.' },
  { slug: 'playhead', name: 'Playhead', kind: 'Portfolio', price: 'Free', about: 'Your work on an editing timeline. Press play or scrub.' }
];

export function TemplateRows() {
  return (
    <div className="template-rows">
      {TEMPLATES.map(({ slug, name, kind, price, about }) => {
        const body = (
          <>
            <span className="template-shot">
              {[1, 2, 3, 4].map(n => <img key={n} src={`/templates/${slug}-${n}.webp`} alt="" loading="lazy" width="1440" height="900" />)}
            </span>
            <strong>{name}</strong>
            <span className="template-price" data-free={price === 'Free'}>{price}</span>
            <span className="template-about">{kind}. {about}</span>
          </>
        );
        return price === 'Free' ? (
          <Link key={slug} to={`/templates/${slug}`}>{body}</Link>
        ) : (
          <a key={slug} href={`${PRO}/templates/${slug}`}>{body}</a>
        );
      })}
    </div>
  );
}
