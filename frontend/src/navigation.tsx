import NextLink from "next/link";
import { useRouter } from "next/router";
import { useEffect, type ComponentProps } from "react";

type State = { next?: string; placed?: string };
type Destination = { to: string; state?: State; replace?: boolean };

function href(to: string, state?: State) {
  if (!state) return to;
  const url = new URL(to, "https://store.invalid");
  if (state.next) url.searchParams.set("next", state.next);
  if (state.placed) url.searchParams.set("placed", state.placed);
  return url.pathname + url.search + url.hash;
}

export function Link({ to, state, ...props }: Destination & Omit<ComponentProps<typeof NextLink>, "href">) {
  return <NextLink {...props} href={href(to, state)} />;
}

export function useNavigate() {
  const router = useRouter();
  return (to: string, options: Omit<Destination, "to"> = {}) =>
    router[options.replace ? "replace" : "push"](href(to, options.state));
}

export function Navigate({ to, state, replace }: Destination) {
  const router = useRouter();
  const url = href(to, state);
  useEffect(() => { void router[replace ? "replace" : "push"](url); }, [router, replace, url]);
  return null;
}

export function useLocation() {
  const { asPath } = useRouter();
  const { pathname, search, hash, searchParams } = new URL(asPath, "https://store.invalid");
  const next = searchParams.get("next") || "";
  const placed = searchParams.get("placed") || "";
  return { pathname, search, hash, key: asPath, state: {
    next: /^\/(admin|checkout|account|products\/[a-f0-9]{24}(#reviews)?)$/i.test(next) ? next : undefined,
    placed: /^[a-f0-9]{24}$/i.test(placed) ? placed : undefined,
  }};
}

export function useParams() { return useRouter().query; }

export function useSearchParams() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  return [new URLSearchParams(search), (values: Record<string,string>, options?: { replace?: boolean }) => {
    const query = new URLSearchParams(values).toString();
    return navigate(pathname + (query ? "?" + query : ""), options);
  }] as const;
}
