import { NavLink } from 'react-router';

type TabLinksProps = {
  label: string;
  tabs: { to: string; label: string }[];
  state?: unknown;
};

export const TabLinks = ({ label, tabs, state }: TabLinksProps) => (
  <nav aria-label={label} className='flex rounded-xl border border-border bg-card p-1'>
    {tabs.map((tab) => (
      <NavLink
        key={tab.to}
        to={tab.to}
        end
        replace
        state={state}
        className='flex min-h-11 flex-1 items-center justify-center rounded-lg text-sm font-semibold text-muted-foreground aria-[current=page]:bg-secondary aria-[current=page]:text-foreground'
      >
        {tab.label}
      </NavLink>
    ))}
  </nav>
);
