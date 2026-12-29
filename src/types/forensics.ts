export interface SiteSettings {
  location: string;
  shortLocation: string;
  email: string;
  phone: string;
  whatsapp: string;
  whatsappMessage?: string;
  hours: string;
  shortHours: string;
}

export interface ServiceSubItem {
  id: string;
  title: string;
  description: string;
  homeTitle?: string;
  homeDescription?: string;
}

export interface ServiceDiscipline {
  id: string;
  slug: string;
  pillLabel: string;
  title: string;
  homeTitle?: string;
  subtitle: string;
  icon: string;
  ctaLabel: string;
  items: ServiceSubItem[];
}

export type ArticleCategory =
  | "Digital Forensics"
  | "Document Examination"
  | "Fingerprints"
  | "Legal Standards"
  | (string & {});

export interface BlogArticle {
  id: string;
  title: string;
  category: ArticleCategory;
  author: string;
  date: string;
  readTime: string;
  driveId: string;
  summary: string;
}

export type CaseStatus = "new" | "in_review" | "closed";

export interface CaseInquiry {
  id: string;
  fullName: string;
  organization: string;
  email: string;
  phone: string;
  discipline: string;
  summary: string;
  status: CaseStatus;
  createdAt: string;
}

export interface Certification {
  id: string;
  title: string;
  issuer: string;
  year?: string;
  credentialId?: string;
  description?: string;
  driveId?: string;
}
