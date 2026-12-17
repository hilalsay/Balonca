import { CONTACT_URL, CONTROLLER } from './meta';
import type { LegalTexts } from './types';

const who = CONTROLLER.name ? `Data controller: ${CONTROLLER.name}.` : 'The data controller is the person who runs Balonca as a personal project.';
const contact = CONTROLLER.email
  ? `Send your request to [${CONTROLLER.email}](mailto:${CONTROLLER.email}).`
  : `You can reach the person who runs Balonca through the [issue page on GitHub](${CONTACT_URL}). That page is public: do not write your name, e-mail or any other personal detail there; “I want to make a KVKK request” is enough. A private way to confirm who you are and to answer you is agreed there.`;

export const legalEn: LegalTexts = {
  notice: {
    title: 'Privacy Notice (KVKK)',
    lead: 'This notice follows article 10 of the Turkish Personal Data Protection Law no. 6698 (KVKK). It says which data is processed when you use Balonca, and why.',
    sections: [
      { h: 'Data controller and contact', body: [who, contact] },
      { h: 'Which data, why, for how long', body: [
        { head: 'Data|Purpose|Legal ground|Kept for'.split('|'), rows: [
          ['Account: your e-mail address and a one-way hash of your password or your Google id, the date you joined, when you were last seen', 'To open your account and recognise you', 'Setting up and performing the contract (KVKK art. 5/2-c)', 'Until you delete your account'],
          ['Words you saved, words you know, texts you added, videos you opened and your settings', 'To run the app and show the same content on all your devices', 'Setting up and performing the contract (KVKK art. 5/2-c)', 'Until you delete them or your account. The content of a deleted word or text is cleared at once; a mark without content (for a deleted word, the word itself) stays for 90 days so your other devices delete it too'],
          ['Translations, meanings, grammar and speech files made from your own texts; new video translations made for you alone', 'So the same sentence is not worked out again each time', 'Setting up and performing the contract (KVKK art. 5/2-c)', 'At most 91 days, or until you delete your account'],
          ['Session record: when the session started and ends, your browser’s description', 'To keep you signed in, and account security', 'Legitimate interest (KVKK art. 5/2-f)', '30 days; an expired record is deleted at most one day later'],
          ['Usage records: sign-up and sign-in times, active minutes, opening a video or text, saving a word (its language), reviewing a card (your grade), your “this meaning is wrong” reports (word, meaning shown, video)', 'To run and improve the service', 'Legitimate interest (KVKK art. 5/2-f)', '180 days'],
          ['Server access log: your IP address, time of the request, address requested, your browser’s description. This log is not linked to your account. The number of tries per IP address is also kept in memory for at most 24 hours', 'Security, finding faults and limiting misuse', 'Legitimate interest (KVKK art. 5/2-f)', 'At most 15 days'],
          ['The record that you read this notice: its version, language and the time', 'To be able to show that you were informed', 'Legitimate interest (KVKK art. 5/2-f)', 'Until you delete your account'],
          ['Backups: a copy of the account database made every night', 'To bring your data back after a fault', 'Legitimate interest (KVKK art. 5/2-f)', 'At most 15 days'],
        ] },
        'Balonca does not ask for data about health, religion, political views or the other special categories listed in KVKK art. 6. Do not put such information, or private information about others, in your texts.',
      ] },
      { h: 'How data is collected', body: ['Through the forms on the site, sign-in with Google and your use of the app, entirely by automatic means.'] },
      { h: 'Who receives it, and why', body: [
        { head: 'Recipient|Purpose|Data sent|Country'.split('|'), rows: [
          ['Keyubu (server provider)', 'Hosting the server that runs the site and the database', 'All data in the table above that is kept on the server', 'Türkiye'],
          ['Google LLC (sign-in with Google)', 'To confirm who you are, only if you choose to sign in with Google', 'Google’s sign-in page opens; Google sees your IP address and that you are signing in to Balonca. Balonca receives only your e-mail and Google id', 'USA'],
          ['Google LLC (YouTube)', 'Playing the video and showing thumbnails; our server fetching the subtitles', 'From your browser: your IP address, browser description and the video you open. From our server: only the video’s id', 'USA'],
          ['Wikimedia Foundation (Wiktionary)', 'Finding the dictionary meaning of a word', 'Only the word asked for; our server asks, and who asked is not passed on', 'USA'],
        ] },
        'For AI translation and word meanings, sentences are sent to an open language model (Ollama) on a separate computer connected to Balonca. Your name, e-mail and account number do not go with them, and the sentences are not sent to an AI company.',
        'If you choose the “device voice” for reading, your browser speaks the sentence. Some browsers send the sentence to their maker’s server to do this; Balonca has no control over that. The Balonca voice is made on our own server.',
        'Your data is not sold and not used for advertising. Lawful requests from authorities are the exception.',
      ] },
      { h: 'Who can see it', body: [{ list: [
        'Video subtitles and their translations are shared by all users. Who asked for them is not shown.',
        'Translations of your own texts appear only in your account.',
        'In the admin panel, the admin can see your e-mail address, when you joined and were last seen, how many words, texts and videos you have, your active minutes, and the “this meaning is wrong” reports you sent. The panel does not show your texts or word list.',
        'The people who maintain the server can technically access the database for maintenance.',
      ] }] },
      { h: 'Downloading and deleting your data', body: [{ list: [
        'To download: Settings → My account → Download my data.',
        'To delete: Settings → My account → Delete my account. Your data is deleted from the server at once and from backups within 15 days. The server access log is also deleted within 15 days.',
        'The copy in this browser is cleared when you delete your account. Copies on your other devices are removed by clearing the browser data there.',
      ] }] },
      { h: 'Your rights (KVKK art. 11)', body: [
        'By applying to the data controller you can:',
        { list: [
          'Learn whether your personal data is processed',
          'Ask for information about it if it is',
          'Learn the purpose of the processing and whether the data is used for that purpose',
          'Know the third parties in Türkiye or abroad to whom it is transferred',
          'Ask for it to be corrected if it is incomplete or wrong',
          'Ask for it to be erased or destroyed under the conditions of KVKK art. 7',
          'Ask that the third parties who received the data be told of the correction, erasure or destruction',
          'Object to a result against you that comes only from analysis by automated systems',
          'Ask for compensation if you suffer damage because the data was processed unlawfully',
        ] },
        contact,
        'You get an answer within 30 days at the latest. If you are not satisfied, you can complain to the Turkish Personal Data Protection Board.',
      ] },
      { h: 'Changes', body: ['When this notice changes, its version and date are updated. After an important change you are told once, after signing in.', 'If the Turkish and English texts differ, the Turkish text applies.'] },
    ],
  },
  cookies: {
    title: 'Cookies and Local Storage',
    lead: 'Balonca has no advertising or tracking cookies. The ones below are only what signing in and running the app need, so you do not see a cookie consent window.',
    sections: [
      { h: 'Cookies', body: [{ head: 'Name|Purpose|Kept for'.split('|'), rows: [
        ['balonca_sid', 'Keeps you signed in', '30 days, or until you sign out'],
        ['balonca_g', 'Checks that a sign-in with Google returns to the browser that started it', '10 minutes; deleted when the sign-in ends'],
      ] }] },
      { h: 'Local storage in your browser', body: [{ head: 'Name|Purpose|Kept for'.split('|'), rows: [
        ['balonca (IndexedDB)', 'This device’s copy of your words, texts, subtitles, recent videos and settings', 'Until you delete your account or clear the browser data; signing out does not delete it'],
        ['balonca.theme', 'The look you chose (light, dark)', 'Until you clear the browser data'],
        ['balonca.locale', 'The interface language you chose', 'Until you clear the browser data'],
        ['balonca.tourOffered, balonca.tourOffered.text', 'Remembers that the tour was offered once', 'Until you clear the browser data'],
        ['balonca.afterLogin (session storage)', 'Takes you to the page you wanted after signing in', 'Until you sign in or close the tab'],
      ] }, 'On a shared computer, also clear the browser’s site data after signing out.'] },
      { h: 'YouTube', body: [
        'Video thumbnails come from i.ytimg.com. When you see a thumbnail on the home page or in the video library, your browser connects to Google and Google sees your IP address.',
        'The player loads only when you open a video: its code comes from youtube.com, the video itself from the privacy-enhanced address youtube-nocookie.com. Google then sees your IP address, browser description and the video you opened; once you play it, Google may store its own records in your browser. [Google’s privacy policy](https://policies.google.com/privacy?hl=en) applies to those.',
      ] },
      { h: 'Deleting them', body: ['You can delete cookies and local storage with your browser’s “clear site data” option. The data in your account is not affected. For details see the [Privacy Notice](#/aydinlatma).'] },
    ],
  },
  terms: {
    title: 'Terms of Use',
    lead: 'Balonca is a free, personal project for learning languages with videos and texts.',
    sections: [
      { h: 'Your account', body: [{ list: [
        'Do not share your password or a password link with anyone.',
        'You can delete your account at any time under Settings → My account.',
        'Accounts that try to break the service or harm others may be closed.',
      ] }] },
      { h: 'Texts you add', body: [{ list: [
        'Add only texts you have the right to use.',
        'Do not add documents with identity or health information, passwords, or private information about someone else.',
        'Your texts are yours. Balonca processes them only to show, read aloud and translate them for you.',
      ] }] },
      { h: 'Videos', body: ['Videos are shown with YouTube’s official player and fall under YouTube’s own terms. Videos are not downloaded. Respect the rights of their creators.'] },
      { h: 'Translations and meanings', body: ['Translations are made by AI and can contain mistakes. Do not rely on them for official, legal or medical matters.'] },
      { h: 'Availability', body: ['Balonca does not promise to work without interruption; features may change and the service may stop. Download a backup of important data from Settings → Data. This does not limit the rights the law gives you.'] },
      { h: 'Contact', body: [CONTROLLER.email ? `Questions: [${CONTROLLER.email}](mailto:${CONTROLLER.email}).` : `Report problems on the [issue page on GitHub](${CONTACT_URL}). The page is public; do not write personal details there.`, 'The [Privacy Notice](#/aydinlatma) applies to your personal data.'] },
    ],
  },
};
