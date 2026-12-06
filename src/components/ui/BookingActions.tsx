import { Mail, Phone } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { site } from '@/content/site';
import { booking } from '@/content/ui';

export function BookingActions({ className = '' }: { className?: string }) {
  return (
    <div className={`flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4 ${className}`}>
      <Button href={`tel:${site.phoneHref}`} icon={<Phone strokeWidth={1.8} />} className="w-full sm:w-auto">
        {booking.callLabel}
      </Button>
      <Button
        href={`mailto:${site.email}`}
        variant="outline"
        icon={<Mail strokeWidth={1.8} />}
        className="w-full sm:w-auto"
      >
        {booking.emailLabel}
      </Button>
    </div>
  );
}
