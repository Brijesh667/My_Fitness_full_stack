import { CompassIcon, HomeIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle
} from './not-found-page-empty';

export function NotFoundPage() {
  return (
    <div className="relative flex min-h-[70dvh] w-full items-center justify-center overflow-hidden">
      <Empty>
        <EmptyHeader>
          <EmptyTitle className="font-display text-8xl font-extrabold text-[#f7f2e8] sm:text-9xl">
            404
          </EmptyTitle>
          <EmptyDescription className="text-white/55">
            The page you&apos;re looking for might have been moved or doesn&apos;t exist.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <div className="flex gap-2">
            <Link to="/dashboard" className={cn(buttonVariants(), 'rounded-full')}>
              <HomeIcon data-icon="inline-start" />
              Go Home
            </Link>
            <Link
              to="/journey"
              className={cn(buttonVariants({ variant: 'outline' }), 'rounded-full')}
            >
              <CompassIcon data-icon="inline-start" /> Explore
            </Link>
          </div>
        </EmptyContent>
      </Empty>
    </div>
  );
}
