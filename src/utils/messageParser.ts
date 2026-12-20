// Convert text emoticons to emoji
export const convertEmoticonsToEmoji = (text: string): string => {
  const emoticonMap: Record<string, string> = {
    ':)': '😊',
    ':-)': '😊',
    ':]': '😊',
    ':-]': '😊',
    ':D': '😃',
    ':-D': '😃',
    ':d': '😃',
    ':-d': '😃',
    ':(': '☹️',
    ':-(': '☹️',
    ':[': '☹️',
    ':-[': '☹️',
    ':o': '😮',
    ':-o': '😮',
    ':O': '😮',
    ':-O': '😮',
    ';)': '😉',
    ';-)': '😉',
    ':p': '😛',
    ':-p': '😛',
    ':P': '😛',
    ':-P': '😛',
    ':*': '😘',
    ':-*': '😘',
    '<3': '❤️',
    '</3': '💔',
    ":'(": '😢',
    T_T: '😭',
    'T.T': '😭',
    '^_^': '😊',
    '^.^': '😊',
    '^^': '😊',
    '>:(': '😠',
    '>:-(': '😠',
    ':/)': '😕',
    ':-/': '😕',
    ':\\': '😕',
    ':-\\': '😕',
    ':|': '😐',
    ':-|': '😐',
    o_o: '😳',
    O_O: '😳',
    'o.o': '😳',
    'O.O': '😳',
    '-_-': '😑',
    '>_<': '😣',
    XD: '😆',
    xD: '😆',
    xd: '😆',
    ':3': '😺',
    '8)': '😎',
    '8-)': '😎',
    'B)': '😎',
    'B-)': '😎',
  };

  let result = text;

  // Sort emoticons by length (longest first) to avoid partial matches
  const emoticons = Object.keys(emoticonMap).sort((a, b) => b.length - a.length);

  emoticons.forEach((emoticon) => {
    // Escape special regex characters
    const escaped = emoticon.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Match emoticon only when surrounded by word boundaries or spaces
    const regex = new RegExp(`(?<=^|\\s)${escaped}(?=\\s|$)`, 'g');
    result = result.replace(regex, emoticonMap[emoticon]);
  });

  return result;
};

// Extract phone numbers from text
const extractPhoneNumbers = (text: string): Array<{ phone: string; start: number; end: number }> => {
  // Match various phone number formats:
  // +1 234 567 8900, (123) 456-7890, 123-456-7890, 123.456.7890, +32 2 123 45 67, etc.
  const phoneRegex = /(\+?\d{1,4}[\s.-]?)?(\(?\d{1,4}\)?[\s.-]?)?\d{1,4}[\s.-]?\d{1,4}[\s.-]?\d{1,4}/g;
  const matches: Array<{ phone: string; start: number; end: number }> = [];
  let match;

  while ((match = phoneRegex.exec(text)) !== null) {
    const phone = match[0];
    // Only consider it a phone if it has at least 7 digits
    const digitsOnly = phone.replace(/\D/g, '');
    if (digitsOnly.length >= 7) {
      matches.push({
        phone: phone,
        start: match.index,
        end: match.index + phone.length,
      });
    }
  }

  return matches;
};

// Extract URLs from text
const extractURLsForLinkify = (text: string): Array<{ url: string; start: number; end: number }> => {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const matches: Array<{ url: string; start: number; end: number }> = [];
  let match;

  while ((match = urlRegex.exec(text)) !== null) {
    matches.push({
      url: match[0],
      start: match.index,
      end: match.index + match[0].length,
    });
  }

  return matches;
};

// Parse URLs and phone numbers, wrap them in anchor tags
export const linkifyText = (text: string): string => {
  const urls = extractURLsForLinkify(text).map((item) => ({ type: 'url' as const, value: item.url, ...item }));
  const phones = extractPhoneNumbers(text).map((item) => ({ type: 'phone' as const, value: item.phone, ...item }));

  // Combine and sort by start position
  const all = [...urls, ...phones].sort((a, b) => a.start - b.start);

  // Remove overlaps (URLs take precedence over phone numbers)
  const filtered: Array<{ type: 'url' | 'phone'; value: string; start: number; end: number }> = [];
  let lastEnd = 0;

  for (const item of all) {
    if (item.start >= lastEnd) {
      filtered.push(item);
      lastEnd = item.end;
    }
  }

  if (filtered.length === 0) return text;

  let result = '';
  let currentIndex = 0;

  filtered.forEach((item) => {
    // Add text before link/phone
    result += text.substring(currentIndex, item.start);

    if (item.type === 'url') {
      result += `<a href="${item.value}" target="_blank" rel="noopener noreferrer" style="color: #1890ff; text-decoration: underline;">${item.value}</a>`;
    } else if (item.type === 'phone') {
      const digitsOnly = item.value.replace(/\D/g, '');
      result += `<a href="tel:${digitsOnly}" style="color: #1890ff; text-decoration: underline;">${item.value}</a>`;
    }

    currentIndex = item.end;
  });

  // Add remaining text
  result += text.substring(currentIndex);

  return result;
};
