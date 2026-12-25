import { Link } from '../../router/Router';
import { useSiteCopy } from '../content/useSiteCopy';
import { Opening } from '../drawings/Opening';
import { usePageTitle } from '../usePageTitle';

export function MissingPage() {
  const t = useSiteCopy().missing;
  usePageTitle(`${t.title} · RoofRay`, t.text);
  return (
    <div className="missing">
      <div>
        <h1 tabIndex={-1}>{t.title}</h1>
        <p>{t.text}</p>
        <p className="actions"><Link className="button" to="/">{t.home}</Link><Link className="textlink" to="/docs">{t.docs}</Link></p>
      </div>
      <Opening shape="circle" still="street" />
    </div>
  );
}
