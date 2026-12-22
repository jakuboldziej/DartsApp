import type { ComponentProps } from 'react';
import { Link, type LinkProps } from 'react-router';

const variants = {
  primary: 'bg-accent font-bold text-ground hover:bg-accent-hover',
  secondary: 'border border-line bg-raised font-semibold text-ink hover:border-muted',
};

type Variant = { variant?: keyof typeof variants };

const classes = (variant: keyof typeof variants, className = '') =>
  `inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 disabled:opacity-50 ${variants[variant]} ${className}`;

export const Button = ({
  variant = 'primary',
  type = 'button',
  className,
  ...props
}: ComponentProps<'button'> & Variant) => (
  <button type={type} className={classes(variant, className)} {...props} />
);

export const ButtonLink = ({
  variant = 'primary',
  className,
  ...props
}: Omit<LinkProps, 'className'> & Variant & { className?: string }) => (
  <Link className={classes(variant, className)} {...props} />
);
