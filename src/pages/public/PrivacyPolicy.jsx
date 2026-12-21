import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useDispatch, useSelector } from 'react-redux'
import { motion } from 'framer-motion'
import {
  Ban,
  Building2,
  Clock,
  Cookie,
  FileText,
  Globe,
  Lock,
  Mail,
  MessageCircle,
  RefreshCw,
  Share2,
  ShieldCheck,
  UserCheck,
  Users,
  Video,
} from 'lucide-react'
import { fetchContactInfo } from '@/store/landingSlice'
import { trackWhatsAppConversion } from '@/shared/utils/analytics'

const PRIVACY_EMAIL = 'info@mezzedu.com'
const FALLBACK_WHATSAPP = '+971 50 341 7838'

const POLICY_COPY = {
  ar: {
    heroBadge: 'أكاديمية منارة العز · Manart Alezz FZE',
    lastUpdated: 'آخر تحديث: يوليو 2026',
    title: 'سياسة الخصوصية',
    intro:
      'في أكاديمية منارة العز، تأتمننا الأسر على تعليم أبنائها، ونعدّ هذه الثقة أمانة. توضّح هذه السياسة بكلمات بسيطة البيانات التي نجمعها، وسبب حاجتنا إليها، والخيارات المتاحة لكم.',
    tocTitle: 'محتويات الصفحة',
    toc: [
      { id: 'sec-1', label: '1. من نحن' },
      { id: 'sec-2', label: '2. وعدنا باختصار' },
      { id: 'sec-3', label: '3. البيانات التي نجمعها' },
      { id: 'sec-4', label: '4. خصوصية الأطفال' },
      { id: 'sec-5', label: '5. كيف نستخدم بياناتكم' },
      { id: 'sec-6', label: '6. مع من نشارك البيانات' },
      { id: 'sec-7', label: '7. ملفات الارتباط والإعلانات' },
      { id: 'sec-8', label: '8. مدة الاحتفاظ بالبيانات' },
      { id: 'sec-9', label: '9. كيف نحمي بياناتكم' },
      { id: 'sec-10', label: '10. حقوقكم' },
      { id: 'sec-11', label: '11. نقل البيانات بين الدول' },
      { id: 'sec-12', label: '12. التعديلات على هذه السياسة' },
      { id: 'sec-13', label: '13. تواصلوا معنا' },
    ],
    sec1Title: 'من نحن',
    sec1WebsiteLabel: 'الموقع',
    sec1EmailLabel: 'البريد الإلكتروني',
    sec1WhatsappLabel: 'واتساب',
    sec2Title: 'وعدنا باختصار',
    promises: [
      { icon: ShieldCheck, text: 'نجمع فقط ما نحتاجه لتعليم أبنائكم وإدارة حسابكم.' },
      {
        icon: Video,
        text: 'نسجّل الحصص للجودة والأمان، ولا يشاهدها إلا ولي الأمر والطالب والمعلم وفريقنا التعليمي.',
      },
      {
        icon: Ban,
        text: 'لا نبيع بياناتكم أبدًا، ولا نعرض أي إعلانات للأطفال على منصتنا.',
      },
      {
        icon: Users,
        text: 'يظل ولي الأمر متحكمًا في بيانات أبنائه في جميع الأوقات.',
      },
    ],
    sec3Title: 'البيانات التي نجمعها',
    sec3Headers: ['النوع', 'أمثلة', 'سبب الحاجة إليها'],
    sec3Rows: [
      [
        'بيانات ولي الأمر',
        'الاسم، البريد الإلكتروني، رقم الهاتف أو الواتساب، الدولة والتوقيت',
        'لإنشاء حساب ولي الأمر وترتيب الحصص والتواصل معكم',
      ],
      [
        'بيانات الطالب',
        'الاسم، العمر أو الصف الدراسي، المستوى، المادة، بريد الدخول الخاص بالطالب',
        'لاختيار المعلم المناسب والتخطيط للدروس',
      ],
      [
        'سجلات التعلم',
        'الحضور، تقارير الحصص، الواجبات، الأوسمة، الشهادات',
        'لمتابعة التقدم وإرسال تقرير لكم بعد كل حصة',
      ],
      [
        'تسجيلات الحصص',
        'صوت وصورة الحصص المباشرة',
        'لحماية الطلاب والمعلمين ومتابعة جودة التدريس ومراجعة الدروس',
      ],
      [
        'بيانات الدفع',
        'الباقة، المبلغ، حالة الدفع',
        'لإتمام عمليات الدفع. تتولى بيانات البطاقة شركة الدفع، ولا نحتفظ بها',
      ],
      [
        'الرسائل',
        'رسائل الواتساب والبريد الإلكتروني والنماذج التي ترسلونها',
        'للرد على استفساراتكم ودعمكم',
      ],
      [
        'البيانات التقنية',
        'عنوان IP، نوع الجهاز والمتصفح، الصفحات التي تمت زيارتها، ملفات تعريف الارتباط',
        'لحماية الموقع وضمان عمله، وقياس أداء إعلاناتنا',
      ],
    ],
    sec3Note: 'لا نطلب أي إثبات هوية حكومي أو بيانات صحية أو أي بيانات لا يحتاجها التعليم.',
    sec4Title: 'خصوصية الأطفال',
    sec4Intro: 'أغلب طلابنا من الأطفال، ولذلك:',
    sec4Bullets: [
      { strong: 'ولي الأمر', before: 'ينشئ ', after: ' حساب الطفل ويدفع رسومه، ويوافق نيابة عنه.' },
      { text: 'يستطيع ولي الأمر من حسابه متابعة جميع حصص أبنائه وتقاريرهم وواجباتهم.' },
      { text: 'نجمع فقط البيانات اللازمة لتعليم الطفل.' },
      {
        text: 'يلتقي المعلمون بالطلاب في الحصص المباشرة على منصتنا فقط، ويتم أي تواصل آخر عبر القنوات الرسمية للأكاديمية فقط (المنصة والواتساب والبريد الإلكتروني)، ولا يتواصل المعلمون مع الأسر بشكل مباشر.',
      },
      { text: 'إذا علمنا أننا نحتفظ ببيانات طفل دون موافقة ولي أمره، نحذفها.' },
    ],
    sec4SubTitle: '4.1 تسجيل الحصص',
    sec4SubIntro:
      'نسجّل حصصنا المباشرة لحماية الطلاب والمعلمين، ولمتابعة جودة التدريس، وحتى يستطيع الطالب مراجعة دروسه.',
    sec4SubBullets: [
      { label: 'من يشاهدها:', text: 'ولي الأمر والطالب ومعلم الحصة وفريقنا التعليمي فقط.' },
      { label: 'مدة الاحتفاظ بها:', text: '90 يومًا، ثم تُحذف تلقائيًا.' },
      {
        label: 'لا تُنشر أبدًا:',
        text: 'لا ننشر التسجيلات على وسائل التواصل ولا نستخدمها في الإعلانات إلا بموافقة كتابية من ولي الأمر.',
      },
      {
        label: 'اختياركم:',
        text: 'يمكنكم في أي وقت طلب حذف تسجيل لابنكم عبر البريد الإلكتروني ',
        includeEmail: true,
      },
    ],
    sec5Title: 'كيف نستخدم بياناتكم',
    sec5Intro: 'نستخدم بياناتكم من أجل:',
    sec5Items: [
      'حجز الحصص التجريبية وترتيب الحصص المنتظمة حسب توقيتكم.',
      'تقديم الحصص الفردية المباشرة وإرسال التقارير بعد كل حصة.',
      'إتمام عمليات الدفع وإرسال الإيصالات.',
      'إرسال تذكيرات الحصص وتغييرات المواعيد والتحديثات المهمة.',
      'تطوير طريقة التدريس وتحسين الموقع.',
      'إرسال أخبار العروض، بعد موافقتكم فقط، ويمكنكم إيقافها في أي وقت.',
    ],
    sec6Title: 'مع من نشارك البيانات',
    sec6Intro: 'نشارك البيانات فقط مع خدمات موثوقة تساعدنا في إدارة الأكاديمية، وبالقدر الذي تحتاجه فقط:',
    sec6Headers: ['الخدمة', 'دورها'],
    sec6Rows: [
      ['Stripe', 'معالجة الدفع بالبطاقات بأمان'],
      ['Zoom (مدمج في منصتنا)', 'تشغيل الحصص المباشرة أونلاين وتسجيلها'],
      ['مزوّد استضافة الموقع', 'استضافة الموقع والمنصة'],
      ['Google و Meta', 'قياس أداء إعلاناتنا، واستلام الرسائل والنماذج التي ترسلونها عبر إعلاناتنا'],
      ['Microsoft Clarity', 'تحليل طريقة تصفّح الزوار للموقع لتحسين تجربة الاستخدام'],
      ['واتساب', 'مراسلتكم عندما تتواصلون معنا من خلاله'],
      ['معلمونا', 'يطّلع كل معلم على بيانات طلابه فقط'],
    ],
    sec6Note: 'قد نشارك البيانات أيضًا إذا طلب القانون ذلك. ولا نبيع بياناتكم ولا نؤجّرها لأي جهة أبدًا.',
    sec7Title: 'ملفات تعريف الارتباط والإعلانات',
    sec7Paragraphs: [
      'يستخدم موقعنا ملفات تعريف الارتباط (Cookies) ليعمل بشكل صحيح، ولمعرفة أي إعلاناتنا تجلب الزوار. يمكنكم حظرها أو حذفها من إعدادات المتصفح، وقد لا تعمل بعض أجزاء الموقع بشكل كامل بدونها.',
      'إذا ملأتم نموذجًا داخل إعلان على Google أو Meta، ترسل هذه الخدمة إجاباتكم إلينا حتى نتواصل معكم بخصوص طلبكم.',
    ],
    sec8Title: 'مدة الاحتفاظ بالبيانات',
    sec8Bullets: [
      {
        label: 'بيانات الحساب وسجلات التعلم:',
        text: 'طوال فترة دراسة الطالب معنا، وحتى سنتين بعد آخر حصة، حتى تستطيع الأسر العائدة إكمال ما توقفت عنده.',
      },
      { label: 'تسجيلات الحصص:', text: '90 يومًا.' },
      { label: 'سجلات الدفع:', text: 'المدة التي يتطلبها القانون لأغراض المحاسبة.' },
      { label: 'استفسارات الحصص التجريبية التي لا تستمر:', text: 'حتى 12 شهرًا.' },
    ],
    sec8Note: 'بعد ذلك نحذف البيانات أو نجعلها مجهولة الهوية.',
    sec9Title: 'كيف نحمي بياناتكم',
    sec9Text:
      'نستخدم اتصالات آمنة ومشفّرة، وحسابات محمية بكلمات مرور، وصلاحيات محدودة للموظفين، ويطّلع المعلم فقط على ما يحتاجه للتدريس. لا يوجد نظام إلكتروني آمن بالكامل، لكننا نبذل جهدنا لحماية بياناتكم، وسنُبلغكم إذا تأثرت بأي مشكلة خطيرة.',
    sec10Title: 'حقوقكم',
    sec10Intro: 'يمكنكم في أي وقت أن تطلبوا منا:',
    sec10Bullets: [
      'الاطلاع على البيانات التي نحتفظ بها عنكم أو عن أبنائكم.',
      'تصحيح أي بيانات غير دقيقة.',
      'حذف بياناتكم، ما لم يُلزمنا القانون بالاحتفاظ بها.',
      'إيقاف الرسائل التسويقية.',
      'الحصول على نسخة من بياناتكم.',
    ],
    sec10NoteBefore:
      'كما تتمتع الأسر في الاتحاد الأوروبي والمملكة المتحدة وكندا وغيرها من الدول بالحقوق التي تمنحها قوانين حماية البيانات في بلدانها. لاستخدام أي من هذه الحقوق، راسلونا على ',
    sec10NoteAfter: ' ونرد خلال 7 أيام عمل.',
    sec11Title: 'نقل البيانات بين الدول',
    sec11Text:
      'مقرّنا في الإمارات، وقد يكون معلمونا ومزوّدو الخدمات في دول أخرى. وعند نقل البيانات بين الدول، نلتزم بنفس مستوى العناية الموضّح في هذه السياسة.',
    sec12Title: 'التعديلات على هذه السياسة',
    sec12Text:
      'إذا عدّلنا هذه السياسة، نحدّث التاريخ في أعلى الصفحة. وإذا كان التعديل مهمًا، نُبلغكم أيضًا عبر البريد الإلكتروني أو الواتساب.',
    sec13Badge: 'بند 13 · تواصلوا معنا',
    sec13Title: 'هل لديكم أي استفسار حول خصوصيتكم؟',
    sec13DescPrefix: 'لأي استفسار عن الخصوصية، راسلونا على ',
    sec13DescMiddle: ' أو عبر الواتساب على الرقم ',
  },
  en: {
    heroBadge: 'Manarat Al-Ezz Academy · Manart Alezz FZE',
    lastUpdated: 'Last updated: July 2026',
    title: 'Privacy Policy',
    intro:
      'At Manarat Al-Ezz Academy, families trust us with their children’s learning. We treat that trust as an amanah. This policy explains, in plain words, what information we collect, why we need it, and the choices you have.',
    tocTitle: 'On this page',
    toc: [
      { id: 'sec-1', label: '1. Who we are' },
      { id: 'sec-2', label: '2. Our promise in short' },
      { id: 'sec-3', label: '3. Information we collect' },
      { id: 'sec-4', label: '4. Children’s privacy' },
      { id: 'sec-5', label: '5. How we use your information' },
      { id: 'sec-6', label: '6. Who we share information with' },
      { id: 'sec-7', label: '7. Cookies and advertising' },
      { id: 'sec-8', label: '8. How long we keep information' },
      { id: 'sec-9', label: '9. How we protect information' },
      { id: 'sec-10', label: '10. Your rights' },
      { id: 'sec-11', label: '11. International transfers' },
      { id: 'sec-12', label: '12. Changes to this policy' },
      { id: 'sec-13', label: '13. Contact us' },
    ],
    sec1Title: 'Who we are',
    sec1WebsiteLabel: 'Website',
    sec1EmailLabel: 'Email',
    sec1WhatsappLabel: 'WhatsApp',
    sec2Title: 'Our promise in short',
    promises: [
      { icon: ShieldCheck, text: 'We collect only what we need to teach your child and run your account.' },
      {
        icon: Video,
        text: 'Classes are recorded for quality and safety, and only you, your child, the teacher and our academic team can watch them.',
      },
      {
        icon: Ban,
        text: 'We never sell your information, and we never show advertising to children on our platform.',
      },
      {
        icon: Users,
        text: 'Parents stay in control of their child’s information at all times.',
      },
    ],
    sec3Title: 'Information we collect',
    sec3Headers: ['What', 'Examples', 'Why we need it'],
    sec3Rows: [
      [
        'Parent details',
        'Name, email, phone or WhatsApp number, country and time zone',
        'To create the parent account, arrange classes and contact you',
      ],
      [
        'Student details',
        'Name, age or school year, level, subject, student login email',
        'To match the right teacher and plan lessons',
      ],
      [
        'Learning records',
        'Attendance, lesson reports, homework, badges, certificates',
        'To follow progress and send you a report after every class',
      ],
      [
        'Class recordings',
        'Video and audio of live classes',
        'To protect students and teachers, check teaching quality and let students review lessons',
      ],
      [
        'Payment details',
        'Package, amount, payment status',
        'To process payments. Card details are handled by our payment provider, not stored by us',
      ],
      [
        'Messages',
        'WhatsApp, email and form messages you send us',
        'To answer questions and support you',
      ],
      [
        'Technical data',
        'IP address, device and browser type, pages visited, cookies',
        'To keep the website secure and working, and to measure our advertising',
      ],
    ],
    sec3Note:
      'We do not ask for government ID, health information or any information that is not needed for learning.',
    sec4Title: 'Children’s privacy',
    sec4Intro: 'Most of our students are children. For this reason:',
    sec4Bullets: [
      {
        strong: 'parent or guardian',
        before: 'An account for a child is created and paid for by a ',
        after: ', who gives consent on the child’s behalf.',
      },
      { text: 'The parent account can see all of their children’s classes, reports and homework.' },
      { text: 'We collect only the information needed to teach the child.' },
      {
        text: 'Teachers meet students only in live classes on our platform. All other communication goes through the academy’s official channels only (our platform, WhatsApp and email), never directly between teachers and families.',
      },
      { text: 'If we learn that we hold a child’s information without a parent’s consent, we will delete it.' },
    ],
    sec4SubTitle: '4.1 Class recordings',
    sec4SubIntro:
      'We record our live classes to protect students and teachers, to check teaching quality, and so students can review their lessons.',
    sec4SubBullets: [
      {
        label: 'Who can watch:',
        text: 'the parent, the student, the class teacher and our academic team only.',
      },
      { label: 'How long we keep them:', text: '90 days, then they are deleted automatically.' },
      {
        label: 'Never shared publicly:',
        text: 'we never post recordings on social media or use them in advertising without the parent’s written permission.',
      },
      {
        label: 'Your choice:',
        text: 'you can ask us at any time to delete a recording of your child by emailing ',
        includeEmail: true,
      },
    ],
    sec5Title: 'How we use your information',
    sec5Intro: 'We use your information to:',
    sec5Items: [
      'Book trial classes and arrange regular classes in your time zone.',
      'Deliver live one-to-one classes and send reports after every class.',
      'Process payments and send receipts.',
      'Send class reminders, schedule changes and important updates.',
      'Improve our teaching and our website.',
      'Send news about our offers, only if you agree. You can stop these at any time.',
    ],
    sec6Title: 'Who we share information with',
    sec6Intro:
      'We share information only with trusted services that help us run the academy, and only as much as they need:',
    sec6Headers: ['Service', 'What it does for us'],
    sec6Rows: [
      ['Stripe', 'Processes card payments securely'],
      ['Zoom (built into our platform)', 'Runs and records live online classes'],
      ['Website hosting provider', 'Hosts our website and platform'],
      [
        'Google and Meta',
        'Measure our advertising and receive messages and forms you send through our ads',
      ],
      [
        'Microsoft Clarity',
        'Helps us understand how visitors use the website to improve it',
      ],
      ['WhatsApp', 'Lets us message you when you contact us there'],
      ['Our teachers', 'See only the details of the students they teach'],
    ],
    sec6Note:
      'We may also share information if the law requires it. We never sell or rent your information to anyone.',
    sec7Title: 'Cookies and advertising',
    sec7Paragraphs: [
      'Our website uses cookies to work properly and to understand which of our advertisements bring visitors. You can block or delete cookies in your browser settings. Some parts of the website may not work fully without them.',
      'If you fill in a form inside a Google or Meta advertisement, that service sends your answers to us so we can contact you about your request.',
    ],
    sec8Title: 'How long we keep information',
    sec8Bullets: [
      {
        label: 'Account and learning records:',
        text: 'while your child studies with us, and up to 2 years after the last class, so families who return can continue where they stopped.',
      },
      { label: 'Class recordings:', text: '90 days.' },
      { label: 'Payment records:', text: 'as long as the law requires for accounting.' },
      { label: 'Trial class enquiries that do not continue:', text: 'up to 12 months.' },
    ],
    sec8Note: 'After that, we delete the information or make it anonymous.',
    sec9Title: 'How we protect information',
    sec9Text:
      'We use secure, encrypted connections, password-protected accounts and limited staff access. Teachers see only what they need to teach. No online system is completely secure, but we work hard to protect your information and will inform you if a serious problem affects it.',
    sec10Title: 'Your rights',
    sec10Intro: 'You can ask us at any time to:',
    sec10Bullets: [
      'See the information we hold about you or your child.',
      'Correct information that is wrong.',
      'Delete your information, unless we must keep it by law.',
      'Stop marketing messages.',
      'Receive a copy of your information.',
    ],
    sec10NoteBefore:
      'Families in the European Union, the United Kingdom, Canada and other countries also have the rights given by their local data protection laws. To use any of these rights, email ',
    sec10NoteAfter: '. We reply within 7 working days.',
    sec11Title: 'International transfers',
    sec11Text:
      'We are based in the UAE, and our teachers and service providers may be in other countries. When information moves between countries, we keep the same level of care described in this policy.',
    sec12Title: 'Changes to this policy',
    sec12Text:
      'If we change this policy, we will update the date at the top of this page. If the change is important, we will also tell you by email or WhatsApp.',
    sec13Badge: 'Section 13 · Contact us',
    sec13Title: 'Have a question about your privacy?',
    sec13DescPrefix: 'For any question about your privacy, contact us at ',
    sec13DescMiddle: ' or on WhatsApp at ',
  },
}

const SECTION_CARD_CLASS =
  'rounded-2xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 sm:p-7 shadow-xs scroll-mt-28 space-y-4'

function SectionHeader({ number, title, icon: Icon }) {
  return (
    <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
      <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-[#00695C] dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/50 shrink-0">
        {Icon ? <Icon className="w-4 h-4" /> : <span className="text-xs font-black">{number}</span>}
      </span>
      <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug">
        <span className="text-[#00695C] dark:text-emerald-400 me-1.5">{number}.</span>
        {title}
      </h2>
    </div>
  )
}

export default function PrivacyPolicy() {
  const { i18n } = useTranslation()
  const dispatch = useDispatch()
  const contactInfo = useSelector((state) => state.landing?.contactInfo)
  const hasFetchedRef = useRef(false)
  const [activeSectionId, setActiveSectionId] = useState('sec-1')

  const currentLang = i18n?.language?.startsWith('en') ? 'en' : 'ar'
  const isRtl = currentLang === 'ar'
  const copy = POLICY_COPY[currentLang]

  useEffect(() => {
    if (!contactInfo && !hasFetchedRef.current) {
      hasFetchedRef.current = true
      dispatch(fetchContactInfo())
    }
  }, [dispatch, contactInfo])

  const whatsappDisplay = contactInfo?.whatsapp?.trim() || FALLBACK_WHATSAPP
  const whatsappDigits = whatsappDisplay.replace(/\D/g, '') || '971503417838'
  const whatsappUrl = `https://wa.me/${whatsappDigits}`

  const sectionIds = useMemo(() => copy.toc.map((item) => item.id), [copy.toc])

  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      return undefined
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible.length > 0) {
          setActiveSectionId(visible[0].target.id)
        }
      },
      {
        rootMargin: '-18% 0px -65% 0px',
        threshold: 0.05,
      },
    )

    sectionIds.forEach((id) => {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    })

    return () => observer.disconnect()
  }, [sectionIds])

  const handleWhatsAppClick = (e) => {
    e.preventDefault()
    trackWhatsAppConversion(whatsappUrl)
  }

  return (
    <div className="space-y-6 sm:space-y-8 pb-6" dir={isRtl ? 'rtl' : 'ltr'}>
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#00695C] to-[#004D40] p-6 sm:p-10 md:p-12 text-white shadow-xl"
      >
        <div className="absolute inset-0 opacity-15 pointer-events-none bg-[radial-gradient(circle_at_top_left,#FECD31_0%,transparent_45%),radial-gradient(circle_at_bottom_right,#34d399_0%,transparent_45%)]" />
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-xs font-bold">
              <span className="w-2 h-2 rounded-full bg-[#FECD31]" />
              <span>{copy.heroBadge}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FECD31]/20 border border-[#FECD31]/40 text-[#FEF3C7] text-xs font-semibold">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>{copy.lastUpdated}</span>
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-tight">
            {copy.title}
          </h1>
          <p className="text-sm sm:text-base md:text-lg text-emerald-50/90 leading-relaxed font-medium">
            {copy.intro}
          </p>
        </div>
      </motion.section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <aside className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-black text-slate-900 dark:text-white pb-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
              <span className="w-1.5 h-4 rounded-full bg-[#FECD31] inline-block shrink-0" />
              <span>{copy.tocTitle}</span>
            </h2>
            <nav
              aria-label={copy.tocTitle}
              className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0 text-xs font-semibold"
            >
              {copy.toc.map((item) => {
                const isActive = activeSectionId === item.id
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault()
                      setActiveSectionId(item.id)
                      document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }}
                    className={`whitespace-nowrap lg:whitespace-normal px-3 py-2 rounded-xl transition-colors block ${
                      isActive
                        ? 'bg-[#00695C]/10 dark:bg-emerald-950/60 text-[#00695C] dark:text-emerald-400 font-bold'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-[#00695C] dark:hover:text-emerald-400'
                    }`}
                  >
                    {item.label}
                  </a>
                )
              })}
            </nav>
          </div>
        </aside>

        <div className="lg:col-span-8 xl:col-span-9 space-y-5 min-w-0">
          <article id="sec-1" className={SECTION_CARD_CLASS}>
            <SectionHeader number="1" title={copy.sec1Title} icon={Building2} />
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {isRtl ? (
                <>
                  تُدار أكاديمية منارة العز من قِبل{' '}
                  <strong className="text-slate-900 dark:text-white">منارة العز م م ح (Manart Alezz FZE)</strong>
                  ، وهي مؤسسة منطقة حرة مرخّصة في مدينة الشارقة للنشر – المنطقة الحرة، الشارقة، الإمارات العربية المتحدة (رخصة رقم{' '}
                  <span dir="ltr" className="font-mono font-bold text-slate-900 dark:text-white">
                    4429961.01
                  </span>
                  ). ونحن المسؤولون عن البيانات الشخصية الموضّحة في هذه السياسة.
                </>
              ) : (
                <>
                  Manarat Al-Ezz Academy is operated by{' '}
                  <strong className="text-slate-900 dark:text-white">Manart Alezz FZE</strong>, a free zone establishment licensed in Sharjah Publishing City Free Zone, Sharjah, United Arab Emirates (licence no.{' '}
                  <span className="font-mono font-bold text-slate-900 dark:text-white">4429961.01</span>). We are responsible for the personal information described in this policy.
                </>
              )}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs space-y-1">
                <div className="text-slate-500 dark:text-slate-400 font-medium">{copy.sec1WebsiteLabel}</div>
                <div dir="ltr" className="font-bold text-slate-900 dark:text-white text-start">
                  mezzedu.com
                </div>
              </div>
              <a
                href={`mailto:${PRIVACY_EMAIL}`}
                className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 hover:border-[#00695C]/40 transition-colors text-xs space-y-1 block"
              >
                <div className="text-slate-500 dark:text-slate-400 font-medium">{copy.sec1EmailLabel}</div>
                <div dir="ltr" className="font-bold text-[#00695C] dark:text-emerald-400 text-start">
                  {PRIVACY_EMAIL}
                </div>
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleWhatsAppClick}
                className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 hover:border-[#25D366]/50 transition-colors text-xs space-y-1 block"
              >
                <div className="text-slate-500 dark:text-slate-400 font-medium">{copy.sec1WhatsappLabel}</div>
                <div dir="ltr" className="font-bold text-slate-900 dark:text-white text-start">
                  {whatsappDisplay}
                </div>
              </a>
            </div>
          </article>

          <article
            id="sec-2"
            className="rounded-2xl sm:rounded-3xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/25 p-5 sm:p-7 shadow-xs scroll-mt-28 space-y-4"
          >
            <SectionHeader number="2" title={copy.sec2Title} icon={ShieldCheck} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {copy.promises.map((item) => {
                const Icon = item.icon
                return (
                  <div
                    key={item.text}
                    className="rounded-2xl border border-emerald-200/60 dark:border-emerald-900/50 bg-white dark:bg-slate-900 p-4 flex items-start gap-3 shadow-2xs"
                  >
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[#00695C]/10 dark:bg-emerald-900/40 text-[#00695C] dark:text-emerald-400 shrink-0">
                      <Icon className="w-4 h-4" />
                    </span>
                    <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 leading-relaxed">
                      {item.text}
                    </p>
                  </div>
                )
              })}
            </div>
          </article>

          <article id="sec-3" className={SECTION_CARD_CLASS}>
            <SectionHeader number="3" title={copy.sec3Title} icon={FileText} />
            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-sm text-start border-collapse min-w-[540px]">
                <thead>
                  <tr className="bg-[#004D40] text-white">
                    {copy.sec3Headers.map((header) => (
                      <th key={header} className="p-3.5 text-start font-bold text-xs sm:text-sm">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  {copy.sec3Rows.map((row, idx) => (
                    <tr
                      key={row[0]}
                      className={
                        idx % 2 === 1
                          ? 'bg-amber-50/40 dark:bg-slate-800/40'
                          : 'bg-white dark:bg-slate-900'
                      }
                    >
                      <td className="p-3.5 font-bold text-slate-900 dark:text-white align-top whitespace-nowrap">
                        {row[0]}
                      </td>
                      <td className="p-3.5 align-top leading-relaxed">{row[1]}</td>
                      <td className="p-3.5 align-top leading-relaxed">{row[2]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
              {copy.sec3Note}
            </p>
          </article>

          <article id="sec-4" className={SECTION_CARD_CLASS}>
            <SectionHeader number="4" title={copy.sec4Title} icon={Users} />
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {copy.sec4Intro}
            </p>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc list-inside leading-relaxed">
              {copy.sec4Bullets.map((item, idx) => (
                <li key={idx}>
                  {item.strong ? (
                    <>
                      {item.before}
                      <strong className="text-slate-900 dark:text-white">{item.strong}</strong>
                      {item.after}
                    </>
                  ) : (
                    item.text
                  )}
                </li>
              ))}
            </ul>

            <div className="mt-4 p-4 sm:p-5 rounded-2xl border border-amber-300/70 dark:border-amber-700/50 bg-amber-50/70 dark:bg-amber-950/25 space-y-2.5">
              <div className="flex items-center gap-2 text-[#735C00] dark:text-amber-300">
                <Video className="w-4 h-4 shrink-0" />
                <h3 className="text-sm sm:text-base font-black">{copy.sec4SubTitle}</h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {copy.sec4SubIntro}
              </p>
              <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 list-disc list-inside leading-relaxed">
                {copy.sec4SubBullets.map((bullet) => (
                  <li key={bullet.label}>
                    <strong className="text-slate-900 dark:text-white">{bullet.label}</strong>{' '}
                    {bullet.text}
                    {bullet.includeEmail ? (
                      <>
                        <a
                          href={`mailto:${PRIVACY_EMAIL}`}
                          dir="ltr"
                          className="font-bold text-[#00695C] dark:text-emerald-400 underline underline-offset-2"
                        >
                          {PRIVACY_EMAIL}
                        </a>
                        .
                      </>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          </article>

          <article id="sec-5" className={SECTION_CARD_CLASS}>
            <SectionHeader number="5" title={copy.sec5Title} icon={ShieldCheck} />
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {copy.sec5Intro}
            </p>
            <ol className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-decimal list-inside leading-relaxed">
              {copy.sec5Items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </article>

          <article id="sec-6" className={SECTION_CARD_CLASS}>
            <SectionHeader number="6" title={copy.sec6Title} icon={Share2} />
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {copy.sec6Intro}
            </p>
            <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-sm text-start border-collapse min-w-[400px]">
                <thead>
                  <tr className="bg-[#004D40] text-white">
                    {copy.sec6Headers.map((header) => (
                      <th key={header} className="p-3.5 text-start font-bold text-xs sm:text-sm">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  {copy.sec6Rows.map((row, idx) => (
                    <tr
                      key={row[0]}
                      className={
                        idx % 2 === 1
                          ? 'bg-amber-50/40 dark:bg-slate-800/40'
                          : 'bg-white dark:bg-slate-900'
                      }
                    >
                      <td className="p-3.5 font-bold text-slate-900 dark:text-white align-top">
                        {row[0]}
                      </td>
                      <td className="p-3.5 align-top leading-relaxed">{row[1]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {copy.sec6Note}
            </p>
          </article>

          <article id="sec-7" className={SECTION_CARD_CLASS}>
            <SectionHeader number="7" title={copy.sec7Title} icon={Cookie} />
            <div className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {copy.sec7Paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </article>

          <article id="sec-8" className={SECTION_CARD_CLASS}>
            <SectionHeader number="8" title={copy.sec8Title} icon={Clock} />
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc list-inside leading-relaxed">
              {copy.sec8Bullets.map((item) => (
                <li key={item.label}>
                  <strong className="text-slate-900 dark:text-white">{item.label}</strong> {item.text}
                </li>
              ))}
            </ul>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {copy.sec8Note}
            </p>
          </article>

          <article id="sec-9" className={SECTION_CARD_CLASS}>
            <SectionHeader number="9" title={copy.sec9Title} icon={Lock} />
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {copy.sec9Text}
            </p>
          </article>

          <article id="sec-10" className={SECTION_CARD_CLASS}>
            <SectionHeader number="10" title={copy.sec10Title} icon={UserCheck} />
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {copy.sec10Intro}
            </p>
            <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300 list-disc list-inside leading-relaxed">
              {copy.sec10Bullets.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {copy.sec10NoteBefore}
              <a
                href={`mailto:${PRIVACY_EMAIL}`}
                dir="ltr"
                className="font-bold text-[#00695C] dark:text-emerald-400 underline underline-offset-2"
              >
                {PRIVACY_EMAIL}
              </a>
              {copy.sec10NoteAfter}
            </p>
          </article>

          <article id="sec-11" className={SECTION_CARD_CLASS}>
            <SectionHeader number="11" title={copy.sec11Title} icon={Globe} />
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {copy.sec11Text}
            </p>
          </article>

          <article id="sec-12" className={SECTION_CARD_CLASS}>
            <SectionHeader number="12" title={copy.sec12Title} icon={RefreshCw} />
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {copy.sec12Text}
            </p>
          </article>

          <article
            id="sec-13"
            className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm scroll-mt-28 flex flex-col md:flex-row md:items-center justify-between gap-6"
          >
            <div className="space-y-2 max-w-xl">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-[#00695C] dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40 text-xs font-bold">
                {copy.sec13Badge}
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                {copy.sec13Title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {copy.sec13DescPrefix}
                <a
                  href={`mailto:${PRIVACY_EMAIL}`}
                  dir="ltr"
                  className="font-bold text-[#00695C] dark:text-emerald-400 underline underline-offset-2"
                >
                  {PRIVACY_EMAIL}
                </a>
                {copy.sec13DescMiddle}
                <span dir="ltr" className="font-bold text-slate-900 dark:text-white">
                  {whatsappDisplay}
                </span>
                .
              </p>
            </div>
            <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row gap-3 shrink-0">
              <a
                href={`mailto:${PRIVACY_EMAIL}`}
                dir="ltr"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold text-sm text-white bg-[#00695C] hover:bg-[#00554B] transition-all shadow-sm"
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span>{PRIVACY_EMAIL}</span>
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleWhatsAppClick}
                dir="ltr"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold text-sm text-white bg-[#25D366] hover:bg-[#1EBE5D] transition-all shadow-sm"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>{whatsappDisplay}</span>
              </a>
            </div>
          </article>
        </div>
      </div>
    </div>
  )
}
