# How Messenger Links behave on each Order Path

Research for issue #5. Checked on 13 December 2026.

## The question

The site builds every order button as a Messenger Link:

```
https://m.me/61585422270834?text=<Order Message, URL-encoded>
```

`src/lib/messenger.ts` builds it. On touch screens, a script in `src/layouts/Base.astro` removes `target="_blank"` from m.me and facebook.com links, so they open in the same tab.

For each Order Path, we want to know two things. Which app or page opens? Does the Order Message arrive in the compose box?

## Short answer

- `m.me` is a link that the Messenger app owns on both iOS and Android. On a phone with Messenger installed, a direct tap should open the Page's chat in Messenger with no web page in between.
- When the phone does not hand the link to Messenger, `m.me` sends the visitor to a Meta web page. On iOS that page shows an "Open in Messenger" button. On Android, Meta's server tries to open Messenger directly.
- Meta carries the `text` value through every hop it controls. We saw it in the iOS button link, in the Android app link, and in the desktop `messenger.com` link. So the Order Message is not lost in the redirects.
- Meta does not document that `text` fills the compose box. Its docs describe `text` as a "customized message". Third-party guides say it lands in the compose box as an editable draft. Only a test on real phones can confirm this.
- The most likely cause of the iOS report: the phone opened `m.me` in the browser, not in Messenger. That happens when iOS has remembered an "Open in Safari" choice for `m.me`, when the visitor uses Chrome or an in-app browser, or when Messenger is not installed. The visitor then sees Meta's web page and must tap "Open in Messenger".
- The Messenger desktop apps for Windows and Mac closed on 15 December 2025. The "desktop app" path no longer exists. Desktop browsers go to `messenger.com`, and the `text` value goes with them.
- Keep `https://m.me/...?text=` as the only link form. The other forms each lose a fallback or a platform. Details are in [Other link forms](#other-link-forms).

## Sources and how much to trust them

Each claim below carries a tag that says where it comes from.

- **[Meta doc]** Meta's developer page "m.me Links". The page has no date. Read on 2026-12-13.
  - https://developers.facebook.com/docs/messenger-platform/discovery/m-me-links
  - Newer copy with the same content: https://developers.facebook.com/documentation/business-messaging/messenger-platform/discovery/m-me-links
- **[Apple doc]** Apple's "Allowing apps and websites to link to your content". Undated, read on 2026-12-13.
  - https://developer.apple.com/documentation/xcode/allowing-apps-and-websites-to-link-to-your-content
- **[Apple TN3155]** Apple's technote "TN3155: Debugging universal links". Undated, read on 2026-12-13.
  - https://developer.apple.com/documentation/technotes/tn3155-debugging-universal-links
- **[Android doc]** Android's App Links pages. Read on 2026-12-13.
  - https://developer.android.com/training/app-links/about
  - https://developer.android.com/training/app-links/deep-linking
  - https://developer.android.com/training/app-links/verify-android-applinks
- **[Chrome doc]** Chrome's "Android Intents with Chrome". Read on 2026-12-13.
  - https://developer.chrome.com/docs/android/intents
- **[Observed]** What Meta's servers returned on 2026-12-13. We fetched these with `curl`, logged out, while pretending to be each browser:
  - `https://m.me/.well-known/apple-app-site-association` (the file that tells iOS which app owns `m.me` links)
  - `https://m.me/.well-known/assetlinks.json` (the same for Android)
  - The same two files on `www.messenger.com`, `www.facebook.com` and `m.facebook.com`
  - The redirect chain for our real link, with iPhone Safari, iPhone Chrome, Android Chrome, desktop Chrome and Facebook app user agents
  - These are primary evidence of how Meta's servers behave today. They do not show what the apps do after they open. Meta can change them at any time.
- **[Dev report]** Developer forum posts. These are not official. Each one has its date.
- **[Press]** News reports of Meta announcements. Each one has its date.
- **[Third party]** Vendor blog posts and link generators. Undated. Treat as unconfirmed.

Meta changes Messenger often. Anything below that rests on a source older than about two years is marked as possibly stale.

## What Meta documents about m.me

From **[Meta doc]**:

- The link format is `m.me/PAGE-NAME`. A new visitor gets a new conversation. A returning visitor goes to the existing conversation.
- `text` adds "a customized message". Meta describes it as "The customized message sent by you when a person clicks your m.me link to enter a conversation". The value must be URL-encoded. The example is `m.me/PAGE-NAME?text=Hello%20and%20Welcome`.
- Without `text`, the chat shows a default line: "You have entered this conversation by following a link. We've let PAGE-NAME know you're here."
- `ref` is a different parameter. Meta delivers it to the Page's webhook (a server that receives Messenger events). It never shows to the customer. It can be up to 2,083 characters. We have no webhook, so `ref` does nothing for us.
- "Referrals might not work for some Messenger for Android customers or Pages with georestriction." Meta says the link still opens a conversation when this happens. The warning names referrals (`ref`), not `text`. It is still a sign that the Android app does not handle every parameter on every version.
- The page says nothing about desktop, about in-app browsers, or about Facebook Lite.

The doc's wording for `text` is unclear. "Sent by you" could mean a message the Page sends. **[Third party]** guides (Spur, InstantDM, both undated) say the text appears in the customer's compose box and does not send by itself. Meta's own servers treat it as something to pass to the app (see below). We have no official statement that it fills the compose box.

## How the link reaches the app

### Who owns m.me links

**[Observed]** The iOS association file at `m.me` gives the path `"*"` (every path) to the Messenger app (`com.facebook.Messenger`). So on iOS, every `m.me` link is a universal link for Messenger. A universal link is a normal web link that iOS can open straight in an app.

**[Observed]** The Android association file at `m.me` lists four apps for all URLs:

- `com.facebook.orca` (Messenger)
- `com.facebook.katana` (Facebook)
- `com.facebook.lite` (Facebook Lite)
- `com.facebook.wakizashi` (another Meta Facebook build)

An Android App Link only works if the app also claims the domain in its own manifest. We cannot see the apps' manifests. So we know Meta allows these four apps to open `m.me`. We do not know which of them actually claim it.

### What the server does when the app does not open

**[Observed]** The page ID in our link is `61585422270834`. Meta's server maps it to a second, older ID: `925497150647598`. Every redirect below uses the second ID.

| Browser we pretended to be | First redirect | Final step |
|---|---|---|
| iPhone Safari or iPhone Chrome | `m.facebook.com/msg/925497150647598/?text=...` | A web page with the Page name, a "Download Messenger App" button and an "Open in Messenger" button. The button link is `fb-messenger-public://user-thread/925497150647598?intent_trigger=mme&text=...` |
| Android Chrome | `m.facebook.com/msg/925497150647598/?text=...` | A second redirect to `intent://user/925497150647598/?intent_trigger=mme&text=...#Intent;scheme=fb-messenger;package=com.facebook.orca;end` |
| Desktop Chrome | `www.facebook.com/msg/925497150647598/?text=...` | `www.messenger.com/t/925497150647598/?text=...` (logged out, this is the login page, with the chat link saved in `next=`) |

Three points follow from this table:

1. The `text` value survives every hop that Meta controls.
2. On iOS, when the universal link does not fire, the visitor must tap one more button. iOS then asks "Open in Messenger?" because the button uses a custom scheme. A custom scheme is an app-only link like `fb-messenger-public://`.
3. On Android, the fallback names Messenger (`com.facebook.orca`) and no other app. It has no web fallback URL. **[Chrome doc]** says Chrome does not launch an app when "no app can handle the intent". So with Messenger missing, this step fails. We did not see what the visitor sees then.

**[Observed]** The `m.facebook.com` association file excludes `/msg/*` from the Facebook app. So the Facebook app does not take over the fallback page.

### iOS rules that decide whether the app opens

From **[Apple doc]**:

- Universal links open the app when people "click links to your website within their browser app and WKWebView". (WKWebView is the web view that in-app browsers use.)
- "When a user browses your website in Safari and taps a universal link in the same domain, the system opens that link in Safari." A link to a different domain opens the app. Our site is on a different domain from `m.me`, so this rule works in our favour.

From **[Apple TN3155]**:

- When a person long-presses a universal link, iOS offers "open in app" and "open in browser". "The option you choose will set the default behavior for your device when following universal links from this domain in the future." To undo it, the person long-presses again and picks the other option.
- "Entering the URL directly into the web browser's address bar will never open the app."
- "It is up to third-party web browsers to enable universal links functionality. Universal links may not be enabled in every web browser." Apple says Safari implements all of it. This covers Chrome on iOS.

**[Dev report]** Apple Developer Forums thread 808071 (November 2025 to January 2026, iOS 18.7 and iOS 26.1). A JavaScript redirect to a universal link in a reused tab made iOS show a confirmation dialog. A new tab opened the app at once. An Apple engineer said the dialog is intentional and that "iOS will also remember how the user want[s] to handle each link". This case uses a script redirect. Our buttons are plain links that the visitor taps, so it does not apply directly.

https://developer.apple.com/forums/thread/808071

### Android rules that decide whether the app opens

From **[Android doc]**:

- A verified App Link opens the app "directly, without showing a disambiguation dialog". (The disambiguation dialog is the "Open with" chooser.)
- From Android 12, a web link opens an app only if the app is approved for that domain. Otherwise it opens in the default browser.
- When several apps are verified for "the exact same domain host and path, as might be the case with lite and full versions of an app, only the app that was installed most recently can resolve web intents for that domain."

The last rule matters here. Meta lists Messenger, Facebook and Facebook Lite for `m.me`. If more than one of them claims `m.me`, the most recently installed one wins. A customer who installed Facebook Lite after Messenger could land in Facebook Lite. We cannot confirm this without the apps' manifests or a device test.

From **[Chrome doc]**: Chrome does not launch an app from an intent link if the link "is redirected from a typed in URL" or "is initiated without user gesture". A tap on our button is a user gesture.

## Each Order Path

### iOS Safari

- **Messenger installed, no remembered choice:** The tap opens Messenger at the Page chat. Basis: **[Observed]** association file and **[Apple doc]**.
- **Messenger installed, but iOS remembers "Open in Safari" for m.me:** Safari opens the Meta fallback page. The visitor taps "Open in Messenger", then confirms the iOS prompt. Messenger opens with the `text` value in its link. Basis: **[Apple TN3155]** and **[Observed]**. This is the most likely cause of the reported iOS problem. A visitor can set this choice by accident. Developers report that tapping the small "m.me" link that iOS shows at the top right, after Messenger opens, sends the link back to Safari and sets the choice. Apple's current docs do not describe this, so treat it as a [Dev report].
- **Messenger not installed:** Safari opens the Meta fallback page. The visitor sees "Download Messenger App". The Order Message is lost unless they install Messenger and come back. Basis: **[Observed]**.

### iOS Chrome

**[Apple TN3155]** leaves universal links up to each third-party browser. We found no Google document that says how Chrome on iOS treats them. Expect one of two outcomes: Messenger opens, or the visitor lands on the Meta fallback page and taps "Open in Messenger". Confidence is low. The device test must check this.

### Android Chrome

- **Messenger installed and it is the App Link owner:** The tap opens Messenger at the Page chat. Basis: **[Observed]** asset links and **[Android doc]**.
- **Facebook or Facebook Lite installed more recently, and that app also claims m.me:** That app may open instead of Messenger. Basis: **[Android doc]** "most recently installed" rule. Whether those apps claim `m.me` is unknown.
- **No app takes the link, so Chrome loads it:** Meta's server redirects to an `intent://` link that names Messenger and carries `text`. If Messenger is installed, Chrome opens it. Basis: **[Observed]** and **[Chrome doc]**.
- **Messenger not installed:** The intent link cannot resolve. Chrome will not launch anything. We did not see what the visitor gets. Basis: **[Chrome doc]**. Confidence is low.

### The Facebook in-app browser

This is the browser inside the Facebook app. A customer uses it when they tap our website link inside a Facebook post or the Page profile.

- **iOS:** The Facebook app shows our site in a WKWebView. **[Apple doc]** says taps in a WKWebView can open universal links. But the host app sees each tap first and can handle or block it. The Facebook app very likely routes `m.me` to Messenger itself. We found no Meta document for this. Confidence is low.
- **Android:** Same picture. The Facebook app controls the web view. We found no document. Confidence is low.

The `hotfix: page messaging on phone options` commit in this repo already targets these apps. The device test should cover both.

### The Messenger in-app browser

This is the browser inside Messenger. A customer uses it when someone sends them our website in a chat.

- Messenger owns `m.me`, so it should open the Page chat inside Messenger. No document confirms this. Confidence is low.
- **[Dev report]** Meta Developer Community thread, about two years old (around 2024, possibly stale). Developers report that custom URL schemes such as `app-name://...` stopped opening from web views in Messenger on iOS. Android was not affected. No Meta staff reply. This is a reason not to use `fb-messenger://` links. A plain `https://m.me` link is safer here.
  - https://developers.facebook.com/community/threads/801893502119923

### Facebook Lite

Facebook Lite is a small Android app for slow networks and low-end phones. It has its own chat built in.

- **[Observed]** Meta lists Facebook Lite for `m.me` in the Android association file. So on some phones `m.me` can open in Facebook Lite. See the "most recently installed" rule above.
- We found no document on whether Facebook Lite's chat reads `text`. Confidence is low.
- Messenger Lite no longer exists. **[Press]** TechCrunch, 24 August 2023: Meta shut down Messenger Lite for Android from 18 September 2023 and sent users to Messenger or Facebook Lite. The iOS version closed in 2020. This source is over two years old, but it reports a past event.
  - https://techcrunch.com/2023/08/24/meta-is-shutting-down-messenger-lite-for-android-in-september/

### Desktop browsers

- **[Observed]** `m.me` sends desktop browsers to `www.facebook.com/msg/...`, then to `www.messenger.com/t/925497150647598/?text=...`. A logged-out visitor sees the login page. The chat link, with `text`, is kept in the `next=` value. So the visitor returns to the chat after login.
- Whether `messenger.com` puts `text` into the compose box is not documented. Meta's own redirect keeps the value, which suggests that it does. Confidence is medium.

### Desktop with the Messenger desktop app

This path no longer exists.

- **[Press]** TechCrunch, 16 October 2025: Meta announced it would shut down the Messenger desktop apps for Windows and Mac.
  - https://techcrunch.com/2025/10/16/meta-to-shut-down-messenger-desktop-apps-for-mac-and-windows/
- **[Press]** TechCrunch, 15 December 2025: the apps are no longer available. BetaNews (16 December 2025) reports that Windows users go to the Facebook desktop app and Mac users go to the Facebook website.
  - https://techcrunch.com/2025/12/15/facebook-messengers-desktop-app-is-no-more/
  - https://betanews.com/2025/12/16/facebook-messenger-is-no-longer-available-as-a-desktop-app/

So desktop visitors all follow the "Desktop browsers" path above. Some Windows users may see the Facebook desktop app open. We found no source on whether it reads `text`.

## Same tab compared with a new tab

On touch screens, our script removes `target="_blank"` from m.me and facebook.com links. Here is what each choice costs and gains.

**Same tab (current behaviour on touch screens)**

- Gain: When Messenger opens, no empty tab is left behind in the browser.
- Gain: In-app browsers often handle new-tab links badly or block them. A same-tab link is a plain navigation, which every web view supports.
- Gain: A plain tap on a plain link is the most reliable way to trigger a universal link or App Link. **[Apple TN3155]** and **[Chrome doc]** both tie app opening to a direct user action.
- Cost: When the link does not open the app, the visitor leaves our site in that tab. They must use Back to return. This matters most when Messenger is missing and the Order Message is lost.

**New tab**

- Gain: Our page stays open in the first tab.
- Cost: When the app opens, an empty or fallback tab can be left behind. **[Dev report]** WebKit bug 236253 describes blank tabs left behind by `target=_blank` links that an app handled, in embedded WebKit views (2022, possibly stale). https://bugs.webkit.org/show_bug.cgi?id=236253
- Cost: Some in-app browsers ignore or block new tabs.

No primary source says `target="_blank"` stops a universal link in Safari. The forum thread 808071 above even saw a new tab open the app more smoothly, but that was a script redirect, not a tap. The current choice (same tab on touch, new tab on desktop) is reasonable. Keep it unless the device test shows a problem.

## Other link forms

| Link form | What it gains | What it costs |
|---|---|---|
| `https://m.me/<page>?text=...` (current) | The only form that Meta documents for `text`. Works on iOS, Android and desktop. Has a web fallback on every platform. Meta's servers carry `text` through every hop. | Can land on Meta's fallback page instead of the app. On Android, may open Facebook or Facebook Lite instead of Messenger. |
| `https://m.me/<page>?ref=...` | Tells a webhook where the visitor came from. | The customer never sees it. We have no webhook. No use to us. |
| `https://www.messenger.com/t/<id>?text=...` | **[Observed]** iOS association file gives `/t/*` to Messenger. Android asset links list Messenger only. Desktop goes straight to `messenger.com`. | `text` on `/t/` links is not documented. Needs the numeric ID `925497150647598`, which Meta can change. No Facebook Lite route. On iOS, a phone without Messenger lands on the `messenger.com` website, which may ask the visitor to log in. |
| `fb-messenger://user-thread/<id>` or `fb-messenger-public://user-thread/<id>?text=...` | Skips the iOS "Open in Safari" memory. Meta's own fallback page uses the `-public` form with `text`. | Not documented by Meta. **[Dev report]** Old Stack Overflow answers (2014 to 2015, likely stale) say the forms change between app versions. Without Messenger, iOS shows an "invalid address" error and nothing else. iOS asks "Open in Messenger?" every time. Reported blocked in the iOS Messenger web view. Does nothing on desktop. Needs the numeric ID. |
| `intent://...#Intent;scheme=fb-messenger;package=com.facebook.orca;S.browser_fallback_url=...;end` | Android only. Forces Messenger over Facebook and Facebook Lite. Can carry a web fallback (`S.browser_fallback_url`, **[Chrome doc]**). | Undocumented by Meta. Android Chrome only. Means a second code path by platform. Leaves out Facebook Lite users who do not have Messenger. |
| `fb://...` | Opens the Facebook app. | Not Messenger. No documented chat target. **[Observed]** The Facebook app's iOS association file excludes the `/msg/*` chat paths. No gain for ordering. |

## Per-path table

"Arrives?" means the Order Message shows up in the compose box, ready to send.

| Order Path | Opens what | Order Message arrives? | Confidence | Source |
|---|---|---|---|---|
| iOS Safari, Messenger installed | Messenger, Page chat | Probably, as a draft. Not documented. | High that Messenger opens. Medium for the message. | [Observed] AASA, [Apple doc], [Meta doc], [Third party] |
| iOS Safari, iOS remembers "Open in Safari" | Meta fallback page. One more tap plus an iOS prompt opens Messenger. | Probably. `text` is in the button link. | Medium | [Apple TN3155], [Observed] |
| iOS Safari, no Messenger | Meta fallback page with "Download Messenger App" | No | Medium | [Observed] |
| iOS Chrome | Messenger, or the Meta fallback page | Probably, by either route. | Low | [Apple TN3155], [Observed] |
| Android Chrome, Messenger owns m.me | Messenger, Page chat | Probably. Meta warns some Android versions drop referral data. | Medium | [Observed] asset links, [Android doc], [Meta doc] |
| Android Chrome, Facebook or Facebook Lite installed more recently | Possibly that app instead of Messenger | Unknown | Low | [Android doc], [Observed] |
| Android Chrome, browser loads the link | Meta redirects to an intent link that opens Messenger | Probably. `text` is in the intent link. | Medium | [Observed], [Chrome doc] |
| Android Chrome, no Messenger | Nothing launches. The visitor's view is unknown. | No | Low | [Observed], [Chrome doc] |
| Facebook in-app browser, iOS | Probably Messenger | Unknown | Low | [Apple doc] only. No Meta doc. |
| Facebook in-app browser, Android | Probably Messenger | Unknown | Low | No doc found |
| Messenger in-app browser | Probably the Page chat inside Messenger | Unknown | Low | No doc found. [Dev report] ~2024 on blocked custom schemes. |
| Facebook Lite | Possibly Facebook Lite's own chat | Unknown | Low | [Observed] asset links |
| Desktop browser | `messenger.com/t/<id>?text=...`, after login if needed | Probably. `text` is in the final link. | Medium | [Observed] |
| Desktop with Messenger desktop app | The app closed on 15 December 2025. Same as desktop browser. Windows may open the Facebook desktop app. | As desktop browser. Unknown in the Facebook desktop app. | High that the app is gone | [Press] TechCrunch 2025-10-16 and 2025-12-15, BetaNews 2025-12-16 |

## What this means for the site

- Keep `https://m.me/61585422270834?text=...`. No other form beats it on every path.
- Keep the rule already in `src/lib/messenger.ts`: nothing in the UI may depend on the Order Message arriving. Every path above has some chance of losing it.
- Keep same-tab links on touch screens.
- Consider showing the Order Message on the page, with a copy button, near each order button. Then a customer who lands in an empty chat can paste it. This is a design choice for the map, not a research finding.
- If a customer says the button "opens a Facebook page", tell them to long-press the button and choose "Open in Messenger". **[Apple TN3155]** says this resets the iOS choice.

## Open questions for the device test (issue #10)

1. iOS Safari with Messenger installed: does the tap open Messenger directly? Does the Order Message appear in the compose box as an editable draft, or does it send by itself, or not appear at all?
2. iOS Safari: long-press the button and choose "Open in Safari". Then tap normally. Does the Meta fallback page appear? After "Open in Messenger", does the Order Message arrive?
3. iOS Chrome: Messenger directly, or the fallback page?
4. Android Chrome with Messenger only. Then with Messenger and Facebook. Then with Messenger and Facebook Lite, where Facebook Lite was installed last. Which app opens each time?
5. Android Chrome with no Messenger: what does the visitor see?
6. Facebook app in-app browser, iOS and Android: what opens? Does the message arrive?
7. Messenger in-app browser (send the site link in a chat and open it): what opens? Does the message arrive?
8. Facebook Lite (built-in browser and as the App Link owner): what opens? Does the message arrive?
9. Desktop browser, logged in and logged out: does `messenger.com` fill the compose box? Does the text survive the login step?
10. Existing conversation compared with a first-ever conversation: does the Order Message still arrive when the customer has chatted with the Page before?
11. Long messages and line breaks: does the multi-line size order from `messengerForSize()` keep its line breaks and the bullet character?
