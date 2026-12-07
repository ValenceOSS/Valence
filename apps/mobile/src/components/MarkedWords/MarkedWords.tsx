import { useState } from 'react';
import { Linking, Platform, StyleSheet, Text } from 'react-native';
import { FONTS } from '@ValenceNative/theme/FONTS';
import { readMessageLines } from '@ValenceCore/functions/readMessageLines';
import type { ReactNode } from 'react';
import type { Mark } from '@ValenceCore/functions/readMarks.types';
import type { MarkedWordsProps } from './MarkedWords.types';

const styles = StyleSheet.create({
  bold: { fontFamily: FONTS.sans.bold },
  italic: { fontStyle: 'italic' },
  underline: { textDecorationLine: 'underline' },
  strike: { textDecorationLine: 'line-through' },
  code: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    // oxlint-disable-next-line valence/no-hard-coded-strings -- the names of fonts, not words
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
  },
  hidden: { backgroundColor: 'rgba(255, 255, 255, 0.85)', color: 'transparent' },
  link: { textDecorationLine: 'underline' },
});

/**
 * Opens a web address the formatting made a link of, checking again that it is one, so nothing but
 * a page ever opens from words somebody typed.
 *
 * @param href - Where the link goes.
 */
const openLink = (href: string) => {
  if (/^https?:\/\//iu.test(href)) {
    void Linking.openURL(href);
  }
};

/**
 * A short message drawn with the light formatting a chat app such as Discord allows — bold,
 * italic, underlined, struck through, hidden until tapped, code, links, quoted lines and lists —
 * read from what was typed, so nothing typed can become anything but words and web links.
 *
 * @param text - What was written.
 * @param style - How the words are drawn before any formatting.
 */
const MarkedWords = ({ text, style }: MarkedWordsProps) => {
  const [shown, setShown] = useState<ReadonlySet<string>>(new Set());

  const draw = (marks: readonly Mark[], at: string): ReactNode[] =>
    marks.map((mark, index) => {
      const key = `${at}.${index.toString()}`;

      switch (mark.kind) {
        case 'text':
          return mark.text;
        case 'code':
          return (
            <Text key={key} style={styles.code}>
              {mark.text}
            </Text>
          );
        case 'bold':
        case 'italic':
        case 'underline':
        case 'strike':
          return (
            <Text key={key} style={styles[mark.kind]}>
              {draw(mark.marks, key)}
            </Text>
          );
        case 'spoiler':
          return (
            <Text
              key={key}
              style={shown.has(key) ? undefined : styles.hidden}
              onPress={() => {
                setShown((current) => new Set(current).add(key));
              }}
            >
              {draw(mark.marks, key)}
            </Text>
          );
        case 'link':
          return (
            <Text
              key={key}
              accessibilityRole="link"
              style={styles.link}
              onPress={() => {
                openLink(mark.href);
              }}
            >
              {draw(mark.marks, key)}
            </Text>
          );
      }
    });

  return (
    <Text style={style}>
      {readMessageLines(text).map((line, index) => {
        const key = index.toString();
        // oxlint-disable-next-line valence/no-hard-coded-strings -- the marks a quoted line and a list item are drawn with, not words
        const lead = line.kind === 'quote' ? '▎ ' : line.kind === 'item' ? '• ' : '';

        return (
          <Text key={key}>
            {index === 0 ? '' : '\n'}
            {lead}
            {draw(line.marks, key)}
          </Text>
        );
      })}
    </Text>
  );
};

MarkedWords.displayName = 'MarkedWords';

export { MarkedWords };
