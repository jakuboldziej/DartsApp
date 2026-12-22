import { useEffect, useState } from 'react';
import { z } from 'zod';
import { fetchWithSession } from '@/lib/auth';

const SEARCH_DELAY_MS = 250;
const MIN_SEARCH_LENGTH = 2;

const searchReplySchema = z.object({ nicks: z.array(z.string()) });
const accountsReplySchema = z.object({ hasAccount: z.array(z.boolean()) });

const read = async <T>(schema: z.ZodType<T>, path: string, init?: RequestInit) => {
  try {
    const response = await fetchWithSession(`/api/players${path}`, init);
    return response.ok ? schema.parse(await response.json()) : null;
  } catch {
    return null;
  }
};

export const usePlayerSearch = (name: string, isEnabled: boolean) => {
  const [found, setFound] = useState({ name: '', nicks: [] as string[] });
  const canSearch = isEnabled && name.length >= MIN_SEARCH_LENGTH;

  useEffect(() => {
    if (!canSearch) return;
    let isCurrent = true;
    const timer = setTimeout(() => {
      void read(searchReplySchema, `?search=${encodeURIComponent(name)}`).then((reply) => {
        if (reply && isCurrent) setFound({ name, nicks: reply.nicks });
      });
    }, SEARCH_DELAY_MS);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [name, canSearch]);

  return canSearch && found.name === name ? found.nicks : null;
};

export const useAccounts = (names: string[], isEnabled: boolean) => {
  const [known, setKnown] = useState<ReadonlyMap<string, boolean>>(new Map());
  const body = JSON.stringify({ names });
  const canCheck = isEnabled && names.length > 0;

  useEffect(() => {
    if (!canCheck) return;
    let isCurrent = true;
    const checked = (JSON.parse(body) as { names: string[] }).names;
    void read(accountsReplySchema, '/accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    }).then((reply) => {
      if (!reply || !isCurrent) return;
      setKnown(new Map(checked.map((name, index) => [name, reply.hasAccount[index] ?? false])));
    });
    return () => {
      isCurrent = false;
    };
  }, [body, canCheck]);

  return isEnabled ? names.map((name) => known.get(name)) : undefined;
};
