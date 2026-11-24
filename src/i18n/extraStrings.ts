import type { SupportedLanguage } from './translations';

export interface ExtraStrings {
  scannerConversion: {
    tryNowBtn: string;
    trustLine: string;
    shareBtn: string;
    shareCopied: string;
    feedbackQuestion: string;
    helpfulYes: string;
    helpfulNo: string;
    feedbackThanks: string;
    photoPrivacyNote: string;
  };
  cookieBanner: {
    title: string;
    description: string;
    acceptAll: string;
    essentialOnly: string;
    learnMore: string;
  };
  footer: {
    newsletterTitle: string;
    newsletterHint: string;
    emailPlaceholder: string;
    subscribeBtn: string;
    subscribedMsg: string;
    guidesLink: string;
    privacyLink: string;
    termsLink: string;
    cookiesLink: string;
    sitemapLink: string;
    tagline: string;
  };
  legal: {
    closeBtn: string;
    privacyTitle: string;
    privacyUpdated: string;
    privacyPoints: { heading: string; body: string }[];
    termsTitle: string;
    termsUpdated: string;
    termsPoints: { heading: string; body: string }[];
  };
  guides: {
    sectionTitle: string;
    sectionSubtitle: string;
    openGuidesBtn: string;
    readTimeLabel: string;
    cards: {
      title: string;
      summary: string;
      steps: string[];
      imageUrl: string;
      alt: string;
      metric: string;
    }[];
    storiesHeading: string;
    stories: {
      quote: string;
      person: string;
      outcome: string;
    }[];
  };
}

export const EXTRA_STRINGS: Record<SupportedLanguage, ExtraStrings> = {
  en: {
    scannerConversion: {
      tryNowBtn: 'Try Now — Upload Photo',
      trustLine: '6 Languages · Voice Readout · Photo Location Stripped · Live FDA Recall Check',
      shareBtn: 'Share Result',
      shareCopied: 'Result copied!',
      feedbackQuestion: 'Was this check helpful?',
      helpfulYes: 'Yes',
      helpfulNo: 'Not sure',
      feedbackThanks: 'Thank you for your feedback!',
      photoPrivacyNote: 'Photos are anonymized before upload (GPS & camera info removed).',
    },
    cookieBanner: {
      title: 'Your Privacy & Cookies',
      description:
        'We use essential storage to remember your language and saved foods. Analytics helps us see which tools help families most.',
      acceptAll: 'Accept All',
      essentialOnly: 'Essential Only',
      learnMore: 'Privacy Policy',
    },
    footer: {
      newsletterTitle: 'Weekly Kitchen Freshness Tips',
      newsletterHint: 'Get 1 simple tip each week to keep food fresh longer and save money.',
      emailPlaceholder: 'Enter your email...',
      subscribeBtn: 'Get Tips',
      subscribedMsg: 'You are signed up for weekly tips!',
      guidesLink: 'How-To Guides',
      privacyLink: 'Privacy Policy',
      termsLink: 'Terms of Use',
      cookiesLink: 'Cookie Settings',
      sitemapLink: 'Sitemap',
      tagline: 'Food Quality Identifier — Simple, safe kitchen checks for everyone.',
    },
    legal: {
      closeBtn: 'Close',
      privacyTitle: 'Privacy Policy (Plain Language)',
      privacyUpdated: 'Updated November 2026',
      privacyPoints: [
        {
          heading: '1. Your Photos Are Anonymized',
          body: 'Before a photo is checked, your browser re-saves it to remove hidden GPS location, phone model, and camera details. We never sell your photos or use them for ads.',
        },
        {
          heading: '2. Local Storage & Optional Sign-In',
          body: 'Without signing in, your saved food list and language stay only on your own device. If you choose Google Sign-In, your saved foods sync privately to your account.',
        },
        {
          heading: '3. Cookies & Analytics',
          body: 'Analytics cookies stay off unless you click Accept All in the cookie banner. You can change your choice anytime using Cookie Settings in the footer.',
        },
      ],
      termsTitle: 'Terms of Use (Plain Language)',
      termsUpdated: 'Updated November 2026',
      termsPoints: [
        {
          heading: '1. Helpful Kitchen Guidance',
          body: 'Food Quality Identifier helps spot visual freshness, browning, and mold signs. It is a helpful guide and does not replace your own smell, taste, or official health advice.',
        },
        {
          heading: '2. When in Doubt, Throw It Out',
          body: 'Always throw away food with visible mold, bad smell, or active recalls—especially for children, pregnant people, older adults, or anyone with weak immunity.',
        },
        {
          heading: '3. Fair Use',
          body: 'Please use the camera, voice helper, and recall checks responsibly. Automated scraping or abusive traffic is rate-limited to keep the service fast for everyone.',
        },
      ],
    },
    guides: {
      sectionTitle: 'Easy Food Safety Guides & Stories',
      sectionSubtitle: 'Step-by-step kitchen guides anyone can follow to stop mold early and waste less food.',
      openGuidesBtn: 'Read Guides',
      readTimeLabel: '2 min guide',
      cards: [
        {
          title: 'How to Keep Berries Mold-Free 2x Longer',
          summary: 'Moisture trapped inside plastic berry boxes grows fuzzy mold fast. Keep berries dry until the minute you eat them.',
          steps: [
            'Check the bottom of the box for any squished or soft berries and remove them right away.',
            'Line a clean bowl or box with a dry paper towel before placing the berries back inside.',
            'Rinse berries in cool water only right before eating.',
          ],
          imageUrl: '/src/assets/images/sample_aging_strawberries_1795155816532.jpg',
          alt: 'Strawberries inside a container showing how to spot soft spots early',
          metric: 'Up to +3 extra fresh days in the fridge',
        },
        {
          title: 'Cut Avocado Ripeness & Fridge Trick',
          summary: 'Air turns cut avocado brown quickly. A drop of lemon and tight wrapping keeps the bright green inside fresh.',
          steps: [
            'Leave whole hard avocados on the counter until they feel gently soft when held.',
            'Once cut, brush a few drops of lemon or lime juice across the green surface.',
            'Press plastic wrap or a lid tightly against the green part and refrigerate.',
          ],
          imageUrl: '/src/assets/images/sample_fresh_avocado_1795155816625.jpg',
          alt: 'Fresh green avocado halves ready for safe storage',
          metric: '4–5 fresh days after cutting',
        },
        {
          title: 'Why You Should Never Cut Mold Off Bread',
          summary: 'Soft bread has tiny air pockets where invisible mold roots spread deep underneath a small green spot.',
          steps: [
            'If you see even one green, blue, or white fuzzy spot on sliced bread, do not toast or trim it.',
            'Put the whole loaf inside a sealed bag before throwing it away so mold dust does not spread.',
            'Store extra bread slices in the freezer and toast straight from frozen.',
          ],
          imageUrl: '/src/assets/images/sample_spoiled_sourdough_1795155816826.jpg',
          alt: 'Sliced bread showing green mold warning example',
          metric: 'Prevents hidden stomach sickness',
        },
      ],
      storiesHeading: 'How Families Use This Every Day',
      stories: [
        {
          quote: 'Being able to switch to Gujarati and tap Listen helped my mother check fruits in the fridge on her own.',
          person: 'Neha Patel — Home Cook, Ahmedabad',
          outcome: 'Saved ~$22/week on wasted produce over 2 months',
        },
        {
          quote: 'Cooking Eat-Soon strawberries and spinach into quick smoothies cut our weekly kitchen bin waste in half.',
          person: 'David Morales — Father of Three, Austin',
          outcome: '50% less spoiled groceries per month',
        },
      ],
    },
  },
  hi: {
    scannerConversion: {
      tryNowBtn: 'अभी जांचें — फोटो डालें',
      trustLine: '6 भाषाएं · आवाज़ सहायता · फोटो लोकेशन हटाई जाती है · ताज़ा FDA सुरक्षा जांच',
      shareBtn: 'नतीजा भेजें',
      shareCopied: 'कॉपी हो गया!',
      feedbackQuestion: 'क्या यह जानकारी काम आई?',
      helpfulYes: 'हाँ',
      helpfulNo: 'ठीक-ठाक',
      feedbackThanks: 'आपकी राय के लिए धन्यवाद!',
      photoPrivacyNote: 'फोटो अपलोड करने से पहले लोकेशन और फोन की जानकारी हटा दी जाती है।',
    },
    cookieBanner: {
      title: 'आपकी गोपनीयता और कुकीज़',
      description: 'आपकी चुनी भाषा और सेव किया खाना याद रखने के लिए हम ज़रूरी स्टोरेज इस्तेमाल करते हैं।',
      acceptAll: 'सभी स्वीकार करें',
      essentialOnly: 'सिर्फ़ ज़रूरी',
      learnMore: 'प्राइवेसी नियम',
    },
    footer: {
      newsletterTitle: 'हफ़्ते की आसान रसोई टिप्स',
      newsletterHint: 'हर हफ़्ते खाना ताज़ा रखने और पैसे बचाने का 1 आसान तरीका पाएं।',
      emailPlaceholder: 'अपना ईमेल लिखें...',
      subscribeBtn: 'टिप्स पाएं',
      subscribedMsg: 'आप साप्ताहिक टिप्स के लिए जुड़ गए हैं!',
      guidesLink: 'आसान गाइड',
      privacyLink: 'प्राइवेसी नीति',
      termsLink: 'उपयोग की शर्तें',
      cookiesLink: 'कुकी सेटिंग्स',
      sitemapLink: 'साइटमैप',
      tagline: 'Food Quality Identifier — सबके लिए आसान और सुरक्षित खाना जांच।',
    },
    legal: {
      closeBtn: 'बंद करें',
      privacyTitle: 'प्राइवेसी नीति (सरल भाषा में)',
      privacyUpdated: 'नवंबर 2026 अपडेट',
      privacyPoints: [
        {
          heading: '1. आपकी फोटो सुरक्षित रहती है',
          body: 'जांच से पहले आपका ब्राउज़र फोटो से लोकेशन और कैमरे की छुपी जानकारी हटा देता है। हम फोटो बेचते नहीं हैं।',
        },
        {
          heading: '2. बिना साइन-इन या साइन-इन के साथ',
          body: 'बिना लॉगिन के आपका डेटा आपके ही फोन/कंप्यूटर में रहता है। गूगल साइन-इन करने पर आपका डेटा आपके खाते में सेव होता है।',
        },
        {
          heading: '3. कुकीज़ आपकी मर्ज़ी से',
          body: 'एनालिटिक्स कुकीज़ तब तक बंद रहती हैं जब तक आप "सभी स्वीकार करें" न दबाएं।',
        },
      ],
      termsTitle: 'उपयोग की शर्तें (सरल भाषा में)',
      termsUpdated: 'नवंबर 2026 अपडेट',
      termsPoints: [
        {
          heading: '1. रसोई में मदद के लिए',
          body: 'यह ऐप देखकर ताज़गी और फफूंदी पहचानने में मदद करता है। खाने से पहले अपनी सूझबूझ और गंध का भी ध्यान रखें।',
        },
        {
          heading: '2. शक हो तो न खाएं',
          body: 'फफूंदी, बदबू या रिकॉल वाले खाने को हमेशा फेंक दें — खासकर बच्चों और बुजुर्गों के लिए।',
        },
        {
          heading: '3. सही इस्तेमाल',
          body: 'कैमरा और आवाज़ फीचर का सामान्य उपयोग करें ताकि ऐप सभी के लिए तेज़ चले।',
        },
      ],
    },
    guides: {
      sectionTitle: 'खाना ताज़ा रखने की आसान गाइड',
      sectionSubtitle: 'फफूंदी रोकने और राशन बचाने के सरल घरेलू तरीके।',
      openGuidesBtn: 'गाइड पढ़ें',
      readTimeLabel: '2 मिनट गाइड',
      cards: [
        {
          title: 'बेरीज़ को फफूंदी से कैसे बचाएं',
          summary: 'प्लास्टिक डिब्बे में नमी जमा होने से स्ट्रॉबेरी जल्दी खराब होती है। खाने से ठीक पहले ही धोएं।',
          steps: [
            'डिब्बे में दबी या नरम बेरी तुरंत अलग निकाल दें।',
            'डिब्बे में सूखा कागज़ बिछाकर फ्रिज में रखें।',
            'खाने से ठीक पहले ठंडे पानी से धोएं।',
          ],
          imageUrl: '/src/assets/images/sample_aging_strawberries_1795155816532.jpg',
          alt: 'स्ट्रॉबेरी को ताज़ा रखने का उदाहरण',
          metric: 'फ्रिज में 3 दिन ज़्यादा ताज़ा',
        },
        {
          title: 'कटा हुआ एवोकाडो काला न पड़े',
          summary: 'हवा लगने से एवोकाडो भूरा पड़ जाता है। थोड़ा नींबू लगाकर ढकने से हरा रहता है।',
          steps: [
            'कच्चा एवोकाडो बाहर रखें जब तक हल्का नरम न हो जाए।',
            'काटने के बाद हरे हिस्से पर कुछ बूंद नींबू रस लगाएं।',
            'कसकर ढकें और फ्रिज में रखें।',
          ],
          imageUrl: '/src/assets/images/sample_fresh_avocado_1795155816625.jpg',
          alt: 'ताज़ा कटा एवोकाडो',
          metric: 'काटने के बाद 4–5 दिन ताज़ा',
        },
        {
          title: 'ब्रेड से फफूंदी काटकर न खाएं',
          summary: 'नरम ब्रेड में फफूंदी की जड़ें अंदर तक फैल जाती हैं।',
          steps: [
            'अगर ब्रेड पर एक भी हरा या सफेद दाग दिखे तो उसे सेक कर भी न खाएं।',
            'पूरी ब्रेड थैली में बंद करके फेंक दें।',
            'ज़्यादा ब्रेड को फ्रीज़र में रखें।',
          ],
          imageUrl: '/src/assets/images/sample_spoiled_sourdough_1795155816826.jpg',
          alt: 'फफूंदी लगी ब्रेड से बचाव गाइड',
          metric: 'पेट की बीमारी से बचाव',
        },
      ],
      storiesHeading: 'लोग इसे रोज़ कैसे इस्तेमाल करते हैं',
      stories: [
        {
          quote: 'अपनी भाषा चुनकर "सुनें" दबाने से घर के बुजुर्ग भी आसानी से फल-सब्ज़ी जांच पाते हैं।',
          person: 'नेहा पटेल — गृहिणी',
          outcome: 'हर महीने खराब होने वाला खाना आधा हुआ',
        },
        {
          quote: 'जल्दी खराब होने वाली चीज़ों से तुरंत आसान डिश बनाने से हमारे घर के पैसे बचे।',
          person: 'डेविड मोरालेस — परिवार',
          outcome: 'हफ़्ते में खाने की बर्बादी 50% कम हुई',
        },
      ],
    },
  },
  gu: {
    scannerConversion: {
      tryNowBtn: 'હમણાં તપાસો — ફોટો મૂકો',
      trustLine: '6 ભાષાઓ · બોલીને અને સાંભળીને મદદ · ફોટો લોકેશન દૂર થાય છે · તાજી સુરક્ષા તપાસ',
      shareBtn: 'પરિણામ મોકલો',
      shareCopied: 'કોપી થયું!',
      feedbackQuestion: 'શું આ માહિતી ઉપયોગી હતી?',
      helpfulYes: 'હા',
      helpfulNo: 'બરાબર',
      feedbackThanks: 'તમારા પ્રતિભાવ બદલ આભાર!',
      photoPrivacyNote: 'ફોટો તપાસતા પહેલા તેમાંથી લોકેશન અને ફોનની માહિતી દૂર કરવામાં આવે છે.',
    },
    cookieBanner: {
      title: 'તમારી પ્રાઇવસી અને કુકીઝ',
      description: 'તમારી ભાષા અને સેવ કરેલો ખોરાક યાદ રાખવા માટે અમે જરૂરી સ્ટોરેજ વાપરીએ છીએ.',
      acceptAll: 'બધું સ્વીકારો',
      essentialOnly: 'ફક્ત જરૂરી',
      learnMore: 'પ્રાઇવસી નિયમો',
    },
    footer: {
      newsletterTitle: 'અઠવાડિયાની સરળ રસોડા ટિપ્સ',
      newsletterHint: 'દર અઠવાડિયે ખોરાક તાજો રાખવાની 1 સરળ રીત મેળવો.',
      emailPlaceholder: 'તમારું ઈમેલ લખો...',
      subscribeBtn: 'ટિપ્સ મેળવો',
      subscribedMsg: 'તમે સાપ્તાહિક ટિપ્સ માટે જોડાઈ ગયા છો!',
      guidesLink: 'સરળ ગાઇડ',
      privacyLink: 'પ્રાઇવસી નીતિ',
      termsLink: 'ઉપયોગની શરતો',
      cookiesLink: 'કુકી સેટિંગ્સ',
      sitemapLink: 'સાઇટમેપ',
      tagline: 'Food Quality Identifier — દરેક માટે સરળ અને સલામત ખોરાક તપાસ.',
    },
    legal: {
      closeBtn: 'બંધ કરો',
      privacyTitle: 'પ્રાઇવસી નીતિ (સરળ ભાષામાં)',
      privacyUpdated: 'નવેમ્બર 2026 અપડેટ',
      privacyPoints: [
        {
          heading: '1. તમારા ફોટો સુરક્ષિત રહે છે',
          body: 'તપાસ પહેલાં તમારું બ્રાઉઝર ફોટોમાંથી લોકેશન અને કેમેરાની છુપી વિગત દૂર કરે છે.',
        },
        {
          heading: '2. તમારી પસંદગીનું સ્ટોરેજ',
          body: 'સાઇન ઇન વગર ડેટા તમારા ફોનમાં રહે છે. ગૂગલ સાઇન ઇન કરવાથી તમારા ખાતામાં સેવ થાય છે.',
        },
        {
          heading: '3. કુકીઝ નિયંત્રણ',
          body: 'તમે "બધું સ્વીકારો" દબાવો ત્યારે જ એનાલિટિક્સ ચાલુ થાય છે.',
        },
      ],
      termsTitle: 'ઉપયોગની શરતો (સરળ ભાષામાં)',
      termsUpdated: 'નવેમ્બર 2026 અપડેટ',
      termsPoints: [
        {
          heading: '1. રસોડામાં મદદ માટે',
          body: 'આ એપ ફોટો જોઈને તાજગી અને ફૂગ ઓળખવામાં મદદ કરે છે. ખાતા પહેલાં ગંધ અને સ્વાદ પણ તપાસો.',
        },
        {
          heading: '2. શંકા હોય તો ફેંકી દો',
          body: 'ફૂગ કે ખરાબ વાસ આવતો ખોરાક ક્યારેય ખાશો નહીં.',
        },
        {
          heading: '3. યોગ્ય ઉપયોગ',
          body: 'બધા લોકો સરળતાથી વાપરી શકે તે માટે સેવાનો યોગ્ય ઉપયોગ કરો.',
        },
      ],
    },
    guides: {
      sectionTitle: 'ખોરાક સાચવવાની સરળ ગાઇડ',
      sectionSubtitle: 'ફૂગ અટકાવવા અને પૈસા બચાવવાની સરળ રીતો.',
      openGuidesBtn: 'ગાઇડ વાંચો',
      readTimeLabel: '2 મિનિટ ગાઇડ',
      cards: [
        {
          title: 'સ્ટ્રોબેરીને ફૂગથી કેવી રીતે બચાવવી',
          summary: 'બોક્સમાં ભેજ રહેવાથી બેરી જલ્દી બગડે છે. ખાવાના સમયે જ ધોવો.',
          steps: [
            'નરમ કે દબાયેલી સ્ટ્રોબેરી તરત કાઢી લો.',
            'બોક્સમાં નીચે કોરો કાગળ મૂકીને ફ્રિજમાં મૂકો.',
            'ખાતા પહેલાં જ ચોખ્ખા પાણીથી ધોવો.',
          ],
          imageUrl: '/src/assets/images/sample_aging_strawberries_1795155816532.jpg',
          alt: 'સ્ટ્રોબેરી સાચવવાની રીત',
          metric: 'ફ્રિજમાં 3 દિવસ વધુ તાજું',
        },
        {
          title: 'કાપેલું એવોકાડો કાળું ન પડે તે માટે',
          summary: 'હવા લાગવાથી એવોકાડો ભૂરો પડે છે. થોડો લીંબુ રસ લગાવવાથી તાજું રહે છે.',
          steps: [
            'કાચું એવોકાડો બહાર મૂકી રાખો.',
            'કાપ્યા પછી લીલા ભાગ પર થોડો લીંબુ રસ લગાવો.',
            'સારી રીતે ઢાંકીને ફ્રિજમાં મૂકો.',
          ],
          imageUrl: '/src/assets/images/sample_fresh_avocado_1795155816625.jpg',
          alt: 'તાજું એવોકાડો',
          metric: '4–5 દિવસ તાજું રહે છે',
        },
        {
          title: 'બ્રેડ પરની ફૂગ કાપીને ન ખાઓ',
          summary: 'નરમ બ્રેડમાં ફૂગના મૂળ અંદર સુધી હોય છે.',
          steps: [
            'જો સહેજ પણ લીલી કે સફેદ ફૂગ દેખાય તો બ્રેડ ન ખાઓ.',
            'આખી બ્રેડ કોથળીમાં બંધ કરીને ફેંકી દો.',
            'વધારાની બ્રેડ ફ્રીઝરમાં રાખો.',
          ],
          imageUrl: '/src/assets/images/sample_spoiled_sourdough_1795155816826.jpg',
          alt: 'ફૂગ વાળી બ્રેડથી સાવચેતી',
          metric: 'પેટની તકલીફથી બચાવ',
        },
      ],
      storiesHeading: 'લોકો રોજ કેવી રીતે વાપરે છે',
      stories: [
        {
          quote: 'ગુજરાતીમાં વાંચી અને સાંભળી શકવાથી ઘરના વડીલો પણ જાતે શાકભાજી તપાસી શકે છે.',
          person: 'નેહા પટેલ — ગૃહિણી',
          outcome: 'બગડતો ખોરાક અડધો થઈ ગયો',
        },
        {
          quote: 'જલ્દી બગડે તેવા ફળોની સરળ રેસીપી તરત મળી જવાથી ઘણા પૈસા બચે છે.',
          person: 'ડેવિડ મોરાલેસ — પરિવાર',
          outcome: 'અઠવાડિયે 50% ઓછો બગાડ',
        },
      ],
    },
  },
  es: {
    scannerConversion: {
      tryNowBtn: 'Probar Ahora — Subir Foto',
      trustLine: '6 Idiomas · Lectura por Voz · Fotos Anonimizadas · Revisión FDA en Vivo',
      shareBtn: 'Compartir',
      shareCopied: '¡Copiado!',
      feedbackQuestion: '¿Te ayudó esta revisión?',
      helpfulYes: 'Sí',
      helpfulNo: 'No mucho',
      feedbackThanks: '¡Gracias por tu opinión!',
      photoPrivacyNote: 'Se borra la ubicación GPS y datos de cámara antes de revisar la foto.',
    },
    cookieBanner: {
      title: 'Privacidad y Cookies',
      description: 'Usamos almacenamiento básico para recordar tu idioma y comida guardada.',
      acceptAll: 'Aceptar Todo',
      essentialOnly: 'Solo Esenciales',
      learnMore: 'Política de Privacidad',
    },
    footer: {
      newsletterTitle: 'Consejos Semanales de Cocina',
      newsletterHint: 'Recibe 1 consejo fácil cada semana para que la comida dure más.',
      emailPlaceholder: 'Tu correo electrónico...',
      subscribeBtn: 'Suscribirse',
      subscribedMsg: '¡Te suscribiste a los consejos semanales!',
      guidesLink: 'Guías Fáciles',
      privacyLink: 'Privacidad',
      termsLink: 'Términos de Uso',
      cookiesLink: 'Cookies',
      sitemapLink: 'Mapa del Sitio',
      tagline: 'Food Quality Identifier — Revisiones simples y seguras para todos.',
    },
    legal: {
      closeBtn: 'Cerrar',
      privacyTitle: 'Política de Privacidad (En Palabras Simples)',
      privacyUpdated: 'Actualizado Noviembre 2026',
      privacyPoints: [
        {
          heading: '1. Fotos Anonimizadas',
          body: 'Tu navegador vuelve a guardar la foto antes de enviarla para quitar GPS y datos del teléfono.',
        },
        {
          heading: '2. Tu Lista Es Tuya',
          body: 'Sin iniciar sesión, todo queda solo en tu dispositivo. Con Google, se guarda en tu cuenta privada.',
        },
        {
          heading: '3. Cookies Opcionales',
          body: 'Las estadísticas solo se activan si eliges Aceptar Todo.',
        },
      ],
      termsTitle: 'Términos de Uso',
      termsUpdated: 'Actualizado Noviembre 2026',
      termsPoints: [
        {
          heading: '1. Guía Visual de Cocina',
          body: 'Esta app ayuda a detectar señales visuales de frescura y moho, pero confía también en el olor y el sentido común.',
        },
        {
          heading: '2. Si Tienes Dudas, Tíralo',
          body: 'Tira siempre alimentos con moho visible, mal olor o alertas sanitarias activas.',
        },
        {
          heading: '3. Uso Justo',
          body: 'Las consultas tienen límites de velocidad para proteger el servicio para todos.',
        },
      ],
    },
    guides: {
      sectionTitle: 'Guías Prácticas de Seguridad',
      sectionSubtitle: 'Pasos simples para evitar el moho y ahorrar dinero en comida.',
      openGuidesBtn: 'Ver Guías',
      readTimeLabel: 'Guía 2 min',
      cards: [
        {
          title: 'Mantén Fresas Sin Moho por Más Tiempo',
          summary: 'La humedad atrapada crea moho rápido. Lávalas justo antes de comer.',
          steps: [
            'Saca de inmediato las fresas blandas o aplastadas.',
            'Pon un papel seco en la caja dentro de la nevera.',
            'Lava solo las que vas a comer en el momento.',
          ],
          imageUrl: '/src/assets/images/sample_aging_strawberries_1795155816532.jpg',
          alt: 'Guía de conservación de fresas',
          metric: 'Hasta 3 días más en la nevera',
        },
        {
          title: 'Evita que el Aguacate Cortado se Ponga Marrón',
          summary: 'Unas gotas de limón y buen cierre protegen el color verde.',
          steps: [
            'Deja madurar el aguacate entero fuera de la nevera.',
            'Unta unas gotas de limón en la parte verde cortada.',
            'Tápalo bien pegado y guárdalo en frío.',
          ],
          imageUrl: '/src/assets/images/sample_fresh_avocado_1795155816625.jpg',
          alt: 'Aguacate fresco cortado',
          metric: '4–5 días fresco después de cortar',
        },
        {
          title: 'Nunca Cortes Solo el Moho del Pan',
          summary: 'En pan suave las raíces del moho entran profundo aunque no se vean.',
          steps: [
            'Si ves manchas verdes o blancas, no lo tuestes ni lo cortes.',
            'Guarda todo el pan en una bolsa cerrada y tíralo.',
            'Congela el pan extra para que dure semanas.',
          ],
          imageUrl: '/src/assets/images/sample_spoiled_sourdough_1795155816826.jpg',
          alt: 'Ejemplo de moho en pan',
          metric: 'Evita malestares estomacales',
        },
      ],
      storiesHeading: 'Historias Reales en Cocina',
      stories: [
        {
          quote: 'Poder cambiar el idioma y pulsar Escuchar ayudó a mi madre a revisar frutas sola.',
          person: 'Neha Patel — Cocinera en casa',
          outcome: 'Ahorro semanal constante en frutas y verduras',
        },
        {
          quote: 'Usar recetas rápidas con las frutas maduras redujo a la mitad nuestra basura.',
          person: 'David Morales — Padre de familia',
          outcome: '50% menos desperdicio al mes',
        },
      ],
    },
  },
  fr: {
    scannerConversion: {
      tryNowBtn: 'Essayer — Envoyer Photo',
      trustLine: '6 Langues · Lecture Vocale · Photos Anonymisées · Rappels FDA en Direct',
      shareBtn: 'Partager',
      shareCopied: 'Copié !',
      feedbackQuestion: 'Cette aide a-t-elle été utile ?',
      helpfulYes: 'Oui',
      helpfulNo: 'Pas sûr',
      feedbackThanks: 'Merci pour votre avis !',
      photoPrivacyNote: 'Les données GPS et caméra sont retirées avant envoi.',
    },
    cookieBanner: {
      title: 'Confidentialité et Cookies',
      description: 'Nous gardons votre langue et vos aliments localement. Les statistiques restent optionnelles.',
      acceptAll: 'Tout Accepter',
      essentialOnly: 'Essentiel Seulement',
      learnMore: 'Confidentialité',
    },
    footer: {
      newsletterTitle: 'Astuces Fraîcheur Chaque Semaine',
      newsletterHint: 'Recevez 1 conseil simple par semaine pour garder vos aliments frais.',
      emailPlaceholder: 'Votre email...',
      subscribeBtn: "S'inscrire",
      subscribedMsg: 'Inscription confirmée !',
      guidesLink: 'Guides Simples',
      privacyLink: 'Confidentialité',
      termsLink: "Conditions d'Utilisation",
      cookiesLink: 'Cookies',
      sitemapLink: 'Plan du Site',
      tagline: 'Food Quality Identifier — Vérifications alimentaires simples pour tous.',
    },
    legal: {
      closeBtn: 'Fermer',
      privacyTitle: 'Politique de Confidentialité',
      privacyUpdated: 'Mise à jour Novembre 2026',
      privacyPoints: [
        {
          heading: '1. Photos Anonymisées',
          body: 'Votre navigateur retire automatiquement le GPS et les données de caméra avant analyse.',
        },
        {
          heading: '2. Vos Données Restent Privées',
          body: 'Sans connexion, tout reste sur votre appareil. Avec Google, la liste se synchronise dans votre compte.',
        },
        {
          heading: '3. Contrôle des Cookies',
          body: 'Les statistiques ne sont activées que si vous cliquez sur Tout Accepter.',
        },
      ],
      termsTitle: "Conditions d'Utilisation",
      termsUpdated: 'Mise à jour Novembre 2026',
      termsPoints: [
        {
          heading: '1. Guide Visuel Pratique',
          body: "Cet outil repère l'aspect visuel et les taches, mais vérifiez toujours l'odeur avant de manger.",
        },
        {
          heading: '2. En Cas de Doute, Jetez',
          body: 'Jetez toujours les aliments moisis ou concernés par un rappel sanitaire.',
        },
        {
          heading: '3. Usage Normal',
          body: "Les requêtes sont limitées pour garantir un accès fluide à tout le monde.",
        },
      ],
    },
    guides: {
      sectionTitle: 'Guides Simples Anti-Gaspillage',
      sectionSubtitle: 'Conseils faciles pour garder vos aliments sains et économiser.',
      openGuidesBtn: 'Lire les Guides',
      readTimeLabel: 'Guide 2 min',
      cards: [
        {
          title: 'Garder les Baies Sans Moisissure',
          summary: "L'humidité fait moisir les fraises vite. Lavez-les seulement au dernier moment.",
          steps: [
            'Retirez tout fruit mou ou écrasé dès le retour des courses.',
            'Ajoutez un essuie-tout sec dans la boîte au frigo.',
            'Rincez juste avant de déguster.',
          ],
          imageUrl: '/src/assets/images/sample_aging_strawberries_1795155816532.jpg',
          alt: 'Fraises fraîches au frigo',
          metric: "Jusqu'à 3 jours de fraîcheur en plus",
        },
        {
          title: 'Garder un Avocat Coupé Bien Vert',
          summary: 'Quelques gouttes de citron protègent la chair verte au frigo.',
          steps: [
            "Laissez mûrir l'avocat entier à température ambiante.",
            'Mettez un peu de jus de citron sur la moitié coupée.',
            'Couvrez bien et rangez au réfrigérateur.',
          ],
          imageUrl: '/src/assets/images/sample_fresh_avocado_1795155816625.jpg',
          alt: 'Avocat vert frais',
          metric: '4–5 jours frais après coupe',
        },
        {
          title: 'Ne Jamais Couper la Moisissure du Pain',
          summary: 'Dans le pain mou, la moisissure pénètre profondément à l’intérieur.',
          steps: [
            'Dès qu’une tache verte ou blanche apparaît, ne mangez pas le pain.',
            'Fermez le sac avant de le jeter à la poubelle.',
            'Congelez les tranches en trop.',
          ],
          imageUrl: '/src/assets/images/sample_spoiled_sourdough_1795155816826.jpg',
          alt: 'Exemple de pain moisi',
          metric: 'Protège toute la famille',
        },
      ],
      storiesHeading: 'Témoignages du Quotidien',
      stories: [
        {
          quote: 'Pouvoir écouter les conseils dans ma langue aide toute la famille en cuisine.',
          person: 'Neha Patel — Cuisinière',
          outcome: 'Moins de fruits gaspillés chaque semaine',
        },
        {
          quote: 'Cuisiner les aliments urgents avec les recettes simples a réduit nos déchets de moitié.',
          person: 'David Morales — Papa',
          outcome: '50% de gaspillage en moins par mois',
        },
      ],
    },
  },
  ar: {
    scannerConversion: {
      tryNowBtn: 'جرّب الآن — أضف صورة',
      trustLine: '6 لغات · قراءة صوتية · إخفاء موقع الصورة · فحص سحب الطعام المباشر',
      shareBtn: 'مشاركة النتيجة',
      shareCopied: 'تم النسخ!',
      feedbackQuestion: 'هل كانت هذه النتيجة مفيدة؟',
      helpfulYes: 'نعم',
      helpfulNo: 'ليس كثيراً',
      feedbackThanks: 'شكراً لرأيك!',
      photoPrivacyNote: 'تتم إزالة بيانات الموقع والكاميرا من الصورة تلقائياً قبل الفحص.',
    },
    cookieBanner: {
      title: 'الخصوصية وملفات الارتباط',
      description: 'نستخدم تخزيناً أساسياً لحفظ لغتك وطعامك. الإحصاءات اختيارية تماماً.',
      acceptAll: 'قبول الكل',
      essentialOnly: 'الأساسي فقط',
      learnMore: 'سياسة الخصوصية',
    },
    footer: {
      newsletterTitle: 'نصائح أسبوعية لحفظ الطعام',
      newsletterHint: 'احصل على نصيحة بسيطة كل أسبوع للحفاظ على طعامك طازجاً وتوفير المال.',
      emailPlaceholder: 'أدخل بريدك الإلكتروني...',
      subscribeBtn: 'اشترك',
      subscribedMsg: 'تم الاشتراك في النصائح الأسبوعية!',
      guidesLink: 'أدلة السلامة',
      privacyLink: 'الخصوصية',
      termsLink: 'شروط الاستخدام',
      cookiesLink: 'إعدادات الكوكيز',
      sitemapLink: 'خريطة الموقع',
      tagline: 'Food Quality Identifier — فحص بسيط وآمن للطعام للجميع.',
    },
    legal: {
      closeBtn: 'إغلاق',
      privacyTitle: 'سياسة الخصوصية (بلغة بسيطة)',
      privacyUpdated: 'تحديث نوفمبر 2026',
      privacyPoints: [
        {
          heading: '1. إزالة بيانات الصورة تلقائياً',
          body: 'يقوم متصفحك بإعادة حفظ الصورة لإزالة الموقع الجغرافي ونوع الهاتف قبل الفحص.',
        },
        {
          heading: '2. بياناتك تبقى خاصة بك',
          body: 'بدون تسجيل دخول تبقى القائمة على جهازك فقط. عند تسجيل الدخول بحساب جوجل تُحفظ في حسابك.',
        },
        {
          heading: '3. خيارات الكوكيز',
          body: 'تبقى الإحصاءات متوقفة ما لم تضغط على قبول الكل.',
        },
      ],
      termsTitle: 'شروط الاستخدام',
      termsUpdated: 'تحديث نوفمبر 2026',
      termsPoints: [
        {
          heading: '1. إرشاد منزلي مساعد',
          body: 'يساعد التطبيق في فحص المظهر والعفن، لكن اعتمد دائماً على الرائحة والحذر الشخصي أيضاً.',
        },
        {
          heading: '2. عند الشك تخلص منه',
          body: 'ارمِ أي طعام عليه عفن ظاهر أو رائحة سيئة أو تحذير سحب رسمي فوراً.',
        },
        {
          heading: '3. الاستخدام العادل',
          body: 'يتم تنظيم الطلبات لحماية سرعة الخدمة لجميع المستخدمين.',
        },
      ],
    },
    guides: {
      sectionTitle: 'أدلة سهلة لسلامة الطعام',
      sectionSubtitle: 'خطوات يومية بسيطة لمنع العفن وتقليل هدر الطعام.',
      openGuidesBtn: 'اقرأ الأدلة',
      readTimeLabel: 'دقيقتان',
      cards: [
        {
          title: 'حفظ الفراولة بدون عفن لمدة أطول',
          summary: 'الرطوبة داخل العلبة تسرّع العفن. اغسلها قبل الأكل مباشرة فقط.',
          steps: [
            'أزل الحبات الطرية أو المهروسة فوراً.',
            'ضع منديلاً ورقياً جافاً أسفل العلبة في الثلاجة.',
            'اغسلها بالماء البارد قبل الأكل مباشرة.',
          ],
          imageUrl: '/src/assets/images/sample_aging_strawberries_1795155816532.jpg',
          alt: 'حفظ الفراولة في الثلاجة',
          metric: 'تبقى طازجة حتى 3 أيام إضافية',
        },
        {
          title: 'منع اسمرار الأفوكادو بعد التقطيع',
          summary: 'قطرات الليمون والغطاء المحكم يحفظان اللون الأخضر.',
          steps: [
            'اترك الأفوكادو الصلب خارج الثلاجة حتى يلين قليلاً.',
            'ادهن الجزء الأخضر ببضع قطرات من عصير الليمون.',
            'غطّه بإحكام وضعه في الثلاجة.',
          ],
          imageUrl: '/src/assets/images/sample_fresh_avocado_1795155816625.jpg',
          alt: 'أفوكادو أخضر طازج',
          metric: '4–5 أيام طازج بعد التقطيع',
        },
        {
          title: 'لا تقطع العفن عن الخبز وتأكل الباقي',
          summary: 'في الخبز الطري تتغلغل جذور العفن في العمق حتى لو بدت البقعة صغيرة.',
          steps: [
            'إذا رأيت أي بقعة خضراء أو بيضاء لا تحمّصه ولا تأكله.',
            'ضع الرغيف كاملاً في كيس مغلق وارمه بأمان.',
            'احفظ الخبز الزائد في الفريزر.',
          ],
          imageUrl: '/src/assets/images/sample_spoiled_sourdough_1795155816826.jpg',
          alt: 'تحذير عفن الخبز',
          metric: 'حماية من آلام المعدة',
        },
      ],
      storiesHeading: 'كيف يستخدمه الناس يومياً',
      stories: [
        {
          quote: 'اختيار لغتنا والضغط على استماع ساعد أمي على فحص الفواكه بنفسها بسهولة.',
          person: 'نيها باتيل — طاهية منزلية',
          outcome: 'توفير أسبوعي ملحوظ في مشتريات المطبخ',
        },
        {
          quote: 'تحضير وصفات سريعة من الأطعمة القريبة من الانتهاء قلل الهدر في بيتنا إلى النصف.',
          person: 'ديفيد موراليس — أب لثلاثة',
          outcome: '50% أقل هدر طعام شهرياً',
        },
      ],
    },
  },
};
