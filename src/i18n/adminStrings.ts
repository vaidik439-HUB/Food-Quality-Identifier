import type { SupportedLanguage } from './translations';

export interface AdminAndGateStrings {
  navAdminLabel: string;
  signInCta: string;
  lockedBadge: string;
  gates: {
    recallsTitle: string;
    recallsDesc: string;
    saveFoodTitle: string;
    saveFoodDesc: string;
    pantryBannerTitle: string;
    pantryBannerDesc: string;
    recipesTitle: string;
    recipesDesc: string;
    supportTitle: string;
    supportDesc: string;
    feedbackSignInHint: string;
    newsletterSignInHint: string;
  };
  feedbackCommentPlaceholder: string;
  feedbackSendBtn: string;
  directSupport: {
    aiHelperTab: string;
    teamInboxTab: string;
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyHint: string;
    placeholder: string;
    sendBtn: string;
    adminBadge: string;
    youBadge: string;
    newReplyLabel: string;
  };
  admin: {
    title: string;
    subtitle: string;
    tabUsers: string;
    tabFeedback: string;
    tabNewsletter: string;
    kpiUsers: string;
    kpiFeedback: string;
    kpiHelpful: string;
    kpiNewsletter: string;
    searchUsersPlaceholder: string;
    noUsersFound: string;
    selectUserPrompt: string;
    joinedLabel: string;
    lastActiveLabel: string;
    directThreadTitle: string;
    noMessagesYet: string;
    replyPlaceholder: string;
    sendReplyBtn: string;
    filterAll: string;
    filterHelpful: string;
    filterNeedsWork: string;
    noFeedbackYet: string;
    noNewsletterYet: string;
    copyEmailsBtn: string;
    emailsCopied: string;
    deleteBtn: string;
    unreadTag: string;
  };
}

export const ADMIN_STRINGS: Record<SupportedLanguage, AdminAndGateStrings> = {
  en: {
    navAdminLabel: 'Admin',
    signInCta: 'Sign in with Google',
    lockedBadge: 'Sign in required',
    gates: {
      recallsTitle: 'Sign in to check FDA Recalls & Safety',
      recallsDesc: 'Create a free account with Google to run live food recall checks.',
      saveFoodTitle: 'Sign in to save foods to My Food',
      saveFoodDesc: 'Keep your food freshness list synced safely across all your devices.',
      pantryBannerTitle: 'Viewing sample list — Sign in to save your own foods',
      pantryBannerDesc: 'Sign in with Google to save new food scans and track freshness across devices.',
      recipesTitle: 'Sign in to generate Easy Recipes',
      recipesDesc: 'Get custom step-by-step meals based on the foods in your kitchen.',
      supportTitle: 'Sign in to message our team',
      supportDesc: 'Send questions directly to the Food Quality Identifier team and see replies here.',
      feedbackSignInHint: 'Sign in with Google to send feedback to our team.',
      newsletterSignInHint: 'Sign in with Google to save your weekly tips subscription.',
    },
    feedbackCommentPlaceholder: 'Optional note (e.g. score was helpful)...',
    feedbackSendBtn: 'Send',
    directSupport: {
      aiHelperTab: 'AI Food Helper',
      teamInboxTab: 'Message Team',
      title: 'Direct Messages & Team Replies',
      subtitle: 'Write to our team anytime. Replies from our admin appear right here.',
      emptyTitle: 'No messages yet',
      emptyHint: 'Need help with a food check or have a suggestion? Send us a message below.',
      placeholder: 'Write a message to our team...',
      sendBtn: 'Send Message',
      adminBadge: 'Team Reply',
      youBadge: 'You',
      newReplyLabel: 'New reply',
    },
    admin: {
      title: 'Admin Dashboard',
      subtitle: 'View signed-in users, read feedback and newsletter signups, and send direct replies.',
      tabUsers: 'Users & Replies',
      tabFeedback: 'Feedback',
      tabNewsletter: 'Newsletter',
      kpiUsers: 'Signed-In Users',
      kpiFeedback: 'Feedback Entries',
      kpiHelpful: 'Helpful Ratings',
      kpiNewsletter: 'Newsletter Signups',
      searchUsersPlaceholder: 'Search user by name or email...',
      noUsersFound: 'No signed-in users found yet.',
      selectUserPrompt: 'Select a signed-in user to view details and send a direct reply.',
      joinedLabel: 'Joined',
      lastActiveLabel: 'Last active',
      directThreadTitle: 'Direct Conversation',
      noMessagesYet: 'No direct messages yet. Send the first message to this user below.',
      replyPlaceholder: 'Write a direct reply to this user...',
      sendReplyBtn: 'Send Reply',
      filterAll: 'All',
      filterHelpful: 'Helpful',
      filterNeedsWork: 'Needs Work',
      noFeedbackYet: 'No user feedback submitted yet.',
      noNewsletterYet: 'No newsletter signups yet.',
      copyEmailsBtn: 'Copy All Emails',
      emailsCopied: 'Emails copied!',
      deleteBtn: 'Remove',
      unreadTag: 'New',
    },
  },
  hi: {
    navAdminLabel: 'एडमिन',
    signInCta: 'Google से साइन इन करें',
    lockedBadge: 'साइन इन ज़रूरी है',
    gates: {
      recallsTitle: 'FDA रिकॉल और सुरक्षा जांचने के लिए साइन इन करें',
      recallsDesc: 'लाइव फ़ूड रिकॉल जांच चलाने के लिए Google से मुफ़्त साइन इन करें।',
      saveFoodTitle: 'अपना खाना सेव करने के लिए साइन इन करें',
      saveFoodDesc: 'अपने सभी फ़ोन और कंप्यूटर पर खाने की ताज़गी की सूची सुरक्षित रखें।',
      pantryBannerTitle: 'अभी नमूना सूची दिख रही है — अपना खाना सेव करने के लिए साइन इन करें',
      pantryBannerDesc: 'नए फ़ूड स्कैन सेव करने और ताज़गी ट्रैक करने के लिए Google से साइन इन करें।',
      recipesTitle: 'आसान रेसिपी पाने के लिए साइन इन करें',
      recipesDesc: 'अपनी रसोई में मौजूद खाने के हिसाब से आसान रेसिपी प्राप्त करें।',
      supportTitle: 'हमारी टीम को संदेश भेजने के लिए साइन इन करें',
      supportDesc: 'सीधे हमारी टीम को सवाल भेजें और यहीं जवाब पढ़ें।',
      feedbackSignInHint: 'टीम को फ़ीडबैक भेजने के लिए Google से साइन इन करें।',
      newsletterSignInHint: 'साप्ताहिक टिप्स से जुड़ने के लिए Google से साइन इन करें।',
    },
    feedbackCommentPlaceholder: 'वैकल्पिक टिप्पणी लिखें...',
    feedbackSendBtn: 'भेजें',
    directSupport: {
      aiHelperTab: 'AI फ़ूड हेल्पर',
      teamInboxTab: 'टीम से बात करें',
      title: 'सीधे संदेश और टीम के जवाब',
      subtitle: 'हमारी टीम को कभी भी लिखें। एडमिन का जवाब आपको यहीं दिखेगा।',
      emptyTitle: 'अभी कोई संदेश नहीं है',
      emptyHint: 'मदद या सुझाव के लिए नीचे संदेश भेजें।',
      placeholder: 'हमारी टीम को संदेश लिखें...',
      sendBtn: 'संदेश भेजें',
      adminBadge: 'टीम का जवाब',
      youBadge: 'आप',
      newReplyLabel: 'नया जवाब',
    },
    admin: {
      title: 'एडमिन डैशबोर्ड',
      subtitle: 'साइन-इन उपयोगकर्ता देखें, फ़ीडबैक व न्यूज़लेटर पढ़ें, और सीधे जवाब भेजें।',
      tabUsers: 'उपयोगकर्ता और जवाब',
      tabFeedback: 'फ़ीडबैक',
      tabNewsletter: 'न्यूज़लेटर',
      kpiUsers: 'साइन-इन उपयोगकर्ता',
      kpiFeedback: 'कुल फ़ीडबैक',
      kpiHelpful: 'मददगार रेटिंग',
      kpiNewsletter: 'न्यूज़लेटर सदस्य',
      searchUsersPlaceholder: 'नाम या ईमेल से खोजें...',
      noUsersFound: 'अभी कोई साइन-इन उपयोगकर्ता नहीं है।',
      selectUserPrompt: 'जवाब भेजने के लिए बाईं ओर से एक उपयोगकर्ता चुनें।',
      joinedLabel: 'जुड़े',
      lastActiveLabel: 'अंतिम सक्रिय',
      directThreadTitle: 'सीधी बातचीत',
      noMessagesYet: 'अभी कोई संदेश नहीं। नीचे से पहला संदेश भेजें।',
      replyPlaceholder: 'इस उपयोगकर्ता को सीधा जवाब लिखें...',
      sendReplyBtn: 'जवाब भेजें',
      filterAll: 'सभी',
      filterHelpful: 'मददगार',
      filterNeedsWork: 'सुधार चाहिए',
      noFeedbackYet: 'अभी कोई फ़ीडबैक नहीं मिला।',
      noNewsletterYet: 'अभी कोई न्यूज़लेटर साइन-अप नहीं।',
      copyEmailsBtn: 'सभी ईमेल कॉपी करें',
      emailsCopied: 'ईमेल कॉपी हो गए!',
      deleteBtn: 'हटाएं',
      unreadTag: 'नया',
    },
  },
  gu: {
    navAdminLabel: 'એડમિન',
    signInCta: 'Google થી સાઇન ઇન કરો',
    lockedBadge: 'સાઇન ઇન જરૂરી છે',
    gates: {
      recallsTitle: 'FDA રિકોલ અને સલામતી તપાસવા સાઇન ઇન કરો',
      recallsDesc: 'લાઇવ ફૂડ રિકોલ તપાસ ચલાવવા માટે Google થી મફત સાઇન ઇન કરો.',
      saveFoodTitle: 'માય ફૂડમાં ખોરાક સાચવવા સાઇન ઇન કરો',
      saveFoodDesc: 'તમારા બધા ઉપકરણો પર તમારા ખોરાકની યાદી સુરક્ષિત રાખો.',
      pantryBannerTitle: 'નમૂનાની યાદી દેખાય છે — તમારો ખોરાક સાચવવા સાઇન ઇન કરો',
      pantryBannerDesc: 'નવા ફૂડ ચેક સાચવવા અને તાજગી ટ્રેક કરવા Google થી સાઇન ઇન કરો.',
      recipesTitle: 'સરળ રેસીપી બનાવવા સાઇન ઇન કરો',
      recipesDesc: 'તમારા રસોડાના ખોરાક પરથી સરળ રેસીપી મેળવો.',
      supportTitle: 'અમારી ટીમને મેસેજ કરવા સાઇન ઇન કરો',
      supportDesc: 'ટીમને સીધો સવાલ મોકલો અને જવાબ અહીં જ જુઓ.',
      feedbackSignInHint: 'ટીમને પ્રતિસાદ મોકલવા Google થી સાઇન ઇન કરો.',
      newsletterSignInHint: 'સાપ્તાહિક ટિપ્સ માટે Google થી સાઇન ઇન કરો.',
    },
    feedbackCommentPlaceholder: 'વૈકલ્પિક નોંધ લખો...',
    feedbackSendBtn: 'મોકલો',
    directSupport: {
      aiHelperTab: 'AI ફૂડ હેલ્પર',
      teamInboxTab: 'ટીમને મેસેજ કરો',
      title: 'સીધા મેસેજ અને ટીમના જવાબ',
      subtitle: 'અમારી ટીમને ગમે ત્યારે લખો. એડમિનનો જવાબ અહીં દેખાશે.',
      emptyTitle: 'હજી કોઈ મેસેજ નથી',
      emptyHint: 'મદદ કે સૂચન માટે નીચે મેસેજ મોકલો.',
      placeholder: 'અમારી ટીમને મેસેજ લખો...',
      sendBtn: 'મેસેજ મોકલો',
      adminBadge: 'ટીમનો જવાબ',
      youBadge: 'તમે',
      newReplyLabel: 'નવો જવાબ',
    },
    admin: {
      title: 'એડમિન ડેશબોર્ડ',
      subtitle: 'સાઇન-ઇન વપરાશકર્તાઓ જુઓ, પ્રતિસાદ અને ન્યૂઝલેટર વાંચો અને સીધા જવાબ આપો.',
      tabUsers: 'વપરાશકર્તા અને જવાબ',
      tabFeedback: 'પ્રતિસાદ',
      tabNewsletter: 'ન્યૂઝલેટર',
      kpiUsers: 'સાઇન-ઇન વપરાશકર્તા',
      kpiFeedback: 'કુલ પ્રતિસાદ',
      kpiHelpful: 'મદદરૂપ રેટિંગ',
      kpiNewsletter: 'ન્યૂઝલેટર સભ્યો',
      searchUsersPlaceholder: 'નામ અથવા ઈમેલથી શોધો...',
      noUsersFound: 'હજી કોઈ સાઇન-ઇન વપરાશકર્તા નથી.',
      selectUserPrompt: 'વિગતો જોવા અને સીધો જવાબ મોકલવા વપરાશકર્તા પસંદ કરો.',
      joinedLabel: 'જોડાયા',
      lastActiveLabel: 'છેલ્લે સક્રિય',
      directThreadTitle: 'સીધી વાતચીત',
      noMessagesYet: 'હજી કોઈ મેસેજ નથી. નીચેથી પહેલો મેસેજ મોકલો.',
      replyPlaceholder: 'આ વપરાશકર્તાને સીધો જવાબ લખો...',
      sendReplyBtn: 'જવાબ મોકલો',
      filterAll: 'બધા',
      filterHelpful: 'મદદરૂપ',
      filterNeedsWork: 'સુધારો જરૂરી',
      noFeedbackYet: 'હજી કોઈ પ્રતિસાદ મળ્યો નથી.',
      noNewsletterYet: 'હજી કોઈ ન્યૂઝલેટર સાઇન-અપ નથી.',
      copyEmailsBtn: 'બધા ઈમેલ કોપી કરો',
      emailsCopied: 'ઈમેલ કોપી થયા!',
      deleteBtn: 'દૂર કરો',
      unreadTag: 'નવું',
    },
  },
  es: {
    navAdminLabel: 'Admin',
    signInCta: 'Iniciar sesión con Google',
    lockedBadge: 'Requiere iniciar sesión',
    gates: {
      recallsTitle: 'Inicia sesión para ver alertas FDA',
      recallsDesc: 'Inicia sesión gratis con Google para revisar retiros y alertas de alimentos.',
      saveFoodTitle: 'Inicia sesión para guardar en Mi Comida',
      saveFoodDesc: 'Mantén tu lista de alimentos frescos sincronizada en todos tus dispositivos.',
      pantryBannerTitle: 'Viendo lista de ejemplo — Inicia sesión para guardar tu comida',
      pantryBannerDesc: 'Inicia sesión con Google para guardar tus análisis y seguir su frescura.',
      recipesTitle: 'Inicia sesión para crear Recetas Fáciles',
      recipesDesc: 'Recibe recetas paso a paso según los alimentos que tienes en casa.',
      supportTitle: 'Inicia sesión para escribir al equipo',
      supportDesc: 'Envía preguntas al equipo de Food Quality Identifier y lee sus respuestas aquí.',
      feedbackSignInHint: 'Inicia sesión con Google para enviar comentarios al equipo.',
      newsletterSignInHint: 'Inicia sesión con Google para guardar tu suscripción semanal.',
    },
    feedbackCommentPlaceholder: 'Nota opcional...',
    feedbackSendBtn: 'Enviar',
    directSupport: {
      aiHelperTab: 'Ayudante IA',
      teamInboxTab: 'Mensaje al Equipo',
      title: 'Mensajes Directos y Respuestas',
      subtitle: 'Escríbenos cuando quieras. Las respuestas del administrador aparecen aquí.',
      emptyTitle: 'Sin mensajes todavía',
      emptyHint: '¿Necesitas ayuda? Envía un mensaje abajo.',
      placeholder: 'Escribe un mensaje para el equipo...',
      sendBtn: 'Enviar Mensaje',
      adminBadge: 'Respuesta del Equipo',
      youBadge: 'Tú',
      newReplyLabel: 'Nueva respuesta',
    },
    admin: {
      title: 'Panel de Administrador',
      subtitle: 'Ve usuarios conectados, lee comentarios y suscriptores, y envía respuestas directas.',
      tabUsers: 'Usuarios y Respuestas',
      tabFeedback: 'Comentarios',
      tabNewsletter: 'Boletín',
      kpiUsers: 'Usuarios Conectados',
      kpiFeedback: 'Comentarios',
      kpiHelpful: 'Votos Útiles',
      kpiNewsletter: 'Suscriptores',
      searchUsersPlaceholder: 'Buscar por nombre o correo...',
      noUsersFound: 'Aún no hay usuarios conectados.',
      selectUserPrompt: 'Elige un usuario para ver sus datos y enviarle una respuesta.',
      joinedLabel: 'Registro',
      lastActiveLabel: 'Última actividad',
      directThreadTitle: 'Conversación Directa',
      noMessagesYet: 'Sin mensajes todavía. Envía el primero abajo.',
      replyPlaceholder: 'Escribe una respuesta directa...',
      sendReplyBtn: 'Enviar Respuesta',
      filterAll: 'Todos',
      filterHelpful: 'Útil',
      filterNeedsWork: 'Mejorable',
      noFeedbackYet: 'Aún no hay comentarios.',
      noNewsletterYet: 'Aún no hay suscriptores.',
      copyEmailsBtn: 'Copiar Correos',
      emailsCopied: '¡Correos copiados!',
      deleteBtn: 'Eliminar',
      unreadTag: 'Nuevo',
    },
  },
  fr: {
    navAdminLabel: 'Admin',
    signInCta: 'Se connecter avec Google',
    lockedBadge: 'Connexion requise',
    gates: {
      recallsTitle: 'Connectez-vous pour vérifier les rappels FDA',
      recallsDesc: 'Connectez-vous gratuitement avec Google pour lancer la vérification en direct.',
      saveFoodTitle: 'Connectez-vous pour enregistrer dans Mes Aliments',
      saveFoodDesc: 'Gardez votre liste d’aliments synchronisée sur tous vos appareils.',
      pantryBannerTitle: 'Aperçu d’exemple — Connectez-vous pour enregistrer vos aliments',
      pantryBannerDesc: 'Connectez-vous avec Google pour enregistrer vos analyses et suivre la fraîcheur.',
      recipesTitle: 'Connectez-vous pour créer des Recettes Faciles',
      recipesDesc: 'Obtenez des idées de repas simples selon vos aliments.',
      supportTitle: 'Connectez-vous pour écrire à notre équipe',
      supportDesc: 'Envoyez vos questions directement et lisez les réponses ici.',
      feedbackSignInHint: 'Connectez-vous avec Google pour envoyer votre avis à l’équipe.',
      newsletterSignInHint: 'Connectez-vous avec Google pour enregistrer votre abonnement.',
    },
    feedbackCommentPlaceholder: 'Note facultative...',
    feedbackSendBtn: 'Envoyer',
    directSupport: {
      aiHelperTab: 'Assistant IA',
      teamInboxTab: 'Écrire à l’Équipe',
      title: 'Messages Directs & Réponses',
      subtitle: 'Écrivez-nous à tout moment. Les réponses de l’administrateur s’affichent ici.',
      emptyTitle: 'Aucun message pour l’instant',
      emptyHint: 'Besoin d’aide ? Envoyez un message ci-dessous.',
      placeholder: 'Écrire un message à l’équipe...',
      sendBtn: 'Envoyer',
      adminBadge: 'Réponse Équipe',
      youBadge: 'Vous',
      newReplyLabel: 'Nouvelle réponse',
    },
    admin: {
      title: 'Tableau de Bord Admin',
      subtitle: 'Consultez les utilisateurs connectés, avis et inscriptions, et répondez directement.',
      tabUsers: 'Utilisateurs & Réponses',
      tabFeedback: 'Avis',
      tabNewsletter: 'Newsletter',
      kpiUsers: 'Utilisateurs Connectés',
      kpiFeedback: 'Avis Reçus',
      kpiHelpful: 'Avis Utiles',
      kpiNewsletter: 'Inscrits Newsletter',
      searchUsersPlaceholder: 'Rechercher par nom ou e-mail...',
      noUsersFound: 'Aucun utilisateur connecté pour le moment.',
      selectUserPrompt: 'Sélectionnez un utilisateur pour lui envoyer une réponse directe.',
      joinedLabel: 'Inscrit',
      lastActiveLabel: 'Dernière activité',
      directThreadTitle: 'Conversation Directe',
      noMessagesYet: 'Aucun message. Envoyez le premier ci-dessous.',
      replyPlaceholder: 'Écrire une réponse directe...',
      sendReplyBtn: 'Envoyer Réponse',
      filterAll: 'Tous',
      filterHelpful: 'Utile',
      filterNeedsWork: 'À améliorer',
      noFeedbackYet: 'Aucun avis pour le moment.',
      noNewsletterYet: 'Aucune inscription pour le moment.',
      copyEmailsBtn: 'Copier les e-mails',
      emailsCopied: 'E-mails copiés !',
      deleteBtn: 'Supprimer',
      unreadTag: 'Nouveau',
    },
  },
  ar: {
    navAdminLabel: 'الإدارة',
    signInCta: 'تسجيل الدخول عبر Google',
    lockedBadge: 'يتطلب تسجيل الدخول',
    gates: {
      recallsTitle: 'سجّل الدخول لفحص تحذيرات وسلامة الطعام',
      recallsDesc: 'سجّل الدخول مجاناً عبر Google للتحقق من سحوبات الطعام المباشرة.',
      saveFoodTitle: 'سجّل الدخول لحفظ الطعام في قائمتك',
      saveFoodDesc: 'احفظ قائمة طعامك وتابع طزاجته على جميع أجهزتك.',
      pantryBannerTitle: 'تظهر قائمة تجريبية — سجّل الدخول لحفظ طعامك',
      pantryBannerDesc: 'سجّل الدخول عبر Google لحفظ الفحوصات الجديدة ومتابعة الصلاحية.',
      recipesTitle: 'سجّل الدخول للحصول على وصفات سهلة',
      recipesDesc: 'احصل على وصفات بسيطة بناءً على الطعام الموجود في مطبخك.',
      supportTitle: 'سجّل الدخول لمراسلة فريقنا',
      supportDesc: 'أرسل سؤالك مباشرة إلى فريقنا وشاهد الردود هنا.',
      feedbackSignInHint: 'سجّل الدخول عبر Google لإرسال رأيك إلى الفريق.',
      newsletterSignInHint: 'سجّل الدخول عبر Google لحفظ اشتراكك الأسبوعي.',
    },
    feedbackCommentPlaceholder: 'ملاحظة اختيارية...',
    feedbackSendBtn: 'إرسال',
    directSupport: {
      aiHelperTab: 'مساعد الطعام',
      teamInboxTab: 'راسل الفريق',
      title: 'الرسائل المباشرة وردود الفريق',
      subtitle: 'اكتب لفريقنا في أي وقت. ستظهر ردود المشرف هنا مباشرة.',
      emptyTitle: 'لا توجد رسائل بعد',
      emptyHint: 'هل تحتاج مساعدة؟ أرسل رسالة بالأسفل.',
      placeholder: 'اكتب رسالة إلى فريقنا...',
      sendBtn: 'إرسال الرسالة',
      adminBadge: 'رد الفريق',
      youBadge: 'أنت',
      newReplyLabel: 'رد جديد',
    },
    admin: {
      title: 'لوحة تحكم الإدارة',
      subtitle: 'عرض المستخدمين المسجلين، قراءة الآراء واشتراكات النشرة، وإرسال ردود مباشرة.',
      tabUsers: 'المستخدمون والردود',
      tabFeedback: 'الآراء',
      tabNewsletter: 'النشرة البريدية',
      kpiUsers: 'المستخدمون المسجلون',
      kpiFeedback: 'الآراء المستلمة',
      kpiHelpful: 'تقييمات مفيدة',
      kpiNewsletter: 'المشتركون بالنشرة',
      searchUsersPlaceholder: 'ابحث بالاسم أو البريد...',
      noUsersFound: 'لا يوجد مستخدمون مسجلون بعد.',
      selectUserPrompt: 'اختر مستخدماً لعرض تفاصيله وإرسال رد مباشر.',
      joinedLabel: 'انضم',
      lastActiveLabel: 'آخر نشاط',
      directThreadTitle: 'المحادثة المباشرة',
      noMessagesYet: 'لا توجد رسائل بعد. أرسل أول رسالة بالأسفل.',
      replyPlaceholder: 'اكتب رداً مباشراً لهذا المستخدم...',
      sendReplyBtn: 'إرسال الرد',
      filterAll: 'الكل',
      filterHelpful: 'مفيد',
      filterNeedsWork: 'يحتاج تحسين',
      noFeedbackYet: 'لم يتم إرسال آراء بعد.',
      noNewsletterYet: 'لا يوجد مشتركون بعد.',
      copyEmailsBtn: 'نسخ كل الإيميلات',
      emailsCopied: 'تم النسخ!',
      deleteBtn: 'حذف',
      unreadTag: 'جديد',
    },
  },
};
