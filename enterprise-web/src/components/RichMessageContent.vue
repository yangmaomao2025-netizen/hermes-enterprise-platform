<template>
  <div class="rich-message-content" v-html="renderedHtml" />
</template>

<script setup lang="ts">
import { computed } from 'vue';
import DOMPurify from 'dompurify';

const props = defineProps<{
  content: string;
}>();

const SANITIZE_OPTIONS = {
  ALLOWED_TAGS: ['a', 'blockquote', 'br', 'code', 'em', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'ol', 'p', 'pre', 'strong', 'ul'],
  ALLOWED_ATTR: ['class', 'href', 'rel', 'target'],
  ALLOWED_URI_REGEXP: /^https?:\/\//i
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttribute(value: string) {
  return escapeHtml(value).replace(/`/g, '&#96;');
}

function renderTextWithMarks(segment: string) {
  let escaped = escapeHtml(segment);
  escaped = escaped.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  escaped = escaped.replace(/__(.+?)__/g, '<strong>$1</strong>');
  escaped = escaped.replace(/\*(.+?)\*/g, '<em>$1</em>');
  escaped = escaped.replace(/_(.+?)_/g, '<em>$1</em>');
  return escaped;
}

function renderInline(text: string) {
  const tokens = text.split(/(`[^`]+`)/g);
  return tokens
    .map((token) => {
      if (!token) {
        return '';
      }
      if (token.startsWith('`') && token.endsWith('`') && token.length >= 2) {
        return `<code>${escapeHtml(token.slice(1, -1))}</code>`;
      }

      const chunks = token.split(/(\[[^\]]+\]\((https?:\/\/[^\s)]+)\)|https?:\/\/[^\s<]+)/g);
      const rendered = [];
      for (let index = 0; index < chunks.length; index += 1) {
        const chunk = chunks[index];
        if (!chunk) {
          continue;
        }

        const markdownLink = chunk.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
        if (markdownLink) {
          rendered.push(
            `<a href="${escapeAttribute(markdownLink[2])}" target="_blank" rel="noreferrer noopener">${escapeHtml(markdownLink[1])}</a>`
          );
          continue;
        }

        if (/^https?:\/\/[^\s<]+$/.test(chunk)) {
          rendered.push(
            `<a href="${escapeAttribute(chunk)}" target="_blank" rel="noreferrer noopener">${escapeHtml(chunk)}</a>`
          );
          continue;
        }

        rendered.push(renderTextWithMarks(chunk));
      }
      return rendered.join('');
    })
    .join('');
}

function renderParagraph(lines: string[]) {
  return `<p>${lines.map((line) => renderInline(line)).join('<br />')}</p>`;
}

function renderList(items: string[], ordered: boolean) {
  const tag = ordered ? 'ol' : 'ul';
  return `<${tag}>${items.map((item) => `<li>${renderInline(item)}</li>`).join('')}</${tag}>`;
}

function renderBlockquote(lines: string[]) {
  return `<blockquote>${lines.map((line) => `<p>${renderInline(line)}</p>`).join('')}</blockquote>`;
}

function renderCodeBlock(lines: string[], language = '') {
  const languageClass = language ? ` class="language-${escapeAttribute(language)}"` : '';
  return `<pre><code${languageClass}>${escapeHtml(lines.join('\n'))}</code></pre>`;
}

const INTERNAL_TOOL_PATTERN = /<\|?tool[_a-z0-9|]*|tool[_a-z0-9]*begin|tool[_a-z0-9]*end|toolcallargumentbegin|toolcallssectionbegin/i;
const INTERNAL_FAILURE_PATTERN =
  /continue where you left off|previous model attempt failed|i don't see any previous context|no response from hermes/i;

function normalizeUserFacingContent(content: string) {
  let cleaned = content.replace(/\r\n/g, '\n');
  const hasInternalTools = INTERNAL_TOOL_PATTERN.test(cleaned);
  const hasInternalFailure = INTERNAL_FAILURE_PATTERN.test(cleaned);

  if (hasInternalTools) {
    const markerIndex = cleaned.search(INTERNAL_TOOL_PATTERN);
    cleaned = markerIndex >= 0 ? cleaned.slice(0, markerIndex) : cleaned;
  }

  cleaned = cleaned.replace(/continue where you left off\.[\s\S]*$/i, '').trim();

  if (!cleaned && (hasInternalTools || hasInternalFailure)) {
    return '本轮模型执行异常，未能正确延续当前会话上下文，请重试或重新同步。';
  }

  if (hasInternalFailure) {
    return '本轮模型执行异常，未能正确延续当前会话上下文，请重试或重新同步。';
  }

  return cleaned;
}

function stripInternalToolArtifacts(content: string) {
  let cleaned = normalizeUserFacingContent(content);

  cleaned = cleaned.replace(
    /<\|?tool[_a-z0-9|]*section[_a-z0-9|]*begin\|?>[\s\S]*?(?:<\|?tool[_a-z0-9|]*section[_a-z0-9|]*end\|?>|$)/gi,
    ''
  );
  cleaned = cleaned.replace(/<\|?tool[_a-z0-9|]*call[_a-z0-9|]*begin\|?>[\s\S]*?(?:<\|?tool[_a-z0-9|]*call[_a-z0-9|]*end\|?>|$)/gi, '');
  cleaned = cleaned.replace(/<\|?tool[_a-z0-9|]+?\|?>/gi, '');
  cleaned = cleaned.replace(/\n{3,}/g, '\n\n');

  return cleaned.trim();
}

function parseMarkdownLike(content: string) {
  const source = stripInternalToolArtifacts(content).replace(/\r\n/g, '\n').trim();
  if (!source) {
    return '';
  }

  const lines = source.split('\n');
  const blocks: string[] = [];
  let paragraphLines: string[] = [];
  let listItems: string[] = [];
  let listOrdered = false;
  let quoteLines: string[] = [];
  let codeLines: string[] = [];
  let codeLanguage = '';
  let inCodeBlock = false;

  const flushParagraph = () => {
    if (paragraphLines.length) {
      blocks.push(renderParagraph(paragraphLines));
      paragraphLines = [];
    }
  };

  const flushList = () => {
    if (listItems.length) {
      blocks.push(renderList(listItems, listOrdered));
      listItems = [];
    }
  };

  const flushQuote = () => {
    if (quoteLines.length) {
      blocks.push(renderBlockquote(quoteLines));
      quoteLines = [];
    }
  };

  const flushCode = () => {
    if (codeLines.length || inCodeBlock) {
      blocks.push(renderCodeBlock(codeLines, codeLanguage));
      codeLines = [];
      codeLanguage = '';
      inCodeBlock = false;
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();

    if (trimmed.startsWith('```')) {
      flushParagraph();
      flushList();
      flushQuote();
      if (inCodeBlock) {
        flushCode();
      } else {
        inCodeBlock = true;
        codeLanguage = trimmed.slice(3).trim();
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      continue;
    }

    if (!trimmed) {
      flushParagraph();
      flushList();
      flushQuote();
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      flushParagraph();
      flushList();
      flushQuote();
      const level = Math.min(headingMatch[1].length + 1, 6);
      blocks.push(`<h${level}>${renderInline(headingMatch[2])}</h${level}>`);
      continue;
    }

    const orderedMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (orderedMatch) {
      flushParagraph();
      flushQuote();
      if (listItems.length && !listOrdered) {
        flushList();
      }
      listOrdered = true;
      listItems.push(orderedMatch[1]);
      continue;
    }

    const unorderedMatch = trimmed.match(/^[-*]\s+(.+)$/);
    if (unorderedMatch) {
      flushParagraph();
      flushQuote();
      if (listItems.length && listOrdered) {
        flushList();
      }
      listOrdered = false;
      listItems.push(unorderedMatch[1]);
      continue;
    }

    const quoteMatch = trimmed.match(/^>\s?(.*)$/);
    if (quoteMatch) {
      flushParagraph();
      flushList();
      quoteLines.push(quoteMatch[1]);
      continue;
    }

    flushList();
    flushQuote();
    paragraphLines.push(trimmed);
  }

  flushParagraph();
  flushList();
  flushQuote();
  flushCode();

  return blocks.join('');
}

const renderedHtml = computed(() => DOMPurify.sanitize(parseMarkdownLike(props.content), SANITIZE_OPTIONS));
</script>

<style scoped>
.rich-message-content {
  color: inherit;
  font: inherit;
}

.rich-message-content :deep(h2),
.rich-message-content :deep(h3),
.rich-message-content :deep(h4),
.rich-message-content :deep(h5),
.rich-message-content :deep(h6) {
  margin: 0 0 8px;
  color: inherit;
  font-size: 1em;
  line-height: 1.55;
  font-weight: 700;
}

.rich-message-content :deep(p) {
  margin: 0;
}

.rich-message-content :deep(p + p),
.rich-message-content :deep(p + ul),
.rich-message-content :deep(p + ol),
.rich-message-content :deep(p + pre),
.rich-message-content :deep(p + blockquote),
.rich-message-content :deep(ul + p),
.rich-message-content :deep(ol + p),
.rich-message-content :deep(pre + p),
.rich-message-content :deep(blockquote + p),
.rich-message-content :deep(ul + ul),
.rich-message-content :deep(ol + ol),
.rich-message-content :deep(ul + ol),
.rich-message-content :deep(ol + ul),
.rich-message-content :deep(blockquote + ul),
.rich-message-content :deep(blockquote + ol) {
  margin-top: 10px;
}

.rich-message-content :deep(ul),
.rich-message-content :deep(ol) {
  margin: 0;
  padding-left: 18px;
}

.rich-message-content :deep(li + li) {
  margin-top: 4px;
}

.rich-message-content :deep(blockquote) {
  margin: 0;
  padding: 8px 12px;
  border-left: 3px solid color-mix(in srgb, var(--accent) 42%, transparent);
  background: color-mix(in srgb, var(--panel-bg) 78%, transparent);
  border-radius: 0 8px 8px 0;
}

.rich-message-content :deep(code) {
  padding: 1px 5px;
  border-radius: 5px;
  background: color-mix(in srgb, var(--panel-bg) 76%, transparent);
  font-size: 0.92em;
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
}

.rich-message-content :deep(pre) {
  margin: 0;
  padding: 10px 12px;
  overflow: auto;
  border-radius: 8px;
  background: color-mix(in srgb, var(--panel-bg) 72%, transparent);
  border: 1px solid color-mix(in srgb, var(--line) 86%, transparent);
}

.rich-message-content :deep(pre code) {
  padding: 0;
  background: transparent;
  border-radius: 0;
}

.rich-message-content :deep(a) {
  color: color-mix(in srgb, var(--accent) 78%, white 22%);
  text-decoration: none;
  border-bottom: 1px solid color-mix(in srgb, var(--accent) 28%, transparent);
}

.rich-message-content :deep(strong) {
  font-weight: 700;
}

.rich-message-content :deep(em) {
  font-style: italic;
}
</style>
