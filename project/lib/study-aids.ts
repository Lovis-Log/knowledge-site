// Some older OJ chapters use a reading instruction instead of a caption label.
export function isDiagramGuide(text: string, followsImage: boolean) {
  return /^读图时/.test(text) || /^(?:图\s*(?:[0-9一二三四五六七八九十]+(?:[.．\-–]\d+)*)?|读图(?:说明|方法|要点)?|Figure\s*\d*)[：:]/i.test(text) ||
    (followsImage && /^(?:先看|先读|从上往下看|从树顶|看第二组样例|看左图|看右图)/.test(text));
}

export const studyNoteLabel = /^(?:易错点|易混点|常见错误|理解关键|关键结论|补充说明|注意事项|Pitfalls?\b|Key takeaway\b|Common mistakes?\b)/i;
