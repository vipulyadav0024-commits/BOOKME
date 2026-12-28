import { Link } from 'react-router-dom';
import { Button } from '../components/ui';
import Logo from '../components/Logo';
import { art } from '../lib/assets';

export default function NotFoundPage() {
  return (
    <div className="grid min-h-screen place-items-center bg-canvas px-6 text-center">
      <div>
        <Logo className="mb-10" />
        <img src={art.P2} alt="" className="mx-auto h-48 w-48 object-contain" />
        <p className="mt-4 text-sm font-bold uppercase tracking-widest text-brand-600">Error 404</p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight">This page took a day off</h1>
        <p className="mx-auto mt-3 max-w-md text-slate-500">The link may be broken or the page may have moved. Let&apos;s get you back on schedule.</p>
        <Link to="/" className="mt-7 inline-block"><Button size="lg">Back to home</Button></Link>
      </div>
    </div>
  );
}
