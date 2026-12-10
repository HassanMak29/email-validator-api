/**
 * Curated list of well-known free email providers.
 * Key: lowercase domain.  Value: display name shown in the API response.
 *
 * This list is intentionally focused on high-traffic providers.  The API does
 * not attempt to enumerate every free provider in existence.
 */
export const FREE_PROVIDERS = new Map<string, string>([
  // ── Google ──────────────────────────────────────────────────────────────────
  ["gmail.com", "Google"],
  ["googlemail.com", "Google"],

  // ── Apple ───────────────────────────────────────────────────────────────────
  ["icloud.com", "Apple"],
  ["me.com", "Apple"],
  ["mac.com", "Apple"],

  // ── Microsoft ───────────────────────────────────────────────────────────────
  ["outlook.com", "Microsoft"],
  ["outlook.co.uk", "Microsoft"],
  ["outlook.fr", "Microsoft"],
  ["outlook.de", "Microsoft"],
  ["outlook.es", "Microsoft"],
  ["outlook.it", "Microsoft"],
  ["outlook.in", "Microsoft"],
  ["outlook.com.au", "Microsoft"],
  ["hotmail.com", "Microsoft"],
  ["hotmail.co.uk", "Microsoft"],
  ["hotmail.fr", "Microsoft"],
  ["hotmail.de", "Microsoft"],
  ["hotmail.es", "Microsoft"],
  ["hotmail.it", "Microsoft"],
  ["hotmail.in", "Microsoft"],
  ["hotmail.com.au", "Microsoft"],
  ["hotmail.com.br", "Microsoft"],
  ["live.com", "Microsoft"],
  ["live.co.uk", "Microsoft"],
  ["live.fr", "Microsoft"],
  ["live.de", "Microsoft"],
  ["live.it", "Microsoft"],
  ["live.nl", "Microsoft"],
  ["live.com.au", "Microsoft"],
  ["live.com.mx", "Microsoft"],
  ["live.com.ar", "Microsoft"],
  ["live.com.br", "Microsoft"],
  ["live.com.pt", "Microsoft"],
  ["live.ca", "Microsoft"],
  ["msn.com", "Microsoft"],
  ["passport.com", "Microsoft"],

  // ── Yahoo ───────────────────────────────────────────────────────────────────
  ["yahoo.com", "Yahoo"],
  ["yahoo.co.uk", "Yahoo"],
  ["yahoo.co.in", "Yahoo"],
  ["yahoo.com.ar", "Yahoo"],
  ["yahoo.com.au", "Yahoo"],
  ["yahoo.com.br", "Yahoo"],
  ["yahoo.com.mx", "Yahoo"],
  ["yahoo.com.ph", "Yahoo"],
  ["yahoo.com.sg", "Yahoo"],
  ["yahoo.de", "Yahoo"],
  ["yahoo.es", "Yahoo"],
  ["yahoo.fr", "Yahoo"],
  ["yahoo.gr", "Yahoo"],
  ["yahoo.ie", "Yahoo"],
  ["yahoo.in", "Yahoo"],
  ["yahoo.it", "Yahoo"],
  ["yahoo.pl", "Yahoo"],
  ["yahoo.pt", "Yahoo"],
  ["ymail.com", "Yahoo"],
  ["rocketmail.com", "Yahoo"],

  // ── AOL / Verizon ───────────────────────────────────────────────────────────
  ["aol.com", "AOL"],
  ["aol.co.uk", "AOL"],
  ["aim.com", "AOL"],

  // ── Proton ──────────────────────────────────────────────────────────────────
  ["protonmail.com", "Proton"],
  ["protonmail.ch", "Proton"],
  ["proton.me", "Proton"],
  ["pm.me", "Proton"],

  // ── Zoho ────────────────────────────────────────────────────────────────────
  ["zoho.com", "Zoho"],
  ["zohomail.com", "Zoho"],

  // ── GMX ─────────────────────────────────────────────────────────────────────
  ["gmx.com", "GMX"],
  ["gmx.net", "GMX"],
  ["gmx.de", "GMX"],
  ["gmx.at", "GMX"],
  ["gmx.ch", "GMX"],
  ["gmx.fr", "GMX"],
  ["gmx.co.uk", "GMX"],

  // ── Web.de ──────────────────────────────────────────────────────────────────
  ["web.de", "Web.de"],

  // ── Mail.com ────────────────────────────────────────────────────────────────
  ["mail.com", "Mail.com"],
  ["email.com", "Mail.com"],
  ["usa.com", "Mail.com"],
  ["post.com", "Mail.com"],

  // ── Tutanota ────────────────────────────────────────────────────────────────
  ["tutanota.com", "Tutanota"],
  ["tutanota.de", "Tutanota"],
  ["tutamail.com", "Tutanota"],
  ["tuta.io", "Tutanota"],
  ["keemail.me", "Tutanota"],

  // ── Fastmail ────────────────────────────────────────────────────────────────
  ["fastmail.com", "Fastmail"],
  ["fastmail.fm", "Fastmail"],
  ["fastmail.org", "Fastmail"],
  ["fastmail.net", "Fastmail"],
  ["fastmail.to", "Fastmail"],
  ["fastmail.cn", "Fastmail"],
  ["fastmail.es", "Fastmail"],
  ["fastmail.de", "Fastmail"],
  ["fastmail.us", "Fastmail"],
  ["fastmail.in", "Fastmail"],

  // ── Yandex ──────────────────────────────────────────────────────────────────
  ["yandex.com", "Yandex"],
  ["yandex.ru", "Yandex"],
  ["ya.ru", "Yandex"],
  ["yandex.by", "Yandex"],
  ["yandex.kz", "Yandex"],
  ["yandex.ua", "Yandex"],

  // ── Mail.ru ─────────────────────────────────────────────────────────────────
  ["mail.ru", "Mail.ru"],
  ["inbox.ru", "Mail.ru"],
  ["list.ru", "Mail.ru"],
  ["bk.ru", "Mail.ru"],

  // ── Rambler ─────────────────────────────────────────────────────────────────
  ["rambler.ru", "Rambler"],
  ["lenta.ru", "Rambler"],
  ["myrambler.ru", "Rambler"],

  // ── Other common free providers ──────────────────────────────────────────────
  ["inbox.com", "Inbox.com"],
  ["lycos.com", "Lycos"],
  ["lycos.co.uk", "Lycos"],
  ["excite.com", "Excite"],
  ["rediffmail.com", "Rediff"],
  ["rediff.com", "Rediff"],
  ["indiatimes.com", "India Times"],
  ["sify.com", "Sify"],
  ["verizon.net", "Verizon"],
  ["att.net", "AT&T"],
  ["sbcglobal.net", "AT&T"],
  ["cox.net", "Cox"],
  ["comcast.net", "Comcast"],
  ["charter.net", "Charter"],
  ["earthlink.net", "EarthLink"],
  ["juno.com", "Juno"],
  ["nate.com", "Nate"],
  ["naver.com", "Naver"],
  ["daum.net", "Daum"],
  ["hanmail.net", "Daum"],
  ["qq.com", "Tencent QQ"],
  ["163.com", "NetEase"],
  ["126.com", "NetEase"],
  ["yeah.net", "NetEase"],
  ["sina.com", "Sina"],
  ["sina.cn", "Sina"],
  ["sohu.com", "Sohu"],
  ["bol.com.br", "Terra"],
  ["uol.com.br", "UOL"],
  ["ig.com.br", "iG"],
  ["terra.com.br", "Terra"],
  ["oi.com.br", "Oi"],
  ["free.fr", "Free"],
  ["laposte.net", "La Poste"],
  ["orange.fr", "Orange"],
  ["sfr.fr", "SFR"],
  ["numericable.fr", "Numericable"],
  ["t-online.de", "T-Online"],
  ["freenet.de", "Freenet"],
  ["arcor.de", "Arcor"],
  ["libero.it", "Libero"],
  ["virgilio.it", "Virgilio"],
  ["alice.it", "Alice"],
  ["tiscali.it", "Tiscali"],
  ["tin.it", "Telecom Italia"],
  ["ntlworld.com", "NTL World"],
  ["btinternet.com", "BT Internet"],
  ["blueyonder.co.uk", "Sky"],
  ["sky.com", "Sky"],
  ["talktalk.net", "TalkTalk"],
  ["virginmedia.com", "Virgin Media"],
  ["runbox.com", "Runbox"],
  ["hushmail.com", "Hushmail"],
  ["startmail.com", "StartMail"],
  ["mailfence.com", "Mailfence"],
  ["disroot.org", "Disroot"],
  ["riseup.net", "Riseup"],
  ["cock.li", "cock.li"],
]);

/**
 * Domains used specifically for the autocorrect typo-detection feature.
 * These are the most popular providers that users frequently misspell.
 * Sorted by global market share (approximate).
 */
export const POPULAR_DOMAINS_FOR_TYPO = [
  "gmail.com",
  "yahoo.com",
  "outlook.com",
  "hotmail.com",
  "icloud.com",
  "protonmail.com",
  "proton.me",
  "aol.com",
  "me.com",
  "mac.com",
  "msn.com",
  "live.com",
  "ymail.com",
  "googlemail.com",
  "zoho.com",
  "fastmail.com",
  "yandex.com",
  "tutanota.com",
  "mail.com",
  "gmx.com",
  "pm.me",
];
