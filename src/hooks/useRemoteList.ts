"use client";

import { useEffect, useRef, useState } from "react";

interface RemoteList<R> {
  data: R | null;
  /** A read is on its way; the rows on screen are of the question before it. */
  loading: boolean;
}

/**
 * A staff list read through a server action: reads again whenever the query
 * changes, keeps the rows on screen meanwhile, and only the newest answer
 * counts. `initial` is the server's answer to the query the page opened with.
 */
export function useRemoteList<Q, R>(
  query: Q,
  load: (query: Q) => Promise<R>,
  initial: R | null,
  onError: () => void,
): RemoteList<R> {
  const key = JSON.stringify(query);
  const [answer, setAnswer] = useState<{ key: string; data: R | null }>({ key: initial ? key : "", data: initial });
  // The query on screen; a failed one is not kept, so going back to it asks again.
  const settled = useRef(answer.key);
  const latest = useRef({ query, load, onError });
  useEffect(() => {
    latest.current = { query, load, onError };
  });

  useEffect(() => {
    if (settled.current === key) return;
    let stale = false;
    const { query: asked, load: read, onError: failed } = latest.current;
    read(asked)
      .then((data) => {
        if (stale) return;
        settled.current = key;
        setAnswer({ key, data });
      })
      .catch(() => {
        if (stale) return;
        settled.current = "";
        setAnswer((now) => ({ ...now, key }));
        failed();
      });
    return () => {
      stale = true;
    };
  }, [key]);

  return { data: answer.data, loading: answer.key !== key };
}
