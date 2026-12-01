export const PCLOUD_ARTICLE_ID = 'news-1795947993724-8lvyy3';
export const PCLOUD_ARTICLE_SLUG = 'pcloud-pass-cyberattack-email-exposure-login-alerts';
export const PCLOUD_OWNED_IMAGE_PATH = '/assets/aistudio/pcloud-vault-security.jpg';

const PCLOUD_CORRECTION = {
  subtitle:
    'Swiss cloud provider pCloud confirmed hackers accessed user email addresses and an encrypted copy of pCloud Pass data after triggering login alerts from internal infrastructure.',
  excerpt:
    'In late November 2026, Swiss cloud provider pCloud confirmed a cyberattack targeting pCloud Pass that exposed user email addresses, accessed an encrypted copy of vault data, and triggered unfamiliar "pd" login alerts. While Master Passwords and core pCloud Drive storage were not compromised, users face heightened phishing and offline cracking risks if their Master Passphrase is weak.',
  featuredImage: {
    url: PCLOUD_OWNED_IMAGE_PATH,
    alt: 'Original encrypted password vault and security alert monitoring illustration for the pCloud Pass incident',
    caption:
      'Original editorial illustration depicting zero-knowledge password vault encryption and anomalous login alert activity during the November 2026 pCloud Pass incident.',
    credit: 'Short Study Original Illustration',
    sourceUrl: ''
  },
  seo: {
    title: 'pCloud Pass Cyberattack: Email Exposure & Vault Security',
    description:
      'pCloud confirmed a November 2026 pCloud Pass cyberattack exposing user emails and encrypted vault data. Read confirmed facts, risks, and security steps.',
    socialImage: PCLOUD_OWNED_IMAGE_PATH
  },
  keywords: [
    'pCloud Pass',
    'cybersecurity advisory',
    'password manager breach',
    'zero-knowledge encryption',
    'two-factor authentication',
    'phishing defense'
  ],
  readingTimeMinutes: 4,
  sources: [
    {
      name: 'SecurityWeek',
      title: 'pCloud Says Hackers Accessed Encrypted Password Manager Data',
      url: 'https://www.securityweek.com/pcloud-says-hackers-accessed-encrypted-password-manager-data/',
      publishedDate: 'November 2026',
      role: 'original_source'
    },
    {
      name: 'BleepingComputer',
      title: 'pCloud confirms password manager hack after suspicious login alerts',
      url: 'https://www.bleepingcomputer.com/news/security/pcloud-confirms-password-manager-hack-after-suspicious-login-alerts/',
      publishedDate: 'November 2026',
      role: 'original_source'
    },
    {
      name: 'The Hacker News',
      title: 'pCloud Pass Hit by Cyberattack, Exposing User Emails and Triggering Rogue Login Alerts',
      url: 'https://thehackernews.com/2026/11/pcloud-password-manager-hit-by-cyber.html',
      publishedDate: 'November 2026',
      role: 'additional_reference'
    }
  ],
  content: [
    {
      id: 'blk-pcloud-intro',
      type: 'paragraph',
      text: 'In late November 2026, Swiss cloud storage provider **pCloud** confirmed a cyberattack targeting **pCloud Pass**, its standalone password manager product ([BleepingComputer](https://www.bleepingcomputer.com/news/security/pcloud-confirms-password-manager-hack-after-suspicious-login-alerts/)). The intrusion drew public attention after users reported receiving unexpected email notifications warning that an unfamiliar device had accessed their pCloud Pass account—including alerts on accounts with two-factor authentication (2FA) enabled and accounts that had never activated the password manager ([The Hacker News](https://thehackernews.com/2026/11/pcloud-password-manager-hit-by-cyber.html)).'
    },
    {
      id: 'blk-pcloud-h1',
      type: 'heading',
      text: 'What Happened & Technical Indicators Observed'
    },
    {
      id: 'blk-pcloud-ind-intro',
      type: 'paragraph',
      text: 'Many affected recipients noted that checking their live pCloud security dashboard showed no active unknown sessions, even after receiving a new-device notification. Reporting and user-shared alert metadata documented three consistent anomalies:'
    },
    {
      id: 'blk-pcloud-ind-list',
      type: 'bullet_list',
      items: [
        '**Unrecognized Device & Internal Luxembourg IPs:** Login alerts identified a device named `pd` connecting from IP addresses assigned to pCloud infrastructure in Luxembourg, including `45.131.244.7` (`eapi1.pcloud.com`) and `45.131.247.10` (`onlyoffice.pcloud.com`) ([The Hacker News](https://thehackernews.com/2026/11/pcloud-password-manager-hit-by-cyber.html)).',
        '**QA Environment Link Inside Notification Emails:** Technical inspection of automated alert emails showed that the action link pointed to `passqa1.pcloud.com`, a quality-assurance subdomain rather than the standard production portal ([BleepingComputer](https://www.bleepingcomputer.com/news/security/pcloud-confirms-password-manager-hack-after-suspicious-login-alerts/)).',
        '**Broader Recipient Scope:** Alerts reached pCloud Pass subscribers protected by 2FA, pCloud Drive users who had not set up pCloud Pass, and email addresses tied to accounts previously marked for deletion—a pattern consistent with backend API or database-level interaction rather than normal password guessing.'
      ]
    },
    {
      id: 'blk-pcloud-h2',
      type: 'heading',
      text: 'Confirmed Impact vs. Unresolved Questions'
    },
    {
      id: 'blk-pcloud-impact-1',
      type: 'paragraph',
      text: '**Confirmed facts:** pCloud stated that the incident was contained to **pCloud Pass** and that core cloud file storage (**pCloud Drive**) remained unaffected ([BleepingComputer](https://www.bleepingcomputer.com/news/security/pcloud-confirms-password-manager-hack-after-suspicious-login-alerts/)). Following initial notifications acknowledging exposed email addresses, follow-up disclosures reported by [SecurityWeek](https://www.securityweek.com/pcloud-says-hackers-accessed-encrypted-password-manager-data/) confirmed that attackers accessed both **user email addresses** and an **encrypted copy of pCloud Pass data**. pCloud emphasized that **Master Passwords were not compromised**, meaning stored credentials, secure notes, and payment cards remain protected under its client-side zero-knowledge encryption model.'
    },
    {
      id: 'blk-pcloud-impact-2',
      type: 'paragraph',
      text: '**Unresolved details:** As of late November 2026 reporting, pCloud had not publicly released a full root-cause postmortem detailing the exact initial entry vector, how attackers triggered alerts referencing a QA subdomain and internal infrastructure endpoints, or precisely how many encrypted vault records were downloaded alongside the exposed email addresses ([SecurityWeek](https://www.securityweek.com/pcloud-says-hackers-accessed-encrypted-password-manager-data/)).'
    },
    {
      id: 'blk-pcloud-h3',
      type: 'heading',
      text: 'Why This Matters for User Security'
    },
    {
      id: 'blk-pcloud-risk',
      type: 'paragraph',
      text: 'Even in a zero-knowledge architecture where plaintext secrets cannot be read directly on the server, access to encrypted vault data shifts risk toward **offline brute-force attacks**. Unlike live login portals, offline guessing on downloaded ciphertext bypasses server rate limits and 2FA checks—making Master Password entropy critical. Separately, exposed email addresses enable **highly targeted phishing**, where attackers impersonate pCloud security alerts (mimicking legitimate notifications or QA-style URLs) to trick users into divulging their Master Password or recovery phrase.'
    },
    {
      id: 'blk-pcloud-h4',
      type: 'heading',
      text: 'Industry Context & Recommended Security Actions'
    },
    {
      id: 'blk-pcloud-context',
      type: 'paragraph',
      text: 'The disclosure came during a turbulent month for credential storage security alongside separate November 2026 incidents reported across password manager ecosystems such as 1Password and mSecure ([The Hacker News](https://thehackernews.com/2026/11/pcloud-password-manager-hit-by-cyber.html)). Users with a pCloud or pCloud Pass account should take the following precautions:'
    },
    {
      id: 'blk-pcloud-actions',
      type: 'numbered_list',
      items: [
        '**Never Follow Links Inside Unexpected Security Emails:** Given exposed email addresses and the `passqa1` link anomaly, navigate manually to `my.pcloud.com` or open the official application rather than clicking alert buttons.',
        '**Audit Active Sessions & Devices:** Sign in directly and check **Settings > Security** to verify and revoke any unfamiliar authorized devices or sessions (including entries labeled `pd`).',
        '**Strengthen Both Account Password & Master Password:** Rotate your primary pCloud login password, confirm app-based TOTP or hardware 2FA is active, and replace any short, predictable, or reused pCloud Pass Master Password with a high-entropy unique passphrase.',
        '**Watch for Follow-Up Phishing:** Treat any message claiming you must "re-verify", "decrypt", or enter your Master Password or recovery key via a web link as hostile.'
      ]
    }
  ]
};

/**
 * Applies verified editorial/source/asset corrections to normalized articles
 * synchronously in both the React runtime repository and the static build pipeline.
 * @template {Record<string, any>} T
 * @param {T} article
 * @param {{ toAbsoluteUrl?: (url: string) => string; isStaticBuild?: boolean }} [options]
 * @returns {T}
 */
export function applyNewsEditorialCorrections(article, options = {}) {
  if (!article || typeof article !== 'object') return article;

  const isTarget =
    article.id === PCLOUD_ARTICLE_ID || article.slug === PCLOUD_ARTICLE_SLUG;
  if (!isTarget) return article;

  const { toAbsoluteUrl = (u) => u, isStaticBuild = false } = options;
  const resolvedImageUrl = isStaticBuild
    ? toAbsoluteUrl(PCLOUD_OWNED_IMAGE_PATH)
    : PCLOUD_OWNED_IMAGE_PATH;

  return {
    ...article,
    subtitle: PCLOUD_CORRECTION.subtitle,
    excerpt: PCLOUD_CORRECTION.excerpt,
    readingTimeMinutes: PCLOUD_CORRECTION.readingTimeMinutes,
    keywords: PCLOUD_CORRECTION.keywords,
    sources: PCLOUD_CORRECTION.sources.map((s) => ({ ...s })),
    content: PCLOUD_CORRECTION.content.map((b) => ({
      ...b,
      ...(Array.isArray(b.items) ? { items: [...b.items] } : {})
    })),
    featuredImage: {
      ...(article.featuredImage || {}),
      ...PCLOUD_CORRECTION.featuredImage,
      url: resolvedImageUrl,
      ...(isStaticBuild ? { rawUrl: PCLOUD_OWNED_IMAGE_PATH } : {})
    },
    seo: {
      ...(article.seo || {}),
      ...PCLOUD_CORRECTION.seo,
      socialImage: resolvedImageUrl,
      ...(isStaticBuild ? { rawSocialImage: PCLOUD_OWNED_IMAGE_PATH } : {})
    }
  };
}
