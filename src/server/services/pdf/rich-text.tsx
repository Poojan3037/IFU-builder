import "server-only";

import { StyleSheet, Text, View } from "@react-pdf/renderer";
import type { ReactNode } from "react";

/**
 * Renders the allow-listed rich-text HTML (p, br, strong, em, u, ul, ol, li — see `sanitiseRichText`) as
 * react-pdf elements. Content is sanitised before storage, so this is a tiny tokenizer, not a general parser:
 * anything outside the allow-list is ignored and only its text is kept.
 */

type HtmlNode = { kind: "text"; text: string } | { kind: "element"; tag: string; children: HtmlNode[] };

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " " };
const decode = (text: string) => text.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, name: string) => ENTITIES[name]);

const TOKEN = /<(\/?)([a-z0-9]+)(?:\s[^>]*)?(\/?)>|([^<]+)/gi;
const VOID_TAGS = new Set(["br"]);

const parse = (html: string): HtmlNode[] => {
  const root: HtmlNode = { kind: "element", tag: "root", children: [] };
  const stack: Extract<HtmlNode, { kind: "element" }>[] = [root];
  for (const match of html.matchAll(TOKEN)) {
    const [, closing, rawTag, selfClosing, text] = match;
    const parent = stack[stack.length - 1];
    if (text !== undefined) {
      parent.children.push({ kind: "text", text: decode(text) });
      continue;
    }
    const tag = rawTag.toLowerCase();
    if (closing) {
      const index = stack.map((node) => node.tag).lastIndexOf(tag);
      if (index > 0) stack.length = index;
      continue;
    }
    const element: HtmlNode = { kind: "element", tag, children: [] };
    parent.children.push(element);
    if (!selfClosing && !VOID_TAGS.has(tag)) stack.push(element);
  }
  return root.children;
};

const styles = StyleSheet.create({
  paragraph: { marginBottom: 4 },
  list: { marginBottom: 4 },
  listItem: { flexDirection: "row", marginBottom: 2 },
  marker: { width: 14 },
  listBody: { flex: 1 },
  bold: { fontWeight: "bold" },
  italic: { fontStyle: "italic" },
  underline: { textDecoration: "underline" },
});

const INLINE_STYLES = { strong: styles.bold, b: styles.bold, em: styles.italic, i: styles.italic, u: styles.underline } as const;

const renderInline = (nodes: HtmlNode[], keyPrefix: string): ReactNode[] =>
  nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`;
    if (node.kind === "text") return node.text;
    if (node.tag === "br") return "\n";
    const style = INLINE_STYLES[node.tag as keyof typeof INLINE_STYLES];
    return (
      <Text key={key} style={style}>
        {renderInline(node.children, key)}
      </Text>
    );
  });

const isBlock = (node: HtmlNode) => node.kind === "element" && ["p", "ul", "ol"].includes(node.tag);

const renderList = (node: Extract<HtmlNode, { kind: "element" }>, key: string) => {
  const items = node.children.filter((child) => child.kind === "element" && child.tag === "li");
  return (
    <View key={key} style={styles.list}>
      {items.map((item, index) => (
        <View key={`${key}-${index}`} style={styles.listItem}>
          <Text style={styles.marker}>{node.tag === "ol" ? `${index + 1}.` : "•"}</Text>
          <View style={styles.listBody}>{item.kind === "element" ? renderBlocks(item.children, `${key}-${index}`) : null}</View>
        </View>
      ))}
    </View>
  );
};

/** Groups loose inline nodes into paragraphs and renders block elements in order. */
const renderBlocks = (nodes: HtmlNode[], keyPrefix: string): ReactNode[] => {
  const output: ReactNode[] = [];
  let inline: HtmlNode[] = [];
  const flush = () => {
    const hasText = inline.some((node) => node.kind === "element" || node.text.trim() !== "");
    if (hasText) output.push(<Text key={`${keyPrefix}-t${output.length}`}>{renderInline(inline, `${keyPrefix}-i${output.length}`)}</Text>);
    inline = [];
  };

  nodes.forEach((node, index) => {
    if (!isBlock(node) || node.kind !== "element") {
      inline.push(node);
      return;
    }
    flush();
    const key = `${keyPrefix}-${index}`;
    if (node.tag === "p") {
      output.push(
        <Text key={key} style={styles.paragraph}>
          {renderInline(node.children, key)}
        </Text>,
      );
    } else {
      output.push(renderList(node, key));
    }
  });
  flush();
  return output;
};

export const RichText = ({ html }: { html: string }) => <View>{renderBlocks(parse(html), "rt")}</View>;
