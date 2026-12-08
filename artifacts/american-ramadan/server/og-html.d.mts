export function renderRequestHtml(options: {
  html: string;
  pathname: string;
  headers: Record<string, string | string[] | undefined>;
  apiOrigin?: string;
}): Promise<string>;
