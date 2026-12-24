import { Calendar, ChartNoAxesColumn, Scissors, Settings } from 'lucide-react';
import { NavLink } from 'react-router';

const TABS = [
  { to: '/app/hoy', label: 'Hoy', icon: Scissors },
  { to: '/app/calendario', label: 'Calendario', icon: Calendar },
  { to: '/app/ganancias', label: 'Ganancias', icon: ChartNoAxesColumn },
  { to: '/app/ajustes', label: 'Ajustes', icon: Settings },
];

export function TabBar() {
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-ink"
    >
      <ul className="mx-auto flex max-w-3xl">
        {TABS.map(({ to, label, icon: Icon }) => (
          <li key={to} className="flex-1">
            {/* NavLink marca la pantalla actual con aria-current="page". */}
            <NavLink
              to={to}
              className="flex min-h-18 flex-col items-center justify-center gap-1 text-xs text-muted -outline-offset-4 aria-[current=page]:font-semibold aria-[current=page]:text-gold"
            >
              <Icon aria-hidden="true" className="size-6" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
