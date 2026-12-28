import { Link } from 'react-router-dom';
import { art } from '../lib/assets';
import { cn } from '../lib/format';

export default function Logo({ to = '/', className, light = false, size = 'md' }) {
  const height = size === 'lg' ? 'h-10' : 'h-8';
  return (
    <Link to={to} className={cn('inline-flex items-center gap-2', className)}>
      <img src={art.logo} alt="" className={cn(height, 'w-auto')} />
      <span className={cn('text-xl font-extrabold tracking-tight', light ? 'text-white' : 'text-ink')}>
        book<span className={light ? 'text-brand-300' : 'text-brand-600'}>me</span>
      </span>
    </Link>
  );
}
