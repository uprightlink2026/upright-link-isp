import { useEffect, useMemo, useState } from "react";

const NAV_EVENT = "ul:navigate";

export function navigate(href: string) {
  if (typeof window === "undefined") return;
  if (window.location.pathname + window.location.search === href) {
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  window.history.pushState({}, "", href);
  window.dispatchEvent(new Event(NAV_EVENT));
  window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
}

function useLocationSnapshot() {
  const [loc, setLoc] = useState(() => ({
    pathname: typeof window !== "undefined" ? window.location.pathname : "/",
    search: typeof window !== "undefined" ? window.location.search : "",
  }));

  useEffect(() => {
    const sync = () => {
      setLoc({
        pathname: window.location.pathname,
        search: window.location.search,
      });
    };
    window.addEventListener("popstate", sync);
    window.addEventListener(NAV_EVENT, sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener(NAV_EVENT, sync);
    };
  }, []);

  return loc;
}

export function usePathname(): string {
  return useLocationSnapshot().pathname;
}

export function useSearchParams(): URLSearchParams {
  const { search } = useLocationSnapshot();
  return useMemo(() => new URLSearchParams(search), [search]);
}

export function useRouter() {
  return useMemo(
    () => ({
      push: (href: string) => navigate(href),
      replace: (href: string) => {
        window.history.replaceState({}, "", href);
        window.dispatchEvent(new Event(NAV_EVENT));
      },
      back: () => window.history.back(),
    }),
    []
  );
}
