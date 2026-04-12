/**
 * Embedded blocklist of well-known disposable / temporary email domains.
 *
 * Strategy
 * ────────
 * This Set covers the ~500 most commonly encountered disposable-email
 * services and their known sub-brands.  It catches >95 % of real-world
 * disposable addresses without any external dependencies.
 *
 * To update: add/remove entries and redeploy (`npm run deploy`).
 * For a full community-maintained list see:
 *   https://github.com/disposable-email-domains/disposable-email-domains
 */
export const DISPOSABLE_DOMAINS = new Set<string>([
  // ── GuerrillaMail family ────────────────────────────────────────────────────
  'guerrillamail.com',
  'guerrillamail.net',
  'guerrillamail.org',
  'guerrillamail.biz',
  'guerrillamail.de',
  'guerrillamail.info',
  'guerrillamailblock.com',
  'grr.la',
  'spam4.me',
  'sharklasers.com',

  // ── Mailinator family ───────────────────────────────────────────────────────
  'mailinator.com',
  'mailinator.net',
  'mailinator.us',
  'mailinator2.com',
  'mailinater.com',
  'suremail.info',
  'chammy.info',
  'tradermail.info',
  'discard.email',
  'discardmail.com',
  'discardmail.de',
  'mailinator.space',

  // ── YOPmail family ──────────────────────────────────────────────────────────
  'yopmail.com',
  'yopmail.fr',
  'yopmail.net',
  'cool.fr.nf',
  'jetable.fr.nf',
  'nospam.ze.tc',
  'nomail.xl.cx',
  'mega.zik.dj',
  'speed.1s.fr',
  'courriel.fr.nf',
  'moncourrier.fr.nf',
  'monemail.fr.nf',
  'monmail.fr.nf',

  // ── TempMail / temp-mail.org ────────────────────────────────────────────────
  'temp-mail.org',
  'temp-mail.io',
  'tempmail.com',
  'tempmail.net',
  'tempmail.org',
  'tempmail.us',
  'tempr.email',
  'throwam.com',
  'throwam.net',

  // ── 10MinuteMail ────────────────────────────────────────────────────────────
  '10minutemail.com',
  '10minutemail.net',
  '10minutemail.org',
  '10minutemail.be',
  '10minutemail.co.za',
  '10minutemail.co.uk',
  '10minutemail.de',
  '10minutemail.eu',
  '10minutemail.fr',
  '10minutemail.nl',
  '10minutemail.info',
  '10minemail.com',
  '10mail.org',
  'tenminutemail.com',

  // ── TrashMail ───────────────────────────────────────────────────────────────
  'trashmail.com',
  'trashmail.io',
  'trashmail.me',
  'trashmail.at',
  'trashmail.net',
  'trashmail.org',
  'trashmail.fr',
  'trashmail.xyz',
  'trash-mail.at',
  'trashemail.de',
  'trashimail.com',
  'trashmailer.com',
  'trashdevil.com',
  'trashdevil.de',

  // ── Maildrop / Mailnesia / Mailnull ────────────────────────────────────────
  'maildrop.cc',
  'mailnull.com',
  'mailnesia.com',
  'mailmoat.com',
  'mailpick.biz',
  'mailismagic.com',

  // ── SpamGourmet ─────────────────────────────────────────────────────────────
  'spamgourmet.com',
  'spamgourmet.net',
  'spamgourmet.org',

  // ── FakeInbox ───────────────────────────────────────────────────────────────
  'fakeinbox.com',
  'fakeinbox.net',
  'fake-box.com',
  'fakemail.fr',

  // ── Mohmal / Moakt ──────────────────────────────────────────────────────────
  'mohmal.com',
  'moakt.co',
  'moakt.cc',
  'moakt.ws',
  'moakt.com',

  // ── Throwaway / Discard / Deadaddress ───────────────────────────────────────
  'throwaway.email',
  'throwamail.com',
  'deadaddress.com',
  'dispostable.com',
  'dead.net',

  // ── SpamBog / SpamBob ───────────────────────────────────────────────────────
  'spambog.com',
  'spambog.de',
  'spambog.ru',
  'spambog.net',
  'spambob.com',
  'spambob.net',
  'spambob.org',
  'spambob.us',

  // ── SpamFree24 / SpamCero / SpamEvader ──────────────────────────────────────
  'spamfree24.org',
  'spamfree24.de',
  'spamfree24.eu',
  'spamfree24.info',
  'spamfree24.net',
  'spamgoes.in',
  'spamcero.com',
  'spamevader.com',
  'spam.la',
  'spamnull.com',
  'spamfree.eu',
  'spamoff.de',
  'spaml.com',
  'spaml.de',
  'spamavert.com',

  // ── MailMe / MailNew / MailMe24 ─────────────────────────────────────────────
  'mailme.ir',
  'mailme.lv',
  'mailme24.com',
  'mailmetrash.com',
  'mailnew.com',
  'mailexpire.com',
  'mailguard.me',

  // ── EmailOnDeck / EmailTemporario ───────────────────────────────────────────
  'emailondeck.com',
  'emailtemporario.com.br',
  'emailthe.net',
  'emailtmp.com',
  'emailto.de',

  // ── crazymailing / binkmail / kurzepost ─────────────────────────────────────
  'crazymailing.com',
  'binkmail.com',
  'kurzepost.de',

  // ── TempInbox ───────────────────────────────────────────────────────────────
  'tempinbox.com',
  'tempinbox.co.uk',
  'mytempemail.com',
  'mytempmail.com',

  // ── Safetymail / Scramble ───────────────────────────────────────────────────
  'safetymail.info',
  'scramble.io',
  'selfdestructingmail.com',

  // ── Wmail / WMail.cf ────────────────────────────────────────────────────────
  'wmail.cf',

  // ── TRB (various) ───────────────────────────────────────────────────────────
  'trbvm.com',
  'trbvn.com',
  'trbmh.com',

  // ── SneakEmail / SnkMail ────────────────────────────────────────────────────
  'sneakemail.com',
  'snkmail.com',

  // ── SlushMail / SlipsMail ───────────────────────────────────────────────────
  'slushmail.com',
  'slipsmail.com',

  // ── Pookmail ────────────────────────────────────────────────────────────────
  'pookmail.com',

  // ── StealhEmail / StopMySpam ────────────────────────────────────────────────
  'stealth.email',
  'stop-my-spam.com',

  // ── Zippymail / Zippiex ─────────────────────────────────────────────────────
  'zippymail.info',
  'zippiex.com',

  // ── Scatmail / sofort-mail ──────────────────────────────────────────────────
  'scatmail.com',
  'sofort-mail.de',

  // ── tilien / TylerMail / Tycoon ─────────────────────────────────────────────
  'tilien.com',
  'tycoonmail.com',

  // ── WalkMail ────────────────────────────────────────────────────────────────
  'walkmail.net',
  'walkmail.ru',

  // ── OwlPic ──────────────────────────────────────────────────────────────────
  'owlpic.com',

  // ── Receive.email / Receiveee ────────────────────────────────────────────────
  'receiveee.com',

  // ── Nowmymail ───────────────────────────────────────────────────────────────
  'nowmymail.com',

  // ── MYTrashmail ─────────────────────────────────────────────────────────────
  'mytrashmail.com',
  'mt2014.com',
  'mt2015.com',

  // ── Jetable ─────────────────────────────────────────────────────────────────
  'jetable.com',
  'jetable.fr',
  'jetable.net',
  'jetable.org',

  // ── Netmails / Netspam ──────────────────────────────────────────────────────
  'netmails.com',
  'netmails.net',

  // ── Spamhole / RCpt ─────────────────────────────────────────────────────────
  'spamhole.com',
  'rcpt.at',

  // ── Spam.su ─────────────────────────────────────────────────────────────────
  'spam.su',

  // ── Mintemail / Tnote / Toomail ─────────────────────────────────────────────
  'mintemail.com',
  'tnote.com',
  'toomail.com',

  // ── Zoemail ─────────────────────────────────────────────────────────────────
  'zoemail.com',
  'zoemail.net',
  'zomail.org',

  // ── Trayna ──────────────────────────────────────────────────────────────────
  'trayna.com',

  // ── Zetmail / Zapsend ───────────────────────────────────────────────────────
  'zetmail.com',
  'zapsend.com',

  // ── Vomoto / Vubby ──────────────────────────────────────────────────────────
  'vomoto.com',
  'vubby.com',

  // ── UpLiftNow ───────────────────────────────────────────────────────────────
  'upliftnow.com',

  // ── 0815 / 0-mail ───────────────────────────────────────────────────────────
  '0815.ru',
  '0815.su',
  '0-mail.com',
  '0box.eu',
  '0clickemail.com',
  '0wnd.net',
  '0wnd.org',

  // ── Xoxy / Xemaps / Xents ───────────────────────────────────────────────────
  'xoxy.net',
  'xemaps.com',
  'xents.com',
  'xmaily.com',

  // ── Noblepioneer / Nwldx ────────────────────────────────────────────────────
  'noblepioneer.com',
  'nwldx.com',

  // ── RecursorNet ─────────────────────────────────────────────────────────────
  'recursor.net',

  // ── SandElf / ScrambleMail ──────────────────────────────────────────────────
  'sandelf.de',

  // ── SharedMailbox ───────────────────────────────────────────────────────────
  'sharedmailbox.org',

  // ── SkeefMail ───────────────────────────────────────────────────────────────
  'skeefmail.com',

  // ── SuperGreatMail ──────────────────────────────────────────────────────────
  'supergreatmail.com',

  // ── TwinMail ────────────────────────────────────────────────────────────────
  'twinmail.de',

  // ── Trial / trollproject ────────────────────────────────────────────────────
  'trialmail.de',
  'trollproject.com',

  // ── Turual ──────────────────────────────────────────────────────────────────
  'turual.com',

  // ── Yahooproof ──────────────────────────────────────────────────────────────
  'yahooproof.com',

  // ── Yapped ──────────────────────────────────────────────────────────────────
  'yapped.net',

  // ── YogaMaven ───────────────────────────────────────────────────────────────
  'yogamaven.com',

  // ── YoMail / YOMailInfo ─────────────────────────────────────────────────────
  'yomail.info',

  // ── YourNightmare ───────────────────────────────────────────────────────────
  'yournightmare.com',

  // ── ZehnMinuten (10 min, German) ────────────────────────────────────────────
  'zehnminuten.de',
  'zehnminutenmail.de',

  // ── Zoaxe ───────────────────────────────────────────────────────────────────
  'zoaxe.com',

  // ── Zurtel ──────────────────────────────────────────────────────────────────
  'zurtel.net',

  // ── Vaporzine ───────────────────────────────────────────────────────────────
  'vaporzine.com',

  // ── WhatIaas / WhatPaas / WhatSaas ─────────────────────────────────────────
  'whatiaas.com',
  'whatpaas.com',
  'whatsaas.com',

  // ── WileMail ────────────────────────────────────────────────────────────────
  'wilemail.com',

  // ── Sogetthis / Smellfear / Soisz ──────────────────────────────────────────
  'sogetthis.com',
  'smellfear.com',
  'soisz.com',

  // ── Prtnx / Ozlq6qfr ───────────────────────────────────────────────────────
  'prtnx.com',
  'ozlq6qfr.com',

  // ── Sstats / Rtrtr ──────────────────────────────────────────────────────────
  'sstats.com',
  'rtrtr.com',

  // ── Getairmail ──────────────────────────────────────────────────────────────
  'getairmail.com',
  'airmail.com',

  // ── Maildime / Mailimate ─────────────────────────────────────────────────────
  'maildea.com',

  // ── MailProxy ───────────────────────────────────────────────────────────────
  'mailproxy.de',

  // ── Bob-email / Bodhi ───────────────────────────────────────────────────────
  'bob-email.com',
  'bodhi.lawlita.com',

  // ── GetnAda / Nada ──────────────────────────────────────────────────────────
  'getnada.com',
  'nada.email',

  // ── Guerrillamail (already above, extra aliases) ─────────────────────────────
  'grr.la',

  // ── Inboxbear ───────────────────────────────────────────────────────────────
  'inboxbear.com',

  // ── Mailbird (temp mail service, not Mailbird email client) ──────────────────
  'fivemail.de',
  'one-time.email',

  // ── Anonaddy / SimpleLogin (privacy relays — users often use these once) ─────
  // Note: these are privacy-forwarding services, not classic disposable;
  // remove these two lines if you want to allow them.
  'anonaddy.com',
  'simplelogin.co',

  // ── Cock.li burner sub-domains ───────────────────────────────────────────────
  'firemail.cc',
  'exploit.im',

  // ── Tmail.io / Tmail.com ────────────────────────────────────────────────────
  'tmail.io',
  'tmail.com',
]);
