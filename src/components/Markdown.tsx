import ReactMarkdown, { defaultUrlTransform, type UrlTransform } from "react-markdown";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import { rewriteReadmeUrl, type ReadmeContext } from "@/lib/readme-urls";

/**
 * Rendu du README côté serveur. Le HTML brut est autorisé (rehype-raw) mais
 * systématiquement assaini (rehype-sanitize, schéma GitHub par défaut).
 */
export function Markdown({ source, context }: { source: string; context: ReadmeContext }) {
  const urlTransform: UrlTransform = (url, key, node) => {
    const safe = defaultUrlTransform(url); // neutralise javascript:, data:, etc.
    if (!safe) return safe;
    const kind = node.tagName === "img" || key === "src" ? "image" : "link";
    return rewriteReadmeUrl(safe, kind, context);
  };

  return (
    <div className="markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, rehypeSanitize]}
        urlTransform={urlTransform}
        components={{
          a: ({ node: _node, href, children, ...rest }) => {
            const external = typeof href === "string" && /^https?:/i.test(href);
            return (
              <a href={href} {...rest} {...(external ? { target: "_blank", rel: "noreferrer noopener" } : {})}>
                {children}
              </a>
            );
          },
          img: ({ node: _node, src, alt, ...rest }) => (
            // eslint-disable-next-line @next/next/no-img-element -- images distantes arbitraires du README
            <img src={typeof src === "string" ? src : undefined} alt={alt ?? ""} loading="lazy" {...rest} />
          ),
        }}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
