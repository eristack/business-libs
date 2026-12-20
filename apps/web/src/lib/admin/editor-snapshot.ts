export type EditorSnapshot = {
  title: string;
  slug: string;
  locale: string;
  description: string;
  tags: string[];
  author: string;
  body: string;
  scheduledAt: string;
};

export function editorSnapshotFromFields(fields: {
  title: string;
  slug: string;
  locale: string;
  description: string;
  tags: string[];
  author: string;
  body: string;
  scheduledAt: string;
}): EditorSnapshot {
  return {
    title: fields.title.trim(),
    slug: fields.slug.trim(),
    locale: fields.locale.trim(),
    description: fields.description.trim(),
    tags: [...fields.tags],
    author: fields.author.trim(),
    body: fields.body,
    scheduledAt: fields.scheduledAt,
  };
}

function tagsKey(tags: string[]): string {
  return [...tags].sort().join("\0");
}

export function editorSnapshotsEqual(a: EditorSnapshot, b: EditorSnapshot): boolean {
  return (
    a.title === b.title &&
    a.slug === b.slug &&
    a.locale === b.locale &&
    a.description === b.description &&
    tagsKey(a.tags) === tagsKey(b.tags) &&
    a.author === b.author &&
    a.body === b.body &&
    a.scheduledAt === b.scheduledAt
  );
}