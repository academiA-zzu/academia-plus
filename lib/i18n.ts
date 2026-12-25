/**
 * Five-language interface for AcademiA+.
 *
 * The English sentence is the key: pages keep reading naturally, and a phrase
 * that has not been translated yet simply stays in English instead of showing
 * a raw key. Dynamic values use {placeholders}. Nothing here touches stored
 * university data — course names, notice text and marks are shown as supplied.
 */

import type { Locale } from "@/lib/locale-codes";

export {
  defaultLocale,
  isLocale,
  LOCALE_COOKIE,
  localeFromAcceptLanguage,
  locales,
} from "@/lib/locale-codes";
export type { Locale } from "@/lib/locale-codes";

export const localeMeta: Record<
  Locale,
  { label: string; native: string; dir: "ltr" | "rtl" }
> = {
  en: { label: "English", native: "English", dir: "ltr" },
  zh: { label: "Chinese", native: "中文", dir: "ltr" },
  bn: { label: "Bangla", native: "বাংলা", dir: "ltr" },
  ar: { label: "Arabic", native: "العربية", dir: "rtl" },
  fr: { label: "French", native: "Français", dir: "ltr" },
};

type Translation = { zh: string; bn: string; ar: string; fr: string };

const phrases: Record<string, Translation> = {
  /* ---------- Shell and navigation ---------- */
  attendance: {
    zh: "出勤",
    bn: "উপস্থিতি",
    ar: "الحضور",
    fr: "présence",
  },
  "Student portal": {
    zh: "学生门户",
    bn: "শিক্ষার্থী পোর্টাল",
    ar: "بوابة الطالب",
    fr: "Portail étudiant",
  },
  "Enrolled at": {
    zh: "就读院校",
    bn: "ভর্তি হয়েছেন",
    ar: "مسجّل في",
    fr: "Inscrit à",
  },
  Study: { zh: "学习", bn: "পড়াশোনা", ar: "الدراسة", fr: "Études" },
  Records: { zh: "记录", bn: "রেকর্ড", ar: "السجلات", fr: "Dossiers" },
  Support: { zh: "支持", bn: "সহায়তা", ar: "الدعم", fr: "Aide" },
  Password: {
    zh: "密码",
    bn: "পাসওয়ার্ড",
    ar: "كلمة المرور",
    fr: "Mot de passe",
  },
  "Sign out": {
    zh: "退出登录",
    bn: "সাইন আউট",
    ar: "تسجيل الخروج",
    fr: "Se déconnecter",
  },
  "Change password": {
    zh: "更改密码",
    bn: "পাসওয়ার্ড পরিবর্তন",
    ar: "تغيير كلمة المرور",
    fr: "Changer le mot de passe",
  },
  Today: { zh: "今天", bn: "আজ", ar: "اليوم", fr: "Aujourd'hui" },
  Routine: { zh: "课程表", bn: "রুটিন", ar: "الجدول", fr: "Emploi du temps" },
  Attendance: { zh: "考勤", bn: "উপস্থিতি", ar: "الحضور", fr: "Présence" },
  Notices: { zh: "通知", bn: "নোটিশ", ar: "الإعلانات", fr: "Annonces" },
  "Quiz & exam": {
    zh: "测验与考试",
    bn: "কুইজ ও পরীক্ষা",
    ar: "اختبارات وامتحانات",
    fr: "Quiz et examens",
  },
  Results: { zh: "成绩", bn: "ফলাফল", ar: "النتائج", fr: "Résultats" },
  "Course plan": {
    zh: "课程计划",
    bn: "কোর্স প্ল্যান",
    ar: "الخطة الدراسية",
    fr: "Plan de cours",
  },
  "Leave & documents": {
    zh: "请假与文件",
    bn: "ছুটি ও নথিপত্র",
    ar: "الإجازة والمستندات",
    fr: "Congé et documents",
  },
  "EMA support": {
    zh: "EMA 支持",
    bn: "EMA সহায়তা",
    ar: "دعم EMA",
    fr: "Assistance EMA",
  },
  "Campus map": {
    zh: "校园地图",
    bn: "ক্যাম্পাস ম্যাপ",
    ar: "خريطة الحرم الجامعي",
    fr: "Plan du campus",
  },
  "Student campus map": {
    zh: "学生校园地图",
    bn: "শিক্ষার্থী ক্যাম্পাস ম্যাপ",
    ar: "خريطة الحرم الجامعي للطلاب",
    fr: "Plan du campus étudiant",
  },
  Alerts: { zh: "提醒", bn: "সতর্কতা", ar: "التنبيهات", fr: "Alertes" },
  "About AcademiA+": {
    zh: "关于 AcademiA+",
    bn: "AcademiA+ সম্পর্কে",
    ar: "عن AcademiA+",
    fr: "À propos d'AcademiA+",
  },
  "About this software": {
    zh: "关于本软件",
    bn: "এই সফটওয়্যার সম্পর্কে",
    ar: "عن هذا البرنامج",
    fr: "À propos de ce logiciel",
  },
  Language: { zh: "语言", bn: "ভাষা", ar: "اللغة", fr: "Langue" },
  "One login for attendance, routine, notices, leave, quizzes, results and campus help — built at Zhengzhou University.":
    {
      zh: "一个登录入口，涵盖考勤、课程表、通知、请假、测验、成绩和校园帮助 — 由郑州大学开发。",
      bn: "উপস্থিতি, রুটিন, নোটিশ, ছুটি, কুইজ, ফলাফল ও ক্যাম্পাস সহায়তা — এক লগইনে। নির্মিত ঝেংঝো বিশ্ববিদ্যালয়ে।",
      ar: "تسجيل دخول واحد للحضور والجدول والإعلانات والإجازة والاختبارات والنتائج ومساعدة الحرم — صُمم في جامعة تشنغتشو.",
      fr: "Un seul accès pour la présence, l'emploi du temps, les annonces, les congés, les quiz, les résultats et l'aide du campus — conçu à l'université de Zhengzhou.",
    },

  /* ---------- Welcome ---------- */
  "Smart Campus Student Support System": {
    zh: "智慧校园学生支持系统",
    bn: "স্মার্ট ক্যাম্পাস শিক্ষার্থী সহায়তা সিস্টেম",
    ar: "نظام دعم الطلاب في الحرم الذكي",
    fr: "Système d'accompagnement étudiant du campus intelligent",
  },
  "One smart campus system for students, faculty and administrators.": {
    zh: "一个面向学生、教师和管理人员的智慧校园系统。",
    bn: "শিক্ষার্থী, শিক্ষক ও প্রশাসকদের জন্য একটিই স্মার্ট ক্যাম্পাস সিস্টেম।",
    ar: "نظام واحد للحرم الذكي يخدم الطلاب وأعضاء هيئة التدريس والإداريين.",
    fr: "Un seul système de campus intelligent pour les étudiants, les enseignants et les administrateurs.",
  },
  "AcademiA+ is a Smart Campus Student Support System. It brings attendance, class routines, notices, leave documents, quizzes, results, campus maps and AI support into one place, so a student does not need five different apps to get through a university day.":
    {
      zh: "AcademiA+ 是一个智慧校园学生支持系统。它把考勤、课程表、通知、请假文件、测验、成绩、校园地图和 AI 支持集中到一处，学生不必再为一天的大学生活打开五个不同的应用。",
      bn: "AcademiA+ একটি স্মার্ট ক্যাম্পাস শিক্ষার্থী সহায়তা সিস্টেম। এটি উপস্থিতি, ক্লাস রুটিন, নোটিশ, ছুটির নথি, কুইজ, ফলাফল, ক্যাম্পাস ম্যাপ ও AI সহায়তা এক জায়গায় আনে — বিশ্ববিদ্যালয়ের একটি দিন পার করতে পাঁচটি আলাদা অ্যাপ লাগে না।",
      ar: "AcademiA+ نظام دعم الطلاب في الحرم الذكي. يجمع الحضور والجداول والإعلانات ومستندات الإجازة والاختبارات والنتائج وخرائط الحرم ومساعدة الذكاء الاصطناعي في مكان واحد، فلا يحتاج الطالب إلى خمسة تطبيقات مختلفة لقضاء يوم جامعي.",
      fr: "AcademiA+ est un système d'accompagnement étudiant du campus intelligent. Il réunit la présence, les emplois du temps, les annonces, les documents de congé, les quiz, les résultats, les plans du campus et l'aide par IA au même endroit : un étudiant n'a plus besoin de cinq applications pour vivre une journée universitaire.",
    },
  "Attendance you can trust": {
    zh: "值得信赖的考勤",
    bn: "নির্ভরযোগ্য উপস্থিতি",
    ar: "حضور يمكن الوثوق به",
    fr: "Une présence fiable",
  },
  "A rotating class code, a classroom geofence and a review flag when something looks wrong. Students mark in seconds; teachers keep the final decision.":
    {
      zh: "轮换课堂码、教室地理围栏，以及异常时的复核标记。学生几秒内完成签到，最终决定权仍在教师手中。",
      bn: "ঘুরতে থাকা ক্লাস কোড, ক্লাসরুম জিওফেন্স এবং কিছু অস্বাভাবিক মনে হলে রিভিউ ফ্ল্যাগ। শিক্ষার্থী কয়েক সেকেন্ডে উপস্থিতি দেয়; চূড়ান্ত সিদ্ধান্ত শিক্ষকের।",
      ar: "رمز صف متغيّر، وسياج جغرافي للقاعة، وعلامة مراجعة عند وجود شك. يسجّل الطالب حضوره في ثوانٍ، ويبقى القرار النهائي للأستاذ.",
      fr: "Un code de classe tournant, un périmètre géographique de salle et un signalement en cas d'anomalie. L'étudiant valide en quelques secondes ; l'enseignant garde la décision finale.",
    },
  "The whole student day": {
    zh: "学生的一整天",
    bn: "শিক্ষার্থীর পুরো দিন",
    ar: "يوم الطالب كاملًا",
    fr: "Toute la journée de l'étudiant",
  },
  "Weekly routine, next-class countdown, 30-minute reminders, notices, PDF leave forms, quizzes, results and the campus map — in one login.":
    {
      zh: "每周课程表、下一节课倒计时、提前 30 分钟提醒、通知、PDF 请假表、测验、成绩和校园地图 — 一个登录全部搞定。",
      bn: "সাপ্তাহিক রুটিন, পরবর্তী ক্লাসের কাউন্টডাউন, ৩০ মিনিটের রিমাইন্ডার, নোটিশ, PDF ছুটির ফর্ম, কুইজ, ফলাফল ও ক্যাম্পাস ম্যাপ — এক লগইনে।",
      ar: "الجدول الأسبوعي، والعد التنازلي للصف التالي، وتذكير قبل 30 دقيقة، والإعلانات، ونماذج الإجازة PDF، والاختبارات، والنتائج، وخريطة الحرم — بتسجيل دخول واحد.",
      fr: "Emploi du temps hebdomadaire, compte à rebours du prochain cours, rappels 30 minutes avant, annonces, formulaires de congé PDF, quiz, résultats et plan du campus — en un seul accès.",
    },
  "EMA, a real assistant": {
    zh: "EMA，真正的助手",
    bn: "EMA, সত্যিকারের সহায়ক",
    ar: "EMA، مساعد حقيقي",
    fr: "EMA, un vrai assistant",
  },
  "Ask in plain language. EMA answers from your own record and the official university timetable, and says when it does not know instead of guessing.":
    {
      zh: "用日常语言提问。EMA 根据你的个人记录和学校官方课程表作答；不知道时会直说，而不是猜测。",
      bn: "সহজ ভাষায় জিজ্ঞাসা করুন। EMA আপনার নিজের রেকর্ড ও বিশ্ববিদ্যালয়ের সরকারি রুটিন থেকে উত্তর দেয়, আর না জানলে অনুমান না করে সেটাই বলে।",
      ar: "اسأل بلغة بسيطة. يجيب EMA من سجلك الخاص والجدول الرسمي للجامعة، ويقول إنه لا يعرف بدلًا من التخمين.",
      fr: "Posez votre question simplement. EMA répond à partir de votre propre dossier et de l'emploi du temps officiel, et dit lorsqu'il ne sait pas au lieu de deviner.",
    },
  "Our goal": {
    zh: "我们的目标",
    bn: "আমাদের লক্ষ্য",
    ar: "هدفنا",
    fr: "Notre objectif",
  },
  "To make campus work simpler and more honest: less proxy attendance, fewer lost notices, faster leave decisions, and a clear record for every student. Built by a five-member Software Engineering team at Zhengzhou University, designed to work for more than one university.":
    {
      zh: "让校园事务更简单、更诚实：减少代签考勤、减少遗漏通知、加快请假审批，并为每位学生留下清楚的记录。由郑州大学五名软件工程学生组成的团队开发，设计上可服务不止一所大学。",
      bn: "ক্যাম্পাসের কাজ আরও সহজ ও সৎ করা: কম প্রক্সি উপস্থিতি, কম হারানো নোটিশ, দ্রুত ছুটির সিদ্ধান্ত এবং প্রতিটি শিক্ষার্থীর জন্য পরিষ্কার রেকর্ড। ঝেংঝো বিশ্ববিদ্যালয়ের পাঁচ সদস্যের সফটওয়্যার ইঞ্জিনিয়ারিং দল তৈরি করেছে, একাধিক বিশ্ববিদ্যালয়ে কাজ করার জন্য طراحی করা।",
      ar: "جعل عمل الحرم أبسط وأصدق: حضور بالوكالة أقل، وإعلانات مفقودة أقل، وقرارات إجازة أسرع، وسجل واضح لكل طالب. بناه فريق من خمسة أعضاء في هندسة البرمجيات بجامعة تشنغتشو، ومصمم ليعمل لأكثر من جامعة.",
      fr: "Rendre la vie de campus plus simple et plus honnête : moins de présence par procuration, moins d'annonces perdues, des décisions de congé plus rapides et un dossier clair pour chaque étudiant. Développé par une équipe de cinq étudiants en génie logiciel de l'université de Zhengzhou, pensé pour servir plus d'une université.",
    },

  /* ---------- Sign-in ---------- */
  "Search university": {
    zh: "搜索大学",
    bn: "বিশ্ববিদ্যালয় খুঁজুন",
    ar: "ابحث عن جامعة",
    fr: "Rechercher une université",
  },
  "Search university, city or domain": {
    zh: "搜索大学、城市或域名",
    bn: "বিশ্ববিদ্যালয়, শহর বা ডোমেইন খুঁজুন",
    ar: "ابحث عن جامعة أو مدينة أو نطاق",
    fr: "Rechercher une université, une ville ou un domaine",
  },
  Clear: { zh: "清除", bn: "মুছুন", ar: "مسح", fr: "Effacer" },
  "{n} universities": {
    zh: "{n} 所大学",
    bn: "{n}টি বিশ্ববিদ্যালয়",
    ar: "{n} جامعة",
    fr: "{n} universités",
  },
  "No university matches “{q}”. A new one is one entry in lib/universities.ts.":
    {
      zh: "没有匹配“{q}”的大学。新增一所只需在 lib/universities.ts 中添加一条记录。",
      bn: "“{q}” এর সাথে কোনো বিশ্ববিদ্যালয় মেলেনি। নতুন একটি যোগ করতে lib/universities.ts-এ একটি এন্ট্রি যোগ করুন।",
      ar: "لا توجد جامعة تطابق «{q}». إضافة جامعة جديدة تتم بإدخال واحد في lib/universities.ts.",
      fr: "Aucune université ne correspond à « {q} ». Une nouvelle université s'ajoute par une entrée dans lib/universities.ts.",
    },
  "Choose university": {
    zh: "选择大学",
    bn: "বিশ্ববিদ্যালয় বাছুন",
    ar: "اختر الجامعة",
    fr: "Choisir l'université",
  },
  "Pick one on the left to continue.": {
    zh: "请在左侧选择一所大学继续。",
    bn: "চালিয়ে যেতে বাঁ দিক থেকে একটি বাছুন।",
    ar: "اختر واحدة من اليسار للمتابعة.",
    fr: "Choisissez-en une à gauche pour continuer.",
  },
  "Welcome to": {
    zh: "欢迎来到",
    bn: "স্বাগতম",
    ar: "مرحبًا بك في",
    fr: "Bienvenue à",
  },
  Change: { zh: "更改", bn: "পরিবর্তন", ar: "تغيير", fr: "Changer" },
  "Sign-in is not open for {name} on this deployment yet — its accounts do not exist in the database.":
    {
      zh: "{name} 在此部署中尚未开放登录 — 数据库中还没有该校账户。",
      bn: "এই ডিপ্লয়মেন্টে {name}-এর জন্য সাইন-ইন এখনও খোলা হয়নি — ডেটাবেসে এর অ্যাকাউন্ট নেই।",
      ar: "تسجيل الدخول غير مفتوح لـ {name} في هذا النشر بعد — حساباتها غير موجودة في قاعدة البيانات.",
      fr: "La connexion n'est pas encore ouverte pour {name} sur ce déploiement — ses comptes n'existent pas dans la base de données.",
    },
  Student: { zh: "学生", bn: "শিক্ষার্থী", ar: "طالب", fr: "Étudiant" },
  Faculty: { zh: "教师", bn: "শিক্ষক", ar: "عضو هيئة تدريس", fr: "Enseignant" },
  Administrator: {
    zh: "管理员",
    bn: "প্রশাসক",
    ar: "مسؤول",
    fr: "Administrateur",
  },
  "Attendance, notices, leave requests, EMA answers": {
    zh: "考勤、通知、请假申请、EMA 问答",
    bn: "উপস্থিতি, নোটিশ, ছুটির আবেদন, EMA উত্তর",
    ar: "الحضور والإعلانات وطلبات الإجازة وإجابات EMA",
    fr: "Présence, annonces, demandes de congé, réponses EMA",
  },
  "Sessions, rotating attendance codes, approvals": {
    zh: "课堂、轮换考勤码、审批",
    bn: "সেশন, ঘুরতে থাকা উপস্থিতি কোড, অনুমোদন",
    ar: "الجلسات ورموز الحضور المتغيرة والموافقات",
    fr: "Séances, codes de présence tournants, approbations",
  },
  "People, classes, support and the audit trail": {
    zh: "人员、班级、支持与审计记录",
    bn: "ব্যক্তি, ক্লাস, সহায়তা ও অডিট ট্রেইল",
    ar: "الأشخاص والصفوف والدعم وسجل التدقيق",
    fr: "Personnes, classes, assistance et piste d'audit",
  },
  "Sign in as {role}": {
    zh: "以{role}身份登录",
    bn: "{role} হিসেবে সাইন ইন",
    ar: "تسجيل الدخول بصفة {role}",
    fr: "Se connecter en tant que {role}",
  },
  "Change role": {
    zh: "更换角色",
    bn: "ভূমিকা বদলান",
    ar: "تغيير الدور",
    fr: "Changer de rôle",
  },
  "Use the {name} email address registered for you.": {
    zh: "请使用为你注册的 {name} 邮箱地址。",
    bn: "আপনার জন্য নিবন্ধিত {name} ইমেইল ঠিকানা ব্যবহার করুন।",
    ar: "استخدم عنوان بريد {name} المسجّل لك.",
    fr: "Utilisez l'adresse e-mail {name} qui vous a été attribuée.",
  },
  "Email Address": {
    zh: "电子邮箱",
    bn: "ইমেইল ঠিকানা",
    ar: "البريد الإلكتروني",
    fr: "Adresse e-mail",
  },
  "Only @{domains} addresses belong to this university.": {
    zh: "只有 @{domains} 的地址属于这所大学。",
    bn: "শুধু @{domains} ঠিকানাগুলো এই বিশ্ববিদ্যালয়ের।",
    ar: "عناوين @{domains} فقط تتبع هذه الجامعة.",
    fr: "Seules les adresses @{domains} appartiennent à cette université.",
  },
  Show: { zh: "显示", bn: "দেখান", ar: "إظهار", fr: "Afficher" },
  Hide: { zh: "隐藏", bn: "লুকান", ar: "إخفاء", fr: "Masquer" },
  "Visible for 3 seconds, then hidden again.": {
    zh: "显示 3 秒后自动隐藏。",
    bn: "৩ সেকেন্ড দেখা যাবে, তারপর আবার লুকিয়ে যাবে।",
    ar: "ظاهرة لمدة 3 ثوانٍ ثم تُخفى مرة أخرى.",
    fr: "Visible pendant 3 secondes, puis masqué à nouveau.",
  },
  "Press Show to check what you typed.": {
    zh: "按“显示”检查输入内容。",
    bn: "কী লিখেছেন দেখতে “দেখান” চাপুন।",
    ar: "اضغط «إظهار» للتحقق مما كتبته.",
    fr: "Appuyez sur « Afficher » pour vérifier votre saisie.",
  },
  "Sign in": {
    zh: "登录",
    bn: "সাইন ইন",
    ar: "تسجيل الدخول",
    fr: "Se connecter",
  },
  "Sign in with a phone number (SMS code)": {
    zh: "使用手机号登录（短信验证码）",
    bn: "ফোন নম্বর দিয়ে সাইন ইন (SMS কোড)",
    ar: "تسجيل الدخول برقم الهاتف (رمز SMS)",
    fr: "Se connecter avec un numéro de téléphone (code SMS)",
  },
  "First time here? Sign in with the password your administrator gave you, then change it from Change password in the header. There is no public sign-up — accounts are created by the university.":
    {
      zh: "第一次使用？请用管理员给你的密码登录，然后在页眉的“更改密码”中修改。没有公开注册 — 账户由大学创建。",
      bn: "প্রথমবার? প্রশাসক যে পাসওয়ার্ড দিয়েছেন তা দিয়ে সাইন ইন করুন, তারপর হেডারের “পাসওয়ার্ড পরিবর্তন” থেকে বদলে নিন। প্রকাশ্যে নিবন্ধন নেই — অ্যাকাউন্ট বিশ্ববিদ্যালয় তৈরি করে।",
      ar: "أول مرة هنا؟ سجّل الدخول بكلمة المرور التي منحك إياها المسؤول، ثم غيّرها من «تغيير كلمة المرور» في الأعلى. لا يوجد تسجيل عام — الجامعة تنشئ الحسابات.",
      fr: "Première visite ? Connectez-vous avec le mot de passe fourni par l'administrateur, puis modifiez-le via « Changer le mot de passe » dans l'en-tête. Pas d'inscription publique — les comptes sont créés par l'université.",
    },
  "Password is visible for 3 seconds": {
    zh: "密码显示 3 秒",
    bn: "পাসওয়ার্ড ৩ সেকেন্ড দেখা যাবে",
    ar: "كلمة المرور ظاهرة لمدة 3 ثوانٍ",
    fr: "Le mot de passe est visible pendant 3 secondes",
  },
  "Show password for 3 seconds": {
    zh: "显示密码 3 秒",
    bn: "৩ সেকেন্ডের জন্য পাসওয়ার্ড দেখান",
    ar: "إظهار كلمة المرور لمدة 3 ثوانٍ",
    fr: "Afficher le mot de passe pendant 3 secondes",
  },
  University: {
    zh: "大学",
    bn: "বিশ্ববিদ্যালয়",
    ar: "الجامعة",
    fr: "Université",
  },
  Role: { zh: "角色", bn: "ভূমিকা", ar: "الدور", fr: "Rôle" },

  /* ---------- Dashboard ---------- */
  "Good morning": {
    zh: "早上好",
    bn: "শুভ সকাল",
    ar: "صباح الخير",
    fr: "Bonjour",
  },
  "Good afternoon": {
    zh: "下午好",
    bn: "শুভ অপরাহ্ন",
    ar: "مساء الخير",
    fr: "Bon après-midi",
  },
  "Good evening": {
    zh: "晚上好",
    bn: "শুভ সন্ধ্যা",
    ar: "مساء الخير",
    fr: "Bonsoir",
  },
  "Teaching week {n}": {
    zh: "教学第 {n} 周",
    bn: "শিক্ষা সপ্তাহ {n}",
    ar: "الأسبوع الدراسي {n}",
    fr: "Semaine d'enseignement {n}",
  },
  "Zhengzhou time": {
    zh: "郑州时间",
    bn: "ঝেংঝো সময়",
    ar: "توقيت تشنغتشو",
    fr: "Heure de Zhengzhou",
  },
  "Next class": {
    zh: "下一节课",
    bn: "পরবর্তী ক্লাস",
    ar: "الصف التالي",
    fr: "Prochain cours",
  },
  "No routine yet": {
    zh: "还没有课程表",
    bn: "এখনও রুটিন নেই",
    ar: "لا يوجد جدول بعد",
    fr: "Pas encore d'emploi du temps",
  },
  "Once your weekly routine is added, the next class and its countdown will show here.":
    {
      zh: "添加每周课程表后，下一节课和倒计时会显示在这里。",
      bn: "আপনার সাপ্তাহিক রুটিন যোগ হলে পরবর্তী ক্লাস ও কাউন্টডাউন এখানে দেখা যাবে।",
      ar: "بعد إضافة جدولك الأسبوعي سيظهر هنا الصف التالي والعد التنازلي.",
      fr: "Une fois votre emploi du temps ajouté, le prochain cours et son compte à rebours apparaîtront ici.",
    },
  "Mark now": {
    zh: "立即签到",
    bn: "এখনই দিন",
    ar: "سجّل الآن",
    fr: "Marquer maintenant",
  },
  "No sessions recorded": {
    zh: "还没有课堂记录",
    bn: "কোনো সেশন রেকর্ড হয়নি",
    ar: "لا توجد جلسات مسجلة",
    fr: "Aucune séance enregistrée",
  },
  "Mark your first class and the record starts here.": {
    zh: "完成第一次课堂签到，记录就从这里开始。",
    bn: "প্রথম ক্লাসে উপস্থিতি দিন, রেকর্ড এখান থেকে শুরু হবে।",
    ar: "سجّل حضورك في أول صف ليبدأ السجل هنا.",
    fr: "Marquez votre premier cours et le dossier commence ici.",
  },
  "{n} of {total} sessions": {
    zh: "{n} / {total} 次课",
    bn: "{total}টির মধ্যে {n}টি সেশন",
    ar: "{n} من {total} جلسة",
    fr: "{n} sur {total} séances",
  },
  "Exact {pct}% · threshold 75%": {
    zh: "精确值 {pct}% · 门槛 75%",
    bn: "সঠিক {pct}% · ন্যূনতম ৭৫%",
    ar: "بدقة {pct}% · الحد 75%",
    fr: "Exact {pct} % · seuil 75 %",
  },
  "Below 75%": {
    zh: "低于 75%",
    bn: "৭৫%-এর নিচে",
    ar: "أقل من 75%",
    fr: "Sous 75 %",
  },
  "On track": {
    zh: "达标",
    bn: "ঠিক পথে",
    ar: "على المسار",
    fr: "Dans les temps",
  },
  "Attend the next sessions or submit a leave request.": {
    zh: "参加接下来的课程，或提交请假申请。",
    bn: "পরের সেশনগুলোতে উপস্থিত থাকুন বা ছুটির আবেদন করুন।",
    ar: "احضر الجلسات القادمة أو قدّم طلب إجازة.",
    fr: "Assistez aux prochaines séances ou déposez une demande de congé.",
  },
  "Keep above 75% to stay eligible for the exam.": {
    zh: "保持在 75% 以上以保留考试资格。",
    bn: "পরীক্ষার যোগ্য থাকতে ৭৫%-এর উপরে থাকুন।",
    ar: "ابقَ فوق 75% لتحتفظ بأهلية الامتحان.",
    fr: "Restez au-dessus de 75 % pour rester admissible à l'examen.",
  },
  "Classes today": {
    zh: "今日课程",
    bn: "আজকের ক্লাস",
    ar: "صفوف اليوم",
    fr: "Cours aujourd'hui",
  },
  "Credits in progress": {
    zh: "在修学分",
    bn: "চলমান ক্রেডিট",
    ar: "الساعات الجارية",
    fr: "Crédits en cours",
  },
  "Unread alerts": {
    zh: "未读提醒",
    bn: "অপঠিত সতর্কতা",
    ar: "تنبيهات غير مقروءة",
    fr: "Alertes non lues",
  },
  "Leave request": {
    zh: "请假申请",
    bn: "ছুটির আবেদন",
    ar: "طلب إجازة",
    fr: "Demande de congé",
  },
  session: { zh: "次课", bn: "সেশন", ar: "جلسة", fr: "séance" },
  sessions: { zh: "次课", bn: "সেশন", ar: "جلسات", fr: "séances" },
  "of {n} required": {
    zh: "/ 共需 {n}",
    bn: "{n}টির মধ্যে",
    ar: "من {n} مطلوبة",
    fr: "sur {n} requises",
  },
  "needing attention": {
    zh: "需要处理",
    bn: "মনোযোগ প্রয়োজন",
    ar: "تحتاج انتباهًا",
    fr: "à traiter",
  },
  "none sent": {
    zh: "未提交",
    bn: "কিছু পাঠানো হয়নি",
    ar: "لم يُرسل شيء",
    fr: "aucune envoyée",
  },
  "Today at Zhengzhou": {
    zh: "今日郑州",
    bn: "আজ ঝেংঝোতে",
    ar: "اليوم في تشنغتشو",
    fr: "Aujourd'hui à Zhengzhou",
  },
  "Week {n}": {
    zh: "第 {n} 周",
    bn: "সপ্তাহ {n}",
    ar: "الأسبوع {n}",
    fr: "Semaine {n}",
  },
  "No classes scheduled today": {
    zh: "今天没有课",
    bn: "আজ কোনো ক্লাস নেই",
    ar: "لا صفوف اليوم",
    fr: "Aucun cours aujourd'hui",
  },
  "Enjoy the quiet day, or check the full week for what is coming.": {
    zh: "享受安静的一天，或查看整周安排。",
    bn: "শান্ত দিনটি উপভোগ করুন, বা পুরো সপ্তাহের সূচি দেখুন।",
    ar: "استمتع بيوم هادئ، أو راجع الأسبوع كاملًا لمعرفة القادم.",
    fr: "Profitez du calme, ou consultez la semaine complète.",
  },
  Now: { zh: "现在", bn: "এখন", ar: "الآن", fr: "Maintenant" },
  "Full week": {
    zh: "整周",
    bn: "পুরো সপ্তাহ",
    ar: "الأسبوع كامل",
    fr: "Semaine complète",
  },
  "Latest notices": {
    zh: "最新通知",
    bn: "সর্বশেষ নোটিশ",
    ar: "أحدث الإعلانات",
    fr: "Dernières annonces",
  },
  All: { zh: "全部", bn: "সব", ar: "الكل", fr: "Tout" },
  "Nothing has been published yet. Notices from your teachers will appear here.":
    {
      zh: "还没有发布内容。老师的通知会显示在这里。",
      bn: "এখনও কিছু প্রকাশিত হয়নি। শিক্ষকদের নোটিশ এখানে দেখা যাবে।",
      ar: "لم يُنشر شيء بعد. ستظهر هنا إعلانات أساتذتك.",
      fr: "Rien n'a encore été publié. Les annonces de vos enseignants apparaîtront ici.",
    },
  "Your modules": {
    zh: "你的模块",
    bn: "আপনার মডিউল",
    ar: "وحداتك",
    fr: "Vos modules",
  },
  "Eleven tools, one login": {
    zh: "十一个工具，一个登录",
    bn: "এগারোটি টুল, এক লগইন",
    ar: "إحدى عشرة أداة، تسجيل دخول واحد",
    fr: "Onze outils, un seul accès",
  },
  "The week, room by room": {
    zh: "一周课程，逐间查看",
    bn: "সপ্তাহের রুটিন, ক্লাস ঘরে ঘরে",
    ar: "الأسبوع، قاعة بقاعة",
    fr: "La semaine, salle par salle",
  },
  "Code, geofence, history": {
    zh: "课堂码、地理围栏、历史",
    bn: "কোড, জিওফেন্স, ইতিহাস",
    ar: "الرمز والسياج والسجل",
    fr: "Code, périmètre, historique",
  },
  "Class announcements": {
    zh: "班级通知",
    bn: "ক্লাস ঘোষণা",
    ar: "إعلانات الصف",
    fr: "Annonces de classe",
  },
  "Open work and scores": {
    zh: "待答作业与分数",
    bn: "চলমান কাজ ও স্কোর",
    ar: "الأعمال المفتوحة والدرجات",
    fr: "Travaux en cours et scores",
  },
  "Ask about your record": {
    zh: "询问你的记录",
    bn: "আপনার রেকর্ড নিয়ে জিজ্ঞাসা",
    ar: "اسأل عن سجلك",
    fr: "Interroger votre dossier",
  },
  "Published grades": {
    zh: "已公布成绩",
    bn: "প্রকাশিত গ্রেড",
    ar: "الدرجات المنشورة",
    fr: "Notes publiées",
  },
  "Degree requirements": {
    zh: "学位要求",
    bn: "ডিগ্রির শর্ত",
    ar: "متطلبات الدرجة",
    fr: "Exigences du diplôme",
  },
  "PDF forms and certificates": {
    zh: "PDF 表格与证明",
    bn: "PDF ফর্ম ও সনদ",
    ar: "نماذج وشهادات PDF",
    fr: "Formulaires et certificats PDF",
  },
  "Find the classroom": {
    zh: "查找教室",
    bn: "ক্লাসরুম খুঁজুন",
    ar: "اعثر على القاعة",
    fr: "Trouver la salle",
  },

  /* ---------- Attendance ---------- */
  "Mark today's class with the rotating code, and keep your own record above 75%.":
    {
      zh: "用轮换课堂码签到，并把自己的出勤率保持在 75% 以上。",
      bn: "ঘুরতে থাকা কোড দিয়ে আজকের ক্লাসে উপস্থিতি দিন, নিজের রেকর্ড ৭৫%-এর উপরে রাখুন।",
      ar: "سجّل حضورك اليوم بالرمز المتغيّر، وحافظ على سجلك فوق 75%.",
      fr: "Marquez le cours du jour avec le code tournant et gardez votre taux au-dessus de 75 %.",
    },
  "Mark today's class": {
    zh: "今日签到",
    bn: "আজকের ক্লাসে উপস্থিতি",
    ar: "تسجيل حضور اليوم",
    fr: "Marquer le cours du jour",
  },
  "Your record": {
    zh: "你的记录",
    bn: "আপনার রেকর্ড",
    ar: "سجلك",
    fr: "Votre dossier",
  },
  "No sessions yet": {
    zh: "还没有课堂",
    bn: "এখনও কোনো সেশন নেই",
    ar: "لا جلسات بعد",
    fr: "Aucune séance",
  },
  "Your percentage appears after the first recorded class.": {
    zh: "第一次记录课堂后，这里会显示出勤率。",
    bn: "প্রথম ক্লাস রেকর্ড হলে শতাংশ দেখা যাবে।",
    ar: "ستظهر نسبتك بعد أول صف مسجّل.",
    fr: "Votre pourcentage apparaîtra après le premier cours enregistré.",
  },
  "Below the threshold": {
    zh: "低于门槛",
    bn: "ন্যূনতমের নিচে",
    ar: "دون الحد",
    fr: "Sous le seuil",
  },
  "Above the threshold": {
    zh: "高于门槛",
    bn: "ন্যূনতমের উপরে",
    ar: "فوق الحد",
    fr: "Au-dessus du seuil",
  },
  "{a} attended · {m} missed · {h} held": {
    zh: "出勤 {a} · 缺勤 {m} · 共 {h} 次",
    bn: "উপস্থিত {a} · অনুপস্থিত {m} · মোট {h}",
    ar: "حضر {a} · غاب {m} · من {h}",
    fr: "{a} présent · {m} absent · {h} au total",
  },
  "Action needed": {
    zh: "需要处理",
    bn: "ব্যবস্থা নিন",
    ar: "مطلوب إجراء",
    fr: "Action requise",
  },
  "Exam eligible": {
    zh: "可参加考试",
    bn: "পরীক্ষার যোগ্য",
    ar: "مؤهل للامتحان",
    fr: "Admissible à l'examen",
  },
  "75% required": {
    zh: "要求 75%",
    bn: "৭৫% প্রয়োজন",
    ar: "المطلوب 75%",
    fr: "75 % requis",
  },
  "Attend the next sessions or submit a leave request with a PDF medical note.":
    {
      zh: "参加接下来的课程，或提交附 PDF 医疗证明的请假申请。",
      bn: "পরের সেশনগুলোতে যান, অথবা PDF মেডিকেল নোটসহ ছুটির আবেদন করুন।",
      ar: "احضر الجلسات القادمة أو قدّم طلب إجازة مع تقرير طبي PDF.",
      fr: "Assistez aux prochaines séances ou déposez un congé avec un justificatif médical PDF.",
    },
  "How marking works": {
    zh: "签到方式",
    bn: "উপস্থিতি কীভাবে দিতে হয়",
    ar: "كيف يعمل التسجيل",
    fr: "Comment fonctionne le pointage",
  },
  "Your teacher shows a 6-digit code that changes every 30 seconds.": {
    zh: "老师会展示一个每 30 秒变化的 6 位数字码。",
    bn: "শিক্ষক ৬ অঙ্কের কোড দেখান যা প্রতি ৩০ সেকেন্ডে বদলায়।",
    ar: "يعرض الأستاذ رمزًا من 6 أرقام يتغيّر كل 30 ثانية.",
    fr: "L'enseignant affiche un code à 6 chiffres qui change toutes les 30 secondes.",
  },
  "The code confirms you are in the right session.": {
    zh: "该码确认你在正确的课堂上。",
    bn: "কোডটি নিশ্চিত করে আপনি সঠিক সেশনে আছেন।",
    ar: "يؤكد الرمز أنك في الجلسة الصحيحة.",
    fr: "Le code confirme que vous êtes dans la bonne séance.",
  },
  "Your location is read once, to check the 150 m classroom geofence.": {
    zh: "仅读取一次位置，用于检查 150 米教室地理围栏。",
    bn: "শুধু একবার অবস্থান পড়া হয়, ১৫০ মিটার ক্লাসরুম জিওফেন্স যাচাই করতে।",
    ar: "يُقرأ موقعك مرة واحدة للتحقق من سياج القاعة البالغ 150 مترًا.",
    fr: "Votre position est lue une fois pour vérifier le périmètre de 150 m de la salle.",
  },
  "Outside the fence is flagged for the teacher, never rejected silently.": {
    zh: "围栏外会被标记给老师，绝不会悄悄拒绝。",
    bn: "জিওফেন্সের বাইরে থাকলে শিক্ষকের কাছে ফ্ল্যাগ হয়, চুপচাপ বাতিল হয় না।",
    ar: "من هو خارج السياج يُعلَّم للأستاذ، ولا يُرفض بصمت.",
    fr: "Une position hors périmètre est signalée à l'enseignant, jamais rejetée en silence.",
  },
  History: { zh: "历史", bn: "ইতিহাস", ar: "السجل", fr: "Historique" },
  "Last 30 records": {
    zh: "最近 30 条记录",
    bn: "শেষ ৩০টি রেকর্ড",
    ar: "آخر 30 سجلًا",
    fr: "30 derniers enregistrements",
  },
  "Nothing recorded yet": {
    zh: "还没有记录",
    bn: "এখনও কিছু রেকর্ড হয়নি",
    ar: "لا شيء مسجّل بعد",
    fr: "Rien d'enregistré",
  },
  "Each class you mark will appear here with its verification state.": {
    zh: "每次签到都会连同验证状态显示在这里。",
    bn: "আপনার প্রতিটি উপস্থিতি যাচাইয়ের অবস্থাসহ এখানে দেখা যাবে।",
    ar: "كل صف تسجّله سيظهر هنا مع حالة التحقق.",
    fr: "Chaque cours marqué apparaîtra ici avec son état de vérification.",
  },
  Verified: { zh: "已验证", bn: "যাচাইকৃত", ar: "موثّق", fr: "Vérifié" },
  Outside: {
    zh: "范围外",
    bn: "বাইরে",
    ar: "خارج النطاق",
    fr: "Hors périmètre",
  },
  "Class code": {
    zh: "课堂码",
    bn: "ক্লাস কোড",
    ar: "رمز الصف",
    fr: "Code de classe",
  },
  "Changes every 30 seconds": {
    zh: "每 30 秒变化",
    bn: "প্রতি ৩০ সেকেন্ডে বদলায়",
    ar: "يتغيّر كل 30 ثانية",
    fr: "Change toutes les 30 secondes",
  },
  "Submit with my location": {
    zh: "提交并附上我的位置",
    bn: "আমার অবস্থানসহ জমা দিন",
    ar: "إرسال مع موقعي",
    fr: "Envoyer avec ma position",
  },
  "Submit without location — the teacher may review it": {
    zh: "不附位置提交 — 老师可能会复核",
    bn: "অবস্থান ছাড়া জমা দিন — শিক্ষক যাচাই করতে পারেন",
    ar: "إرسال بدون موقع — قد يراجعه الأستاذ",
    fr: "Envoyer sans position — l'enseignant pourra vérifier",
  },
  "Location is read once, only when you submit. It checks whether you are inside the classroom geofence, then it is stored as a distance — never as a movement history.":
    {
      zh: "只有提交时才会读取一次位置。它检查你是否在教室围栏内，然后只保存距离 — 从不保存移动轨迹。",
      bn: "শুধু জমা দেওয়ার সময় একবার অবস্থান পড়া হয়। এটি দেখে আপনি ক্লাসরুম জিওফেন্সের ভেতরে কি না, তারপর শুধু দূরত্ব সংরক্ষণ করে — চলাচলের ইতিহাস কখনও নয়।",
      ar: "يُقرأ الموقع مرة واحدة فقط عند الإرسال. يتحقق مما إذا كنت داخل سياج القاعة، ثم يُحفظ كمسافة — وليس كسجل تحركات.",
      fr: "La position n'est lue qu'une fois, à l'envoi. Elle vérifie si vous êtes dans le périmètre de la salle, puis seule la distance est conservée — jamais l'historique des déplacements.",
    },
  "Checking…": {
    zh: "检查中…",
    bn: "যাচাই হচ্ছে…",
    ar: "جارٍ التحقق…",
    fr: "Vérification…",
  },
  Class: { zh: "课程", bn: "ক্লাস", ar: "صف", fr: "Cours" },
  Session: { zh: "课堂", bn: "সেশন", ar: "جلسة", fr: "Séance" },

  /* ---------- Routine ---------- */
  "Class routine": {
    zh: "课程表",
    bn: "ক্লাস রুটিন",
    ar: "الجدول الدراسي",
    fr: "Emploi du temps",
  },
  "Your week, the next class, and a reminder 30 minutes before it starts.": {
    zh: "你的一周、下一节课，以及开课前 30 分钟提醒。",
    bn: "আপনার সপ্তাহ, পরবর্তী ক্লাস এবং শুরুর ৩০ মিনিট আগে রিমাইন্ডার।",
    ar: "أسبوعك، والصف التالي، وتذكير قبل بدئه بـ 30 دقيقة.",
    fr: "Votre semaine, le prochain cours et un rappel 30 minutes avant.",
  },
  "No routine published yet": {
    zh: "还未发布课程表",
    bn: "এখনও রুটিন প্রকাশিত হয়নি",
    ar: "لم يُنشر جدول بعد",
    fr: "Aucun emploi du temps publié",
  },
  "Once your classes are scheduled, the next class and its countdown will appear here. Ask your administrator to add the weekly routine.":
    {
      zh: "课程排好后，下一节课和倒计时会显示在这里。请联系管理员添加每周课程表。",
      bn: "আপনার ক্লাস নির্ধারিত হলে পরবর্তী ক্লাস ও কাউন্টডাউন এখানে দেখা যাবে। প্রশাসককে সাপ্তাহিক রুটিন যোগ করতে বলুন।",
      ar: "بعد جدولة صفوفك سيظهر هنا الصف التالي والعد التنازلي. اطلب من المسؤول إضافة الجدول الأسبوعي.",
      fr: "Une fois vos cours planifiés, le prochain cours et son compte à rebours apparaîtront ici. Demandez à l'administrateur d'ajouter l'emploi du temps.",
    },
  "This week": {
    zh: "本周",
    bn: "এই সপ্তাহ",
    ar: "هذا الأسبوع",
    fr: "Cette semaine",
  },
  "No classes this week": {
    zh: "本周没有课",
    bn: "এই সপ্তাহে কোনো ক্লাস নেই",
    ar: "لا صفوف هذا الأسبوع",
    fr: "Aucun cours cette semaine",
  },
  "The routine is between teaching blocks, or the week has not been published yet.":
    {
      zh: "目前处于教学周之间，或本周课程表尚未发布。",
      bn: "রুটিন দুটি শিক্ষা ব্লকের মাঝে, অথবা সপ্তাহটি এখনও প্রকাশিত হয়নি।",
      ar: "الجدول بين فترتين دراسيتين، أو لم يُنشر الأسبوع بعد.",
      fr: "L'emploi du temps est entre deux périodes, ou la semaine n'a pas encore été publiée.",
    },
  "University calendar — Autumn 2026": {
    zh: "校历 — 2026 秋季",
    bn: "বিশ্ববিদ্যালয় ক্যালেন্ডার — ২০২৬ শরৎ",
    ar: "تقويم الجامعة — خريف 2026",
    fr: "Calendrier universitaire — automne 2026",
  },
  "Semester 7 Sep 2026 – 15 Jan 2027 · 19 weeks": {
    zh: "学期 2026 年 9 月 7 日 – 2027 年 1 月 15 日 · 19 周",
    bn: "সেমিস্টার ৭ সেপ্টেম্বর ২০২৬ – ১৫ জানুয়ারি ২০২৭ · ১৯ সপ্তাহ",
    ar: "الفصل 7 سبتمبر 2026 – 15 يناير 2027 · 19 أسبوعًا",
    fr: "Semestre du 7 sept. 2026 au 15 janv. 2027 · 19 semaines",
  },

  /* ---------- Calendar / countdown ---------- */
  "Previous month": {
    zh: "上个月",
    bn: "আগের মাস",
    ar: "الشهر السابق",
    fr: "Mois précédent",
  },
  "Next month": {
    zh: "下个月",
    bn: "পরের মাস",
    ar: "الشهر التالي",
    fr: "Mois suivant",
  },
  Sunday: { zh: "周日", bn: "রবিবার", ar: "الأحد", fr: "Dimanche" },
  Monday: { zh: "周一", bn: "সোমবার", ar: "الاثنين", fr: "Lundi" },
  Tuesday: { zh: "周二", bn: "মঙ্গলবার", ar: "الثلاثاء", fr: "Mardi" },
  Wednesday: { zh: "周三", bn: "বুধবার", ar: "الأربعاء", fr: "Mercredi" },
  Thursday: { zh: "周四", bn: "বৃহস্পতিবার", ar: "الخميس", fr: "Jeudi" },
  Friday: { zh: "周五", bn: "শুক্রবার", ar: "الجمعة", fr: "Vendredi" },
  Saturday: { zh: "周六", bn: "শনিবার", ar: "السبت", fr: "Samedi" },
  Mon: { zh: "周一", bn: "সোম", ar: "اثن", fr: "Lun" },
  Tue: { zh: "周二", bn: "মঙ্গল", ar: "ثلا", fr: "Mar" },
  Wed: { zh: "周三", bn: "বুধ", ar: "أرب", fr: "Mer" },
  Thu: { zh: "周四", bn: "বৃহ", ar: "خمي", fr: "Jeu" },
  Fri: { zh: "周五", bn: "শুক্র", ar: "جمع", fr: "Ven" },
  Sat: { zh: "周六", bn: "শনি", ar: "سبت", fr: "Sam" },
  Sun: { zh: "周日", bn: "রবি", ar: "أحد", fr: "Dim" },
  "Class in progress": {
    zh: "正在上课",
    bn: "ক্লাস চলছে",
    ar: "الصف جارٍ",
    fr: "Cours en cours",
  },
  "Ends in": {
    zh: "距离结束",
    bn: "শেষ হবে",
    ar: "ينتهي بعد",
    fr: "Se termine dans",
  },
  "Starts in": {
    zh: "距离开始",
    bn: "শুরু হবে",
    ar: "يبدأ بعد",
    fr: "Commence dans",
  },
  hours: { zh: "小时", bn: "ঘণ্টা", ar: "ساعات", fr: "heures" },
  minutes: { zh: "分钟", bn: "মিনিট", ar: "دقائق", fr: "minutes" },
  seconds: { zh: "秒", bn: "সেকেন্ড", ar: "ثوانٍ", fr: "secondes" },
  "{n}% of this session has passed.": {
    zh: "本节课已进行 {n}%。",
    bn: "এই সেশনের {n}% শেষ হয়েছে।",
    ar: "انقضى {n}% من هذه الجلسة.",
    fr: "{n} % de cette séance est écoulée.",
  },
  "Starts within 30 minutes — check the room and the class code before you leave.":
    {
      zh: "30 分钟内开始 — 出发前确认教室和课堂码。",
      bn: "৩০ মিনিটের মধ্যে শুরু — বের হওয়ার আগে রুম ও ক্লাস কোড দেখে নিন।",
      ar: "يبدأ خلال 30 دقيقة — تحقق من القاعة ورمز الصف قبل المغادرة.",
      fr: "Commence dans moins de 30 minutes — vérifiez la salle et le code avant de partir.",
    },
  "Reminder on for this device": {
    zh: "此设备已开启提醒",
    bn: "এই ডিভাইসে রিমাইন্ডার চালু",
    ar: "التذكير مفعّل على هذا الجهاز",
    fr: "Rappel activé sur cet appareil",
  },
  "Remind me 30 minutes before class": {
    zh: "上课前 30 分钟提醒我",
    bn: "ক্লাসের ৩০ মিনিট আগে মনে করান",
    ar: "ذكّرني قبل الصف بـ 30 دقيقة",
    fr: "Me rappeler 30 minutes avant le cours",
  },
  "Notifications are blocked; the in-app banner still works.": {
    zh: "通知已被阻止；应用内横幅仍然可用。",
    bn: "নোটিফিকেশন ব্লক করা আছে; অ্যাপের ভেতরের ব্যানার কাজ করবে।",
    ar: "الإشعارات محظورة؛ لافتة التطبيق لا تزال تعمل.",
    fr: "Les notifications sont bloquées ; la bannière dans l'application fonctionne encore.",
  },
  "No push support here; the in-app banner still works.": {
    zh: "这里不支持推送；应用内横幅仍然可用。",
    bn: "এখানে পুশ সমর্থন নেই; অ্যাপের ভেতরের ব্যানার কাজ করবে।",
    ar: "لا دعم للإشعارات هنا؛ لافتة التطبيق لا تزال تعمل.",
    fr: "Pas de notifications push ici ; la bannière dans l'application fonctionne encore.",
  },

  /* ---------- Course plan ---------- */
  "programme requirements": {
    zh: "培养计划要求",
    bn: "প্রোগ্রামের শর্ত",
    ar: "متطلبات البرنامج",
    fr: "exigences du programme",
  },
  "Degree requirement": {
    zh: "学位要求",
    bn: "ডিগ্রির শর্ত",
    ar: "متطلب الدرجة",
    fr: "Exigence du diplôme",
  },
  "Department course checklist · Zhengzhou University": {
    zh: "院系课程清单 · 郑州大学",
    bn: "বিভাগীয় কোর্স চেকলিস্ট · ঝেংঝো বিশ্ববিদ্যালয়",
    ar: "قائمة مقررات القسم · جامعة تشنغتشو",
    fr: "Liste des cours du département · université de Zhengzhou",
  },
  "Published course plan": {
    zh: "已发布课程计划",
    bn: "প্রকাশিত কোর্স প্ল্যান",
    ar: "الخطة الدراسية المنشورة",
    fr: "Plan de cours publié",
  },
  "{n} of {m} credits passed": {
    zh: "已通过 {n} / {m} 学分",
    bn: "{m} ক্রেডিটের মধ্যে {n} পাস",
    ar: "اجتزت {n} من {m} ساعة",
    fr: "{n} crédits validés sur {m}",
  },
  Required: { zh: "必修", bn: "আবশ্যক", ar: "مطلوبة", fr: "Requises" },
  Passed: { zh: "已通过", bn: "পাস", ar: "مجتازة", fr: "Validés" },
  "In progress": {
    zh: "进行中",
    bn: "চলমান",
    ar: "قيد الدراسة",
    fr: "En cours",
  },
  credits: { zh: "学分", bn: "ক্রেডিট", ar: "ساعات", fr: "crédits" },
  "{n}% of required credits completed.": {
    zh: "已完成所需学分的 {n}%。",
    bn: "প্রয়োজনীয় ক্রেডিটের {n}% সম্পন্ন।",
    ar: "أُنجز {n}% من الساعات المطلوبة.",
    fr: "{n} % des crédits requis sont validés.",
  },
  "Programme courses": {
    zh: "培养计划课程",
    bn: "প্রোগ্রামের কোর্স",
    ar: "مقررات البرنامج",
    fr: "Cours du programme",
  },
  "No course plan published": {
    zh: "未发布课程计划",
    bn: "কোনো কোর্স প্ল্যান প্রকাশিত হয়নি",
    ar: "لم تُنشر خطة دراسية",
    fr: "Aucun plan de cours publié",
  },
  "This plan is bundled from the department checklist until the same rows are added to the database. Semester placement is not shown because the checklist does not contain it.":
    {
      zh: "在相同数据加入数据库之前，此计划来自院系清单。清单中没有学期安排，因此不显示学期。",
      bn: "একই ডেটা ডেটাবেসে যোগ হওয়ার আগে এই প্ল্যানটি বিভাগীয় চেকলিস্ট থেকে নেওয়া। চেকলিস্টে সেমিস্টার না থাকায় সেমিস্টার দেখানো হয় না।",
      ar: "هذه الخطة مأخوذة من قائمة القسم حتى تُضاف الصفوف نفسها إلى قاعدة البيانات. لا يُعرض الفصل لأن القائمة لا تحتويه.",
      fr: "Ce plan provient de la liste du département jusqu'à l'ajout des mêmes lignes dans la base. Le semestre n'est pas affiché car la liste ne le contient pas.",
    },
  "All courses": {
    zh: "全部课程",
    bn: "সব কোর্স",
    ar: "كل المقررات",
    fr: "Tous les cours",
  },
  "Not yet taken": {
    zh: "尚未修读",
    bn: "এখনও নেওয়া হয়নি",
    ar: "لم تُدرس بعد",
    fr: "Pas encore suivi",
  },
  Completed: { zh: "已完成", bn: "সম্পন্ন", ar: "مكتمل", fr: "Terminé" },
  "Semester {n}": {
    zh: "第 {n} 学期",
    bn: "সেমিস্টার {n}",
    ar: "الفصل {n}",
    fr: "Semestre {n}",
  },
  "{n} courses · {c} credits": {
    zh: "{n} 门课程 · {c} 学分",
    bn: "{n}টি কোর্স · {c} ক্রেডিট",
    ar: "{n} مقررات · {c} ساعات",
    fr: "{n} cours · {c} crédits",
  },
  "{n} course · {c} credits": {
    zh: "{n} 门课程 · {c} 学分",
    bn: "{n}টি কোর্স · {c} ক্রেডিট",
    ar: "مقرر واحد · {c} ساعات",
    fr: "{n} cours · {c} crédits",
  },
  "{n} of {m} credits completed": {
    zh: "已完成 {m} 学分中的 {n} 学分",
    bn: "{m} ক্রেডিটের মধ্যে {n} সম্পন্ন",
    ar: "أُنجز {n} من {m} ساعة",
    fr: "{n} crédits sur {m} terminés",
  },
  "Semester {n} of 8 · Autumn 2026": {
    zh: "8 学期中的第 {n} 学期 · 2026 秋",
    bn: "৮টির মধ্যে {n}ম সেমিস্টার · শরৎ ২০২৬",
    ar: "الفصل {n} من 8 · خريف 2026",
    fr: "Semestre {n} sur 8 · Automne 2026",
  },
  "A semester is marked completed because it is before your current semester — no marks are shown here, and none are invented. Grades appear on the Results page once the university publishes them.":
    {
      zh: "学期被标记为已完成，是因为它早于你当前学期——此处不显示成绩，也不会虚构成绩。成绩由学校发布后才会出现在成绩页面。",
      bn: "তোমার বর্তমান সেমিস্টারের আগের সেমিস্টারগুলো সম্পন্ন হিসেবে দেখানো হয় — এখানে কোনো নম্বর দেখানো হয় না, বানানোও হয় না। বিশ্ববিদ্যালয় প্রকাশ করলে নম্বর Results পেজে আসবে।",
      ar: "يُعرض الفصل كمكتمل لأنه يسبق فصلك الحالي — لا تُعرض درجات هنا ولا تُختلق. تظهر الدرجات في صفحة النتائج بعد نشرها من الجامعة.",
      fr: "Un semestre est marqué terminé parce qu'il précède votre semestre actuel — aucune note n'est affichée ni inventée. Les notes apparaissent sur la page Résultats une fois publiées par l'université.",
    },
  "Choose your school": {
    zh: "选择你的学院",
    bn: "তোমার স্কুল বেছে নাও",
    ar: "اختر كليتك",
    fr: "Choisissez votre école",
  },
  "Faculty sign in through the school they belong to.": {
    zh: "教师通过所属学院登录。",
    bn: "শিক্ষকরা নিজের স্কুলের মাধ্যমে সাইন ইন করেন।",
    ar: "يسجّل أعضاء هيئة التدريس الدخول عبر الكلية التابعين لها.",
    fr: "Les enseignants se connectent via leur école.",
  },
  "Search school": {
    zh: "搜索学院",
    bn: "স্কুল খুঁজুন",
    ar: "ابحث عن كلية",
    fr: "Rechercher une école",
  },
  "{n} schools": {
    zh: "{n} 个学院",
    bn: "{n}টি স্কুল",
    ar: "{n} كلية",
    fr: "{n} écoles",
  },
  "No school matches “{q}”.": {
    zh: "没有匹配“{q}”的学院。",
    bn: "“{q}” নামে কোনো স্কুল নেই।",
    ar: "لا توجد كلية تطابق “{q}”.",
    fr: "Aucune école ne correspond à « {q} ».",
  },
  "Change school": {
    zh: "更换学院",
    bn: "স্কুল বদলাও",
    ar: "تغيير الكلية",
    fr: "Changer d'école",
  },
  "One document expires within a month": {
    zh: "一份证件将在一个月内到期",
    bn: "একটা ডকুমেন্টের মেয়াদ এক মাসের মধ্যে শেষ হবে",
    ar: "تنتهي صلاحية وثيقة واحدة خلال شهر",
    fr: "Un document expire dans un mois",
  },
  "{n} documents expire within a month": {
    zh: "{n} 份证件将在一个月内到期",
    bn: "{n}টা ডকুমেন্টের মেয়াদ এক মাসের মধ্যে শেষ হবে",
    ar: "تنتهي صلاحية {n} وثائق خلال شهر",
    fr: "{n} documents expirent dans un mois",
  },
  "Expires {date} — {n} days left": {
    zh: "到期日 {date} — 还剩 {n} 天",
    bn: "মেয়াদ {date} — {n} দিন বাকি",
    ar: "تنتهي في {date} — تبقى {n} يومًا",
    fr: "Expire le {date} — {n} jours restants",
  },
  "Your teacher has been told as well, so they can update the record when you get the renewed document.":
    {
      zh: "你的老师也已收到通知，拿到新证件后他们会更新记录。",
      bn: "তোমার শিক্ষককেও জানানো হয়েছে, নতুন ডকুমেন্ট পেলে তিনি রেকর্ড হালনাগাদ করবেন।",
      ar: "تم إبلاغ معلمك أيضًا ليحدّث السجل عند استلام الوثيقة المجددة.",
      fr: "Votre enseignant a également été informé pour mettre le dossier à jour dès que vous recevrez le nouveau document.",
    },
  "Remind me tomorrow": {
    zh: "明天再提醒我",
    bn: "আগামীকাল মনে করিয়ে দিও",
    ar: "ذكرني غدًا",
    fr: "Me le rappeler demain",
  },
  "Open my documents": {
    zh: "查看我的证件",
    bn: "আমার ডকুমেন্ট দেখি",
    ar: "افتح وثائقي",
    fr: "Ouvrir mes documents",
  },
  "Attend the next session to reach 75%.": {
    zh: "再出席 1 次课即可达到 75%。",
    bn: "পরের ক্লাসে উপস্থিত হলেই ৭৫% হবে।",
    ar: "احضر الجلسة القادمة للوصول إلى 75%.",
    fr: "Assistez à la prochaine séance pour atteindre 75 %.",
  },
  "Attend the next {n} sessions to reach 75%.": {
    zh: "再出席 {n} 次课即可达到 75%。",
    bn: "পরের {n}টা ক্লাসে উপস্থিত হলে ৭৫% হবে।",
    ar: "احضر الجلسات {n} القادمة للوصول إلى 75%.",
    fr: "Assistez aux {n} prochaines séances pour atteindre 75 %.",
  },
  "{n} sessions excused by approved leave.": {
    zh: "{n} 次课因批准请假而免除。",
    bn: "অনুমোদিত ছুটির কারণে {n}টা সেশন ছাড় পেয়েছে।",
    ar: "تم إعفاء {n} جلسات بموجب إجازة معتمدة.",
    fr: "{n} séances dispensées par un congé approuvé.",
  },
  "{n} sessions are excused by your approved leave and do not lower your percentage.":
    {
      zh: "因批准请假，{n} 次课被免除，不会降低你的出勤率。",
      bn: "অনুমোদিত ছুটির {n}টা সেশন ছাড় পেয়েছে, এগুলো তোমার শতাংশ কমাবে না।",
      ar: "{n} جلسات معفاة بموجب إجازتك المعتمدة ولا تخفض نسبتك.",
      fr: "{n} séances sont dispensées par votre congé approuvé et ne réduisent pas votre pourcentage.",
    },
  "your study assistant": {
    zh: "你的学习助手",
    bn: "তোমার স্টাডি অ্যাসিস্ট্যান্ট",
    ar: "مساعدك الدراسي",
    fr: "votre assistant d'étude",
  },
  "Attendance, routine, deadlines, leave and your course plan — answered from your own record. If EMA cannot verify something, it says so.":
    {
      zh: "出勤、课表、截止日期、请假和课程计划——都根据你自己的记录回答。EMA 无法核实时会直说。",
      bn: "উপস্থিতি, রুটিন, ডেডলাইন, ছুটি আর কোর্স প্ল্যান — সব উত্তর তোমার নিজের রেকর্ড থেকে। EMA নিশ্চিত না হলে তা জানিয়ে দেয়।",
      ar: "الحضور والجدول والمواعيد والإجازات وخطة المقررات — تُجاب من سجلك أنت. وإذا لم يستطع EMA التحقق فسيخبرك بذلك.",
      fr: "Présence, emploi du temps, échéances, congés et plan de cours — réponses à partir de votre dossier. Si EMA ne peut pas vérifier, il le dit.",
    },
  "Expiry on the new document (only if it is a renewal)": {
    zh: "新证件的到期日（仅在续签时填写）",
    bn: "নতুন ডকুমেন্টের মেয়াদ (শুধু নবায়ন হলে)",
    ar: "تاريخ انتهاء الوثيقة الجديدة (عند التجديد فقط)",
    fr: "Date d'expiration du nouveau document (uniquement en cas de renouvellement)",
  },
  Course: { zh: "课程", bn: "কোর্স", ar: "المقرر", fr: "Cours" },
  Credit: { zh: "学分", bn: "ক্রেডিট", ar: "الساعات", fr: "Crédit" },
  Status: { zh: "状态", bn: "অবস্থা", ar: "الحالة", fr: "Statut" },
  Taking: { zh: "在修", bn: "নিচ্ছেন", ar: "قيد الدراسة", fr: "En cours" },
  "Status and credits are copied from the department checklist. A course shows “Taking” only while it is enrolled this semester.":
    {
      zh: "状态和学分来自院系清单。“在修”只在当前学期已选课时显示。",
      bn: "অবস্থা ও ক্রেডিট বিভাগীয় চেকলিস্ট থেকে নেওয়া। কোর্সটি এই সেমিস্টারে নিবন্ধিত থাকলেই “নিচ্ছেন” দেখায়।",
      ar: "الحالة والساعات منقولة من قائمة القسم. يظهر «قيد الدراسة» فقط أثناء التسجيل في هذا الفصل.",
      fr: "Le statut et les crédits proviennent de la liste du département. « En cours » n'apparaît que pendant l'inscription ce semestre.",
    },

  /* ---------- Leave ---------- */
  "Submit a request, attach the evidence, and follow the decision.": {
    zh: "提交申请、附上证明，并跟踪审批结果。",
    bn: "আবেদন জমা দিন, প্রমাণ সংযুক্ত করুন এবং সিদ্ধান্ত অনুসরণ করুন।",
    ar: "قدّم طلبًا وأرفق الإثبات وتابع القرار.",
    fr: "Déposez une demande, joignez le justificatif et suivez la décision.",
  },
  "Enrolment certificate": {
    zh: "在读证明",
    bn: "ভর্তি সনদ",
    ar: "شهادة التسجيل",
    fr: "Certificat d'inscription",
  },
  "Live PDF with your name, roll, university and attendance.": {
    zh: "包含姓名、学号、大学和出勤情况的实时 PDF。",
    bn: "আপনার নাম, রোল, বিশ্ববিদ্যালয় ও উপস্থিতিসহ লাইভ PDF।",
    ar: "ملف PDF حيّ يحمل اسمك ورقمك وجامعتك وحضورك.",
    fr: "PDF à jour avec votre nom, votre numéro, votre université et votre présence.",
  },
  Marksheet: {
    zh: "成绩单",
    bn: "মার্কশিট",
    ar: "كشف الدرجات",
    fr: "Relevé de notes",
  },
  "Published results only; states honestly when none exist.": {
    zh: "仅包含已公布成绩；没有时会如实说明。",
    bn: "শুধু প্রকাশিত ফলাফল; কিছু না থাকলে সৎভাবে জানায়।",
    ar: "النتائج المنشورة فقط؛ ويذكر بصدق عند عدم وجودها.",
    fr: "Résultats publiés uniquement ; l'absence est indiquée honnêtement.",
  },
  "Leave request form": {
    zh: "请假申请表",
    bn: "ছুটির আবেদন ফর্ম",
    ar: "نموذج طلب الإجازة",
    fr: "Formulaire de demande de congé",
  },
  "The official blank form. Print, sign, then upload it below.": {
    zh: "官方空白表格。打印、签字，然后在下方上传。",
    bn: "সরকারি ফাঁকা ফর্ম। প্রিন্ট করুন, সাইন করুন, তারপর নিচে আপলোড করুন।",
    ar: "النموذج الرسمي الفارغ. اطبعه ووقّعه ثم ارفعه أدناه.",
    fr: "Le formulaire officiel vierge. Imprimez, signez, puis téléversez ci-dessous.",
  },
  Download: { zh: "下载", bn: "ডাউনলোড", ar: "تنزيل", fr: "Télécharger" },
  "Open PDF": {
    zh: "打开 PDF",
    bn: "PDF খুলুন",
    ar: "فتح PDF",
    fr: "Ouvrir le PDF",
  },
  "New leave request": {
    zh: "新建请假申请",
    bn: "নতুন ছুটির আবেদন",
    ar: "طلب إجازة جديد",
    fr: "Nouvelle demande de congé",
  },
  "Before you submit": {
    zh: "提交前",
    bn: "জমা দেওয়ার আগে",
    ar: "قبل الإرسال",
    fr: "Avant d'envoyer",
  },
  "Download the official form and fill it in by hand or on screen.": {
    zh: "下载官方表格，手写或在屏幕上填写。",
    bn: "সরকারি ফর্ম ডাউনলোড করে হাতে বা স্ক্রিনে পূরণ করুন।",
    ar: "نزّل النموذج الرسمي واملأه يدويًا أو على الشاشة.",
    fr: "Téléchargez le formulaire officiel et remplissez-le à la main ou à l'écran.",
  },
  "Attach a PDF only — scans or the signed form. Photos are not accepted.": {
    zh: "只能附 PDF — 扫描件或签字表格。不接受照片。",
    bn: "শুধু PDF সংযুক্ত করুন — স্ক্যান বা সাইন করা ফর্ম। ছবি গ্রহণ করা হয় না।",
    ar: "أرفق PDF فقط — مسح ضوئي أو النموذج الموقّع. لا تُقبل الصور.",
    fr: "Joignez uniquement un PDF — scan ou formulaire signé. Les photos ne sont pas acceptées.",
  },
  "Submit the request here before the first day of absence.": {
    zh: "请在缺勤第一天之前在此提交申请。",
    bn: "অনুপস্থিতির প্রথম দিনের আগেই এখানে আবেদন জমা দিন।",
    ar: "قدّم الطلب هنا قبل أول يوم غياب.",
    fr: "Déposez la demande ici avant le premier jour d'absence.",
  },
  "The decision appears under “Your requests”; your teacher may add a note.": {
    zh: "审批结果会显示在“你的申请”下；老师可能会添加备注。",
    bn: "সিদ্ধান্ত “আপনার আবেদন”-এর নিচে দেখা যাবে; শিক্ষক নোট যোগ করতে পারেন।",
    ar: "يظهر القرار تحت «طلباتك»؛ وقد يضيف الأستاذ ملاحظة.",
    fr: "La décision apparaît sous « Vos demandes » ; l'enseignant peut ajouter une note.",
  },
  "Medical evidence must be a PDF. The file is stored with the request and shared only with the reviewer.":
    {
      zh: "医疗证明必须是 PDF。文件与申请一起保存，只与审核人共享。",
      bn: "মেডিকেল প্রমাণ অবশ্যই PDF হতে হবে। ফাইলটি আবেদনের সাথে সংরক্ষিত হয় এবং শুধু পর্যালোচকের সাথে শেয়ার হয়।",
      ar: "يجب أن يكون الإثبات الطبي PDF. يُحفظ الملف مع الطلب ويُشارك مع المراجع فقط.",
      fr: "Le justificatif médical doit être un PDF. Le fichier est conservé avec la demande et partagé uniquement avec le réviseur.",
    },
  "Your requests": {
    zh: "你的申请",
    bn: "আপনার আবেদন",
    ar: "طلباتك",
    fr: "Vos demandes",
  },
  "No requests yet": {
    zh: "还没有申请",
    bn: "এখনও কোনো আবেদন নেই",
    ar: "لا طلبات بعد",
    fr: "Aucune demande",
  },
  "Submitted requests will show their review status here.": {
    zh: "已提交的申请会在这里显示审核状态。",
    bn: "জমা দেওয়া আবেদনের পর্যালোচনা অবস্থা এখানে দেখা যাবে।",
    ar: "ستظهر حالة مراجعة الطلبات المرسلة هنا.",
    fr: "Les demandes envoyées afficheront ici leur statut d'examen.",
  },
  "Reviewer:": {
    zh: "审核人：",
    bn: "পর্যালোচক:",
    ar: "المراجع:",
    fr: "Réviseur :",
  },
  From: { zh: "从", bn: "থেকে", ar: "من", fr: "Du" },
  To: { zh: "至", bn: "পর্যন্ত", ar: "إلى", fr: "Au" },
  Type: { zh: "类型", bn: "ধরন", ar: "النوع", fr: "Type" },
  Medical: { zh: "医疗", bn: "চিকিৎসা", ar: "طبي", fr: "Médical" },
  Personal: { zh: "个人", bn: "ব্যক্তিগত", ar: "شخصي", fr: "Personnel" },
  Official: { zh: "公务", bn: "অফিসিয়াল", ar: "رسمي", fr: "Officiel" },
  Other: { zh: "其他", bn: "অন্যান্য", ar: "أخرى", fr: "Autre" },
  "Class (optional)": {
    zh: "课程（可选）",
    bn: "ক্লাস (ঐচ্ছিক)",
    ar: "الصف (اختياري)",
    fr: "Cours (facultatif)",
  },
  "All classes": {
    zh: "全部课程",
    bn: "সব ক্লাস",
    ar: "كل الصفوف",
    fr: "Tous les cours",
  },
  Reason: { zh: "原因", bn: "কারণ", ar: "السبب", fr: "Motif" },
  "Evidence (PDF only, max 10 MB)": {
    zh: "证明（仅 PDF，最大 10 MB）",
    bn: "প্রমাণ (শুধু PDF, সর্বোচ্চ ১০ MB)",
    ar: "الإثبات (PDF فقط، 10 ميغابايت كحد أقصى)",
    fr: "Justificatif (PDF uniquement, 10 Mo max.)",
  },
  "Choose a PDF": {
    zh: "选择 PDF",
    bn: "একটি PDF বাছুন",
    ar: "اختر ملف PDF",
    fr: "Choisir un PDF",
  },
  "Choose a PDF or a photo": {
    zh: "选择 PDF 或照片",
    bn: "PDF বা ছবি বাছুন",
    ar: "اختر ملف PDF أو صورة",
    fr: "Choisir un PDF ou une photo",
  },
  "Signed form, medical note or official letter": {
    zh: "签字表格、医疗证明或公函",
    bn: "সাইন করা ফর্ম, মেডিকেল নোট বা সরকারি চিঠি",
    ar: "نموذج موقّع أو تقرير طبي أو خطاب رسمي",
    fr: "Formulaire signé, certificat médical ou lettre officielle",
  },
  "Need the blank form?": {
    zh: "需要空白表格？",
    bn: "ফাঁকা ফর্ম দরকার?",
    ar: "تحتاج النموذج الفارغ؟",
    fr: "Besoin du formulaire vierge ?",
  },
  "Download the leave request PDF": {
    zh: "下载请假申请表 PDF",
    bn: "ছুটির আবেদন PDF ডাউনলোড করুন",
    ar: "نزّل نموذج طلب الإجازة PDF",
    fr: "Télécharger le PDF de demande de congé",
  },
  ", fill it, then upload the signed copy here.": {
    zh: "，填写后在此上传签字件。",
    bn: ", পূরণ করে সাইন করা কপি এখানে আপলোড করুন।",
    ar: "، واملأه ثم ارفع النسخة الموقّعة هنا.",
    fr: ", remplissez-le, puis téléversez la copie signée ici.",
  },
  "Submitting…": {
    zh: "提交中…",
    bn: "জমা হচ্ছে…",
    ar: "جارٍ الإرسال…",
    fr: "Envoi…",
  },
  "Submit leave request": {
    zh: "提交请假申请",
    bn: "ছুটির আবেদন জমা দিন",
    ar: "إرسال طلب الإجازة",
    fr: "Envoyer la demande de congé",
  },
  "Could not submit.": {
    zh: "无法提交。",
    bn: "জমা দেওয়া যায়নি।",
    ar: "تعذّر الإرسال.",
    fr: "Impossible d'envoyer.",
  },
  "You already have a request covering {dates}. Check “Your requests” below, or choose different dates.":
    {
      zh: "你已有覆盖 {dates} 的申请。请看下方“你的申请”，或选择其他日期。",
      bn: "{dates} তারিখের জন্য তোমার একটি আবেদন আগেই আছে। নিচে “আপনার আবেদন” দেখো, অথবা অন্য তারিখ বাছো।",
      ar: "لديك طلب يغطي {dates}. راجع «طلباتك» أدناه أو اختر تواريخ أخرى.",
      fr: "Vous avez déjà une demande couvrant le {dates}. Consultez « Vos demandes » ci-dessous ou choisissez d'autres dates.",
    },
  "Choose a valid start and end date.": {
    zh: "请选择有效的开始和结束日期。",
    bn: "শুরুর ও শেষের সঠিক তারিখ বাছো।",
    ar: "اختر تاريخ بداية ونهاية صالحين.",
    fr: "Choisissez une date de début et de fin valides.",
  },
  "Write a short reason (at least 5 characters).": {
    zh: "请填写简短理由（至少 5 个字符）。",
    bn: "সংক্ষিপ্ত কারণ লেখো (অন্তত ৫ অক্ষর)।",
    ar: "اكتب سببًا قصيرًا (5 أحرف على الأقل).",
    fr: "Écrivez un motif court (5 caractères au minimum).",
  },
  "Could not submit the request.": {
    zh: "无法提交该申请。",
    bn: "আবেদনটি জমা দেওয়া যায়নি।",
    ar: "تعذّر إرسال الطلب.",
    fr: "Impossible d'envoyer la demande.",
  },

  /* ---------- Results ---------- */
  "Published semester results. Nothing is shown until the university supplies the data.":
    {
      zh: "已公布的学期成绩。大学提供数据前不会显示任何内容。",
      bn: "প্রকাশিত সেমিস্টার ফলাফল। বিশ্ববিদ্যালয় ডেটা না দেওয়া পর্যন্ত কিছু দেখানো হয় না।",
      ar: "نتائج الفصل المنشورة. لا يُعرض شيء حتى توفّر الجامعة البيانات.",
      fr: "Résultats semestriels publiés. Rien n'est affiché tant que l'université ne fournit pas les données.",
    },
  "Published results": {
    zh: "已公布成绩",
    bn: "প্রকাশিত ফলাফল",
    ar: "النتائج المنشورة",
    fr: "Résultats publiés",
  },
  "Download marksheet": {
    zh: "下载成绩单",
    bn: "মার্কশিট ডাউনলোড",
    ar: "تنزيل كشف الدرجات",
    fr: "Télécharger le relevé",
  },
  "No results published yet": {
    zh: "还没有公布成绩",
    bn: "এখনও ফলাফল প্রকাশিত হয়নি",
    ar: "لم تُنشر نتائج بعد",
    fr: "Aucun résultat publié",
  },
  Score: { zh: "分数", bn: "স্কোর", ar: "الدرجة", fr: "Note" },
  Grade: { zh: "等级", bn: "গ্রেড", ar: "التقدير", fr: "Mention" },
  Pending: { zh: "待定", bn: "বাকি", ar: "قيد الانتظار", fr: "En attente" },
  Transcript: {
    zh: "成绩档案",
    bn: "ট্রান্সক্রিপ্ট",
    ar: "السجل الأكاديمي",
    fr: "Relevé complet",
  },
  "The marksheet is generated live from the same rows shown here. If the university has not published a result, the PDF says so instead of printing a blank grade.":
    {
      zh: "成绩单根据这里显示的同一批数据实时生成。大学未公布成绩时，PDF 会如实说明，而不是打印空白等级。",
      bn: "মার্কশিট এখানে দেখানো একই সারি থেকে সরাসরি তৈরি হয়। বিশ্ববিদ্যালয় ফলাফল প্রকাশ না করলে PDF ফাঁকা গ্রেড না ছেপে সেটাই জানায়।",
      ar: "يُولَّد كشف الدرجات مباشرة من الصفوف نفسها المعروضة هنا. وإذا لم تنشر الجامعة نتيجة، يذكر ملف PDF ذلك بدل طباعة تقدير فارغ.",
      fr: "Le relevé est généré en direct à partir des mêmes lignes affichées ici. Si l'université n'a pas publié de résultat, le PDF le dit au lieu d'imprimer une note vide.",
    },
  "Courses published": {
    zh: "已公布课程",
    bn: "প্রকাশিত কোর্স",
    ar: "المقررات المنشورة",
    fr: "Cours publiés",
  },
  Credits: { zh: "学分", bn: "ক্রেডিট", ar: "الساعات", fr: "Crédits" },
  Source: { zh: "来源", bn: "উৎস", ar: "المصدر", fr: "Source" },
  "University record": {
    zh: "大学记录",
    bn: "বিশ্ববিদ্যালয়ের রেকর্ড",
    ar: "سجل الجامعة",
    fr: "Dossier universitaire",
  },
  "Download marksheet PDF": {
    zh: "下载成绩单 PDF",
    bn: "মার্কশিট PDF ডাউনলোড",
    ar: "تنزيل كشف الدرجات PDF",
    fr: "Télécharger le relevé PDF",
  },

  /* ---------- Quiz ---------- */
  "Quiz & online exam": {
    zh: "测验与在线考试",
    bn: "কুইজ ও অনলাইন পরীক্ষা",
    ar: "اختبارات وامتحان إلكتروني",
    fr: "Quiz et examen en ligne",
  },
  "Published quizzes for your classes. Full timed exams are planned for the next version.":
    {
      zh: "你所在班级已发布的测验。完整的限时考试计划在下一版本推出。",
      bn: "আপনার ক্লাসের প্রকাশিত কুইজ। পূর্ণ সময়বদ্ধ পরীক্ষা পরবর্তী সংস্করণে আসবে।",
      ar: "اختبارات منشورة لصفوفك. الامتحانات الموقوتة الكاملة مخطط لها في النسخة القادمة.",
      fr: "Quiz publiés pour vos classes. Les examens chronométrés complets sont prévus pour la prochaine version.",
    },
  "Open work": {
    zh: "待完成任务",
    bn: "চলমান কাজ",
    ar: "الأعمال المفتوحة",
    fr: "Travaux en cours",
  },
  "No quiz is open right now": {
    zh: "目前没有开放的测验",
    bn: "এখন কোনো কুইজ খোলা নেই",
    ar: "لا اختبار مفتوح الآن",
    fr: "Aucun quiz ouvert",
  },
  "When a teacher publishes a quiz it will appear here with its closing time and your score after submission.":
    {
      zh: "老师发布测验后，它会连同截止时间和提交后的分数显示在这里。",
      bn: "শিক্ষক কুইজ প্রকাশ করলে তা শেষ সময় ও জমা দেওয়ার পর আপনার স্কোরসহ এখানে দেখা যাবে।",
      ar: "عند نشر الأستاذ لاختبار سيظهر هنا مع وقت إغلاقه ودرجتك بعد الإرسال.",
      fr: "Quand un enseignant publie un quiz, il apparaît ici avec son heure de clôture et votre score après envoi.",
    },
  Published: { zh: "已发布", bn: "প্রকাশিত", ar: "منشور", fr: "Publié" },
  "Only quizzes released to your class appear.": {
    zh: "只显示发布给你班级的测验。",
    bn: "শুধু আপনার ক্লাসে প্রকাশিত কুইজ দেখা যায়।",
    ar: "تظهر فقط الاختبارات المنشورة لصفك.",
    fr: "Seuls les quiz publiés pour votre classe apparaissent.",
  },
  Timed: { zh: "限时", bn: "সময়বদ্ধ", ar: "موقوت", fr: "Chronométré" },
  "The closing time is shown in Zhengzhou time.": {
    zh: "截止时间按郑州时间显示。",
    bn: "শেষ সময় ঝেংঝো সময়ে দেখানো হয়।",
    ar: "يُعرض وقت الإغلاق بتوقيت تشنغتشو.",
    fr: "L'heure de clôture est affichée à l'heure de Zhengzhou.",
  },
  Scored: { zh: "计分", bn: "স্কোরযুক্ত", ar: "مُدرَّج", fr: "Noté" },
  "Your score is recorded on submission.": {
    zh: "提交后会记录你的分数。",
    bn: "জমা দিলে আপনার স্কোর রেকর্ড হয়।",
    ar: "تُسجَّل درجتك عند الإرسال.",
    fr: "Votre score est enregistré à l'envoi.",
  },
  "Open now": {
    zh: "现在开放",
    bn: "এখন খোলা",
    ar: "مفتوح الآن",
    fr: "Ouvert maintenant",
  },
  "Accepting answers": {
    zh: "接受作答",
    bn: "উত্তর গ্রহণ করছে",
    ar: "يستقبل الإجابات",
    fr: "Réponses acceptées",
  },
  "Nothing to answer right now": {
    zh: "现在没有需要作答的",
    bn: "এখন উত্তরের কিছু নেই",
    ar: "لا شيء للإجابة الآن",
    fr: "Rien à répondre",
  },
  "You have attempted every open quiz. New work will appear here as soon as a teacher publishes it.":
    {
      zh: "所有开放测验你都已经作答。老师发布新任务后会显示在这里。",
      bn: "সব খোলা কুইজে আপনি উত্তর দিয়েছেন। শিক্ষক নতুন কাজ প্রকাশ করলেই এখানে দেখা যাবে।",
      ar: "أجبت على كل اختبار مفتوح. سيظهر العمل الجديد هنا بمجرد نشره.",
      fr: "Vous avez répondu à tous les quiz ouverts. Les nouveaux travaux apparaîtront dès leur publication.",
    },
  "All quizzes": {
    zh: "全部测验",
    bn: "সব কুইজ",
    ar: "كل الاختبارات",
    fr: "Tous les quiz",
  },
  "{n} open": {
    zh: "{n} 个开放",
    bn: "{n}টি খোলা",
    ar: "{n} مفتوح",
    fr: "{n} ouvert(s)",
  },
  "closes {date}": {
    zh: "截止 {date}",
    bn: "শেষ {date}",
    ar: "يُغلق {date}",
    fr: "clôture {date}",
  },
  "Score {a}/{b}": {
    zh: "得分 {a}/{b}",
    bn: "স্কোর {a}/{b}",
    ar: "الدرجة {a}/{b}",
    fr: "Score {a}/{b}",
  },
  Closed: { zh: "已关闭", bn: "বন্ধ", ar: "مغلق", fr: "Fermé" },
  Open: { zh: "开放", bn: "খোলা", ar: "مفتوح", fr: "Ouvrir" },
  "{a} / {b} answered": {
    zh: "已答 {a} / {b}",
    bn: "{b}টির মধ্যে {a}টি উত্তর দেওয়া",
    ar: "أُجيب على {a} من {b}",
    fr: "{a} / {b} répondues",
  },
  mark: { zh: "分", bn: "নম্বর", ar: "درجة", fr: "point" },
  marks: { zh: "分", bn: "নম্বর", ar: "درجات", fr: "points" },
  Submitted: { zh: "已提交", bn: "জমা হয়েছে", ar: "أُرسل", fr: "Envoyé" },
  "Submit quiz": {
    zh: "提交测验",
    bn: "কুইজ জমা দিন",
    ar: "إرسال الاختبار",
    fr: "Envoyer le quiz",
  },
  "Score: {n}": {
    zh: "得分：{n}",
    bn: "স্কোর: {n}",
    ar: "الدرجة: {n}",
    fr: "Score : {n}",
  },
  "Answer every question to submit.": {
    zh: "回答所有问题后才能提交。",
    bn: "জমা দিতে সব প্রশ্নের উত্তর দিন।",
    ar: "أجب عن كل الأسئلة للإرسال.",
    fr: "Répondez à toutes les questions pour envoyer.",
  },

  /* ---------- Notices / alerts ---------- */
  "Class announcements, with read receipts so nothing is missed.": {
    zh: "班级公告，带已读回执，不会遗漏。",
    bn: "ক্লাসের ঘোষণা, পঠিত রসিদসহ যাতে কিছু মিস না হয়।",
    ar: "إعلانات الصف مع إشعارات قراءة حتى لا يفوتك شيء.",
    fr: "Annonces de classe avec accusés de lecture pour ne rien manquer.",
  },
  "{n} published": {
    zh: "已发布 {n} 条",
    bn: "{n}টি প্রকাশিত",
    ar: "{n} منشور",
    fr: "{n} publiée(s)",
  },
  "{n} unread": {
    zh: "{n} 条未读",
    bn: "{n}টি অপঠিত",
    ar: "{n} غير مقروء",
    fr: "{n} non lue(s)",
  },
  "No notices yet": {
    zh: "还没有通知",
    bn: "এখনও কোনো নোটিশ নেই",
    ar: "لا إعلانات بعد",
    fr: "Aucune annonce",
  },
  "When your teacher publishes an announcement for one of your classes it will appear here.":
    {
      zh: "老师为你所在班级发布公告后，会显示在这里。",
      bn: "শিক্ষক আপনার কোনো ক্লাসের জন্য ঘোষণা দিলে তা এখানে দেখা যাবে।",
      ar: "عند نشر الأستاذ إعلانًا لأحد صفوفك سيظهر هنا.",
      fr: "Quand votre enseignant publie une annonce pour l'une de vos classes, elle apparaît ici.",
    },
  Pinned: { zh: "置顶", bn: "পিন করা", ar: "مثبّت", fr: "Épinglée" },
  New: { zh: "新", bn: "নতুন", ar: "جديد", fr: "Nouveau" },
  Read: { zh: "已读", bn: "পঠিত", ar: "مقروء", fr: "Lu" },
  Unread: { zh: "未读", bn: "অপঠিত", ar: "غير مقروء", fr: "Non lu" },
  "Mark as read": {
    zh: "标记为已读",
    bn: "পঠিত হিসেবে চিহ্নিত করুন",
    ar: "تحديد كمقروء",
    fr: "Marquer comme lu",
  },
  "Leave decisions, quiz deadlines and attendance warnings in one place.": {
    zh: "请假审批、测验截止和考勤警告集中在一处。",
    bn: "ছুটির সিদ্ধান্ত, কুইজের সময়সীমা ও উপস্থিতির সতর্কতা এক জায়গায়।",
    ar: "قرارات الإجازة ومواعيد الاختبارات وتحذيرات الحضور في مكان واحد.",
    fr: "Décisions de congé, échéances de quiz et avertissements de présence au même endroit.",
  },
  "{n} alert": {
    zh: "{n} 条提醒",
    bn: "{n}টি সতর্কতা",
    ar: "{n} تنبيه",
    fr: "{n} alerte",
  },
  "{n} alerts": {
    zh: "{n} 条提醒",
    bn: "{n}টি সতর্কতা",
    ar: "{n} تنبيه",
    fr: "{n} alerte(s)",
  },
  "No alerts yet": {
    zh: "还没有提醒",
    bn: "এখনও কোনো সতর্কতা নেই",
    ar: "لا تنبيهات بعد",
    fr: "Aucune alerte",
  },
  "When something needs your attention — a closing quiz, a new notice, a leave decision — it will appear here.":
    {
      zh: "有需要你处理的事情 — 测验即将截止、新通知、请假审批 — 会显示在这里。",
      bn: "কিছুতে আপনার মনোযোগ দরকার হলে — কুইজ শেষ হওয়া, নতুন নোটিশ, ছুটির সিদ্ধান্ত — তা এখানে দেখা যাবে।",
      ar: "عندما يحتاج شيء إلى انتباهك — اختبار يُغلق، إعلان جديد، قرار إجازة — سيظهر هنا.",
      fr: "Quand quelque chose requiert votre attention — un quiz qui se ferme, une annonce, une décision de congé — cela apparaît ici.",
    },
  "Mark all as read": {
    zh: "全部标为已读",
    bn: "সব পঠিত হিসেবে চিহ্নিত করুন",
    ar: "تحديد الكل كمقروء",
    fr: "Tout marquer comme lu",
  },

  /* ---------- EMA ---------- */
  "Ask in plain language. Answers are read from your own record and the official university calendar.":
    {
      zh: "用日常语言提问。答案来自你的个人记录和学校官方日历。",
      bn: "সহজ ভাষায় জিজ্ঞাসা করুন। উত্তর আসে আপনার নিজের রেকর্ড ও বিশ্ববিদ্যালয়ের সরকারি ক্যালেন্ডার থেকে।",
      ar: "اسأل بلغة بسيطة. تُقرأ الإجابات من سجلك الخاص وتقويم الجامعة الرسمي.",
      fr: "Posez votre question simplement. Les réponses proviennent de votre dossier et du calendrier officiel.",
    },
  EMA: { zh: "EMA", bn: "EMA", ar: "EMA", fr: "EMA" },
  "Campus assistant · answers from your own record": {
    zh: "校园助手 · 根据你的记录作答",
    bn: "ক্যাম্পাস সহায়ক · আপনার নিজের রেকর্ড থেকে উত্তর",
    ar: "مساعد الحرم · إجابات من سجلك",
    fr: "Assistant du campus · réponses issues de votre dossier",
  },
  Grounded: {
    zh: "有据可依",
    bn: "রেকর্ডভিত্তিক",
    ar: "مستند إلى سجلك",
    fr: "Fondé sur votre dossier",
  },
  "New chat": {
    zh: "新对话",
    bn: "নতুন চ্যাট",
    ar: "محادثة جديدة",
    fr: "Nouvelle conversation",
  },
  "Good to see you, {name}.": {
    zh: "很高兴见到你，{name}。",
    bn: "আপনাকে দেখে ভালো লাগল, {name}।",
    ar: "سعيد برؤيتك، {name}.",
    fr: "Ravi de vous voir, {name}.",
  },
  "Ask about your attendance, today's classes, the university calendar, quizzes, leave or your course plan.":
    {
      zh: "可以询问考勤、今日课程、校历、测验、请假或课程计划。",
      bn: "উপস্থিতি, আজকের ক্লাস, বিশ্ববিদ্যালয় ক্যালেন্ডার, কুইজ, ছুটি বা কোর্স প্ল্যান নিয়ে জিজ্ঞাসা করুন।",
      ar: "اسأل عن حضورك أو صفوف اليوم أو تقويم الجامعة أو الاختبارات أو الإجازة أو خطتك الدراسية.",
      fr: "Posez des questions sur votre présence, les cours du jour, le calendrier, les quiz, les congés ou votre plan de cours.",
    },
  "What is my attendance?": {
    zh: "我的出勤率是多少？",
    bn: "আমার উপস্থিতি কত?",
    ar: "ما نسبة حضوري؟",
    fr: "Quelle est ma présence ?",
  },
  "Your exact percentage": {
    zh: "精确百分比",
    bn: "সঠিক শতাংশ",
    ar: "نسبتك الدقيقة",
    fr: "Votre pourcentage exact",
  },
  "When is my next class?": {
    zh: "下一节课是什么时候？",
    bn: "আমার পরবর্তী ক্লাস কখন?",
    ar: "متى صفي التالي؟",
    fr: "Quand est mon prochain cours ?",
  },
  "Today's room and time": {
    zh: "今天的教室和时间",
    bn: "আজকের রুম ও সময়",
    ar: "قاعة اليوم ووقته",
    fr: "Salle et heure du jour",
  },
  "What is the next holiday?": {
    zh: "下一个假期是什么时候？",
    bn: "পরবর্তী ছুটি কখন?",
    ar: "ما العطلة القادمة؟",
    fr: "Quel est le prochain jour férié ?",
  },
  "From the official calendar": {
    zh: "来自官方校历",
    bn: "সরকারি ক্যালেন্ডার থেকে",
    ar: "من التقويم الرسمي",
    fr: "D'après le calendrier officiel",
  },
  "How do I download my certificate?": {
    zh: "如何下载我的证明？",
    bn: "আমার সনদ কীভাবে ডাউনলোড করব?",
    ar: "كيف أنزّل شهادتي؟",
    fr: "Comment télécharger mon certificat ?",
  },
  "Step by step": {
    zh: "一步一步",
    bn: "ধাপে ধাপে",
    ar: "خطوة بخطوة",
    fr: "Étape par étape",
  },
  "Ask EMA about your record…": {
    zh: "向 EMA 询问你的记录…",
    bn: "আপনার রেকর্ড নিয়ে EMA-কে জিজ্ঞাসা করুন…",
    ar: "اسأل EMA عن سجلك…",
    fr: "Interrogez EMA sur votre dossier…",
  },
  "reading your record": {
    zh: "正在读取你的记录",
    bn: "আপনার রেকর্ড পড়ছে",
    ar: "يقرأ سجلك",
    fr: "lecture de votre dossier",
  },
  "EMA reads your record and the official university calendar. It can be wrong about wording, so confirm deadlines in Notices. Enter sends, Shift+Enter adds a line.":
    {
      zh: "EMA 会读取你的记录和学校官方校历。措辞可能有误，截止时间请以通知为准。Enter 发送，Shift+Enter 换行。",
      bn: "EMA আপনার রেকর্ড ও বিশ্ববিদ্যালয়ের সরকারি ক্যালেন্ডার পড়ে। শব্দচয়নে ভুল হতে পারে, তাই সময়সীমা নোটিশে যাচাই করুন। Enter পাঠায়, Shift+Enter নতুন লাইন।",
      ar: "يقرأ EMA سجلك وتقويم الجامعة الرسمي. قد يخطئ في الصياغة، لذا تحقق من المواعيد في الإعلانات. Enter للإرسال وShift+Enter لسطر جديد.",
      fr: "EMA lit votre dossier et le calendrier officiel. Il peut se tromper sur la formulation ; vérifiez les échéances dans les annonces. Entrée envoie, Maj+Entrée ajoute une ligne.",
    },
  "Send question": {
    zh: "发送问题",
    bn: "প্রশ্ন পাঠান",
    ar: "إرسال السؤال",
    fr: "Envoyer la question",
  },
  "I could not reach the campus record just now. Please try again in a moment, or check the Attendance and Routine pages directly.":
    {
      zh: "刚才无法读取校园记录。请稍后重试，或直接查看考勤和课程表页面。",
      bn: "এইমাত্র ক্যাম্পাস রেকর্ডে পৌঁছানো যায়নি। একটু পরে আবার চেষ্টা করুন, বা সরাসরি উপস্থিতি ও রুটিন পৃষ্ঠা দেখুন।",
      ar: "تعذّر الوصول إلى سجل الحرم الآن. أعد المحاولة بعد قليل، أو راجع صفحتي الحضور والجدول مباشرة.",
      fr: "Impossible d'atteindre le dossier du campus. Réessayez dans un instant ou consultez directement les pages Présence et Emploi du temps.",
    },

  /* ---------- Map ---------- */
  "{university} only. Live location is opt-in and stays on your device.": {
    zh: "仅限 {university}。实时位置需主动开启，并保留在你的设备上。",
    bn: "শুধু {university}। লাইভ অবস্থান ঐচ্ছিক এবং আপনার ডিভাইসেই থাকে।",
    ar: "{university} فقط. الموقع المباشر اختياري ويبقى على جهازك.",
    fr: "{university} uniquement. La position en direct est facultative et reste sur votre appareil.",
  },
  "Interactive map": {
    zh: "交互地图",
    bn: "ইন্টারঅ্যাকটিভ ম্যাপ",
    ar: "خريطة تفاعلية",
    fr: "Carte interactive",
  },
  "{n} buildings": {
    zh: "{n} 栋建筑",
    bn: "{n}টি ভবন",
    ar: "{n} مبنى",
    fr: "{n} bâtiments",
  },
  "No building markers yet": {
    zh: "还没有建筑标记",
    bn: "এখনও ভবনের মার্কার নেই",
    ar: "لا علامات مبانٍ بعد",
    fr: "Pas encore de repères de bâtiments",
  },
  "Classroom markers appear once verified coordinates are added to campus_buildings. Until then the map still shows the campus and your own position. [need from NK]":
    {
      zh: "核实坐标加入 campus_buildings 后会显示教室标记。在此之前地图仍显示校园和你的位置。[need from NK]",
      bn: "যাচাইকৃত কোঅর্ডিনেট campus_buildings-এ যোগ হলে ক্লাসরুম মার্কার দেখা যাবে। ততক্ষণ ম্যাপে ক্যাম্পাস ও আপনার অবস্থান দেখা যাবে। [need from NK]",
      ar: "تظهر علامات القاعات بعد إضافة إحداثيات موثّقة إلى campus_buildings. حتى ذلك الحين تعرض الخريطة الحرم وموقعك. [need from NK]",
      fr: "Les repères de salles apparaissent une fois des coordonnées vérifiées ajoutées à campus_buildings. D'ici là, la carte montre le campus et votre position. [need from NK]",
    },
  "Saved map — works offline": {
    zh: "离线地图 — 可离线使用",
    bn: "সংরক্ষিত ম্যাপ — অফলাইনে কাজ করে",
    ar: "خريطة محفوظة — تعمل دون اتصال",
    fr: "Carte enregistrée — fonctionne hors ligne",
  },
  "Zhengzhou University main campus, saved locally so the map still opens when a tile server is unreachable. Map data © OpenStreetMap contributors.":
    {
      zh: "郑州大学主校区，本地保存，瓦片服务器不可达时地图仍可打开。地图数据 © OpenStreetMap 贡献者。",
      bn: "ঝেংঝো বিশ্ববিদ্যালয়ের মূল ক্যাম্পাস, লোকালি সংরক্ষিত যাতে টাইল সার্ভারে পৌঁছানো না গেলেও ম্যাপ খোলে। ম্যাপ ডেটা © OpenStreetMap অবদানকারীরা।",
      ar: "الحرم الرئيسي لجامعة تشنغتشو، محفوظ محليًا ليفتح عند تعذّر خادم البلاطات. بيانات الخريطة © مساهمو OpenStreetMap.",
      fr: "Campus principal de l'université de Zhengzhou, enregistré localement pour que la carte s'ouvre même si le serveur de tuiles est inaccessible. Données © contributeurs OpenStreetMap.",
    },
  "Use my location": {
    zh: "使用我的位置",
    bn: "আমার অবস্থান ব্যবহার করুন",
    ar: "استخدم موقعي",
    fr: "Utiliser ma position",
  },
  "Place me on the map": {
    zh: "在地图上标记我",
    bn: "ম্যাপে আমাকে রাখুন",
    ar: "ضعني على الخريطة",
    fr: "Me placer sur la carte",
  },
  "Recentre campus": {
    zh: "回到校园中心",
    bn: "ক্যাম্পাসে ফিরুন",
    ar: "إعادة التمركز على الحرم",
    fr: "Recentrer le campus",
  },
  "Tap your position on the map. This pin never leaves your device.": {
    zh: "在地图上点出你的位置。此标记不会离开你的设备。",
    bn: "ম্যাপে আপনার অবস্থানে ট্যাপ করুন। এই পিন আপনার ডিভাইস ছাড়ে না।",
    ar: "اضغط على موقعك في الخريطة. هذه العلامة لا تغادر جهازك.",
    fr: "Touchez votre position sur la carte. Ce repère ne quitte jamais votre appareil.",
  },
  "Tap the map to place your location.": {
    zh: "点击地图标记你的位置。",
    bn: "মানচিত্রে ক্লিক করে আপনার অবস্থান বসান।",
    ar: "انقر على الخريطة لتحديد موقعك.",
    fr: "Cliquez sur la carte pour placer votre position.",
  },
  "Location is opt-in. It is read once and never stored.": {
    zh: "位置需主动开启，只读取一次，从不保存。",
    bn: "অবস্থান ঐচ্ছিক। একবার পড়া হয় এবং কখনও সংরক্ষণ করা হয় না।",
    ar: "الموقع اختياري. يُقرأ مرة واحدة ولا يُحفظ.",
    fr: "La position est facultative. Elle est lue une fois et jamais conservée.",
  },
  "You — not stored": {
    zh: "你 — 未保存",
    bn: "আপনি — সংরক্ষিত নয়",
    ar: "أنت — غير محفوظ",
    fr: "Vous — non conservé",
  },
  "Location found (±{n} m).": {
    zh: "已定位（±{n} 米）。",
    bn: "অবস্থান পাওয়া গেছে (±{n} মি)।",
    ar: "تم تحديد الموقع (±{n} م).",
    fr: "Position trouvée (±{n} m).",
  },
  "Location placed. Choose a destination from the list.": {
    zh: "位置已标记。请从列表中选择目的地。",
    bn: "অবস্থান বসানো হয়েছে। তালিকা থেকে গন্তব্য বেছে নিন।",
    ar: "تم تحديد الموقع. اختر وجهة من القائمة.",
    fr: "Position placée. Choisissez une destination dans la liste.",
  },
  "Location found (±{n} m). Shown only on this device.": {
    zh: "已找到位置（±{n} 米）。仅在此设备显示。",
    bn: "অবস্থান পাওয়া গেছে (±{n} মি)। শুধু এই ডিভাইসে দেখানো হচ্ছে।",
    ar: "تم العثور على الموقع (±{n} م). يُعرض على هذا الجهاز فقط.",
    fr: "Position trouvée (±{n} m). Affichée uniquement sur cet appareil.",
  },
  Buildings: { zh: "建筑", bn: "ভবন", ar: "المباني", fr: "Bâtiments" },
  Directions: {
    zh: "路线",
    bn: "দিকনির্দেশ",
    ar: "الاتجاهات",
    fr: "Itinéraire",
  },
  Walking: { zh: "步行", bn: "হাঁটা", ar: "سيرًا", fr: "À pied" },
  "E-bike": {
    zh: "电动车",
    bn: "ই-বাইক",
    ar: "دراجة كهربائية",
    fr: "Vélo électrique",
  },
  "Where to?": {
    zh: "去哪里？",
    bn: "কোথায় যাবেন?",
    ar: "إلى أين؟",
    fr: "Destination ?",
  },
  "Tap the map to choose a destination, or pick a building.": {
    zh: "点地图选择目的地，或选择一栋建筑。",
    bn: "গন্তব্য বাছতে ম্যাপে ট্যাপ করুন, বা একটি ভবন বাছুন।",
    ar: "اضغط على الخريطة لاختيار وجهة، أو اختر مبنى.",
    fr: "Touchez la carte pour choisir une destination, ou sélectionnez un bâtiment.",
  },
  "Clear route": {
    zh: "清除路线",
    bn: "রুট মুছুন",
    ar: "مسح المسار",
    fr: "Effacer l'itinéraire",
  },
  "Route unavailable. The map still works; try again.": {
    zh: "路线服务不可用。地图仍可使用，请重试。",
    bn: "রুট পাওয়া যায়নি। ম্যাপ কাজ করছে; আবার চেষ্টা করুন।",
    ar: "المسار غير متاح. الخريطة تعمل؛ أعد المحاولة.",
    fr: "Itinéraire indisponible. La carte fonctionne ; réessayez.",
  },
  "{distance} · about {time}": {
    zh: "{distance} · 约 {time}",
    bn: "{distance} · প্রায় {time}",
    ar: "{distance} · نحو {time}",
    fr: "{distance} · environ {time}",
  },
  "Destination set. Choose walking or e-bike.": {
    zh: "目的地已设定。选择步行或电动车。",
    bn: "গন্তব্য নির্ধারিত। হাঁটা বা ই-বাইক বাছুন।",
    ar: "تم تحديد الوجهة. اختر السير أو الدراجة الكهربائية.",
    fr: "Destination définie. Choisissez à pied ou vélo électrique.",
  },
  "Zhengzhou University main campus map, OpenStreetMap contributors": {
    zh: "郑州大学主校区地图，OpenStreetMap 贡献者",
    bn: "ঝেংঝো বিশ্ববিদ্যালয়ের মূল ক্যাম্পাস ম্যাপ, OpenStreetMap অবদানকারীরা",
    ar: "خريطة الحرم الرئيسي لجامعة تشنغتشو، مساهمو OpenStreetMap",
    fr: "Carte du campus principal de l'université de Zhengzhou, contributeurs OpenStreetMap",
  },
  "Building names are in English. Map tiles come from OpenStreetMap and keep their local labels.":
    {
      zh: "建筑名称使用英文。地图瓦片来自 OpenStreetMap，保留当地标签。",
      bn: "ভবনের নাম ইংরেজিতে। ম্যাপ টাইল OpenStreetMap থেকে আসে এবং স্থানীয় লেবেল রাখে।",
      ar: "أسماء المباني بالإنجليزية. بلاطات الخريطة من OpenStreetMap وتحتفظ بتسمياتها المحلية.",
      fr: "Les noms des bâtiments sont en anglais. Les tuiles viennent d'OpenStreetMap et gardent leurs libellés locaux.",
    },
  "Search a building": {
    zh: "搜索建筑",
    bn: "ভবন খুঁজুন",
    ar: "ابحث عن مبنى",
    fr: "Rechercher un bâtiment",
  },
  Destination: { zh: "目的地", bn: "গন্তব্য", ar: "الوجهة", fr: "Destination" },
  "Your location": {
    zh: "你的位置",
    bn: "আপনার অবস্থান",
    ar: "موقعك",
    fr: "Votre position",
  },
  Route: { zh: "路线", bn: "রুট", ar: "المسار", fr: "Itinéraire" },
  "Choose on map": {
    zh: "在地图上选择",
    bn: "ম্যাপে বাছুন",
    ar: "اختر على الخريطة",
    fr: "Choisir sur la carte",
  },
  "Pinned by hand. This is your guess, not a GPS reading, and it stays on this device.":
    {
      zh: "手动放置的位置。这是你的估计，不是 GPS 读数，只保留在此设备上。",
      bn: "হাতে বসানো অবস্থান। এটি আপনার অনুমান, GPS রিডিং নয়, এবং শুধু এই ডিভাইসে থাকে।",
      ar: "موقع مثبّت يدويًا. هذا تقديرك لا قراءة GPS، ويبقى على هذا الجهاز.",
      fr: "Position placée à la main. C'est votre estimation, pas une lecture GPS, et elle reste sur cet appareil.",
    },
  "Tap the map to place yourself. Nothing is uploaded.": {
    zh: "点地图放置你的位置。不会上传任何内容。",
    bn: "নিজের অবস্থান বসাতে ম্যাপে ট্যাপ করুন। কিছুই আপলোড হয় না।",
    ar: "اضغط على الخريطة لتحديد موقعك. لا يُرسل شيء.",
    fr: "Touchez la carte pour vous placer. Rien n'est envoyé.",
  },
  "Cancel placing": {
    zh: "取消放置",
    bn: "বসানো বাতিল",
    ar: "إلغاء التثبيت",
    fr: "Annuler le placement",
  },
  "This browser has no location API. Tap “Place me on the map” instead.": {
    zh: "此浏览器没有定位接口。请改用“在地图上标记我”。",
    bn: "এই ব্রাউজারে অবস্থান API নেই। বদলে “ম্যাপে আমাকে রাখুন” চাপুন।",
    ar: "لا يوفّر هذا المتصفح واجهة تحديد موقع. استخدم «ضعني على الخريطة».",
    fr: "Ce navigateur n'offre pas d'API de localisation. Utilisez « Me placer sur la carte ».",
  },
  "Browsers only allow location on https:// or localhost. This page is on a plain connection, so live location is blocked — use “Place me on the map”.":
    {
      zh: "浏览器只允许在 https:// 或 localhost 上定位。本页是普通连接，实时定位被阻止 — 请用“在地图上标记我”。",
      bn: "ব্রাউজার শুধু https:// বা localhost-এ অবস্থান দেয়। এই পৃষ্ঠাটি সাধারণ সংযোগে, তাই লাইভ অবস্থান বন্ধ — “ম্যাপে আমাকে রাখুন” ব্যবহার করুন।",
      ar: "لا تسمح المتصفحات بالموقع إلا على https:// أو localhost. هذه الصفحة على اتصال عادي، لذا الموقع المباشر محظور — استخدم «ضعني على الخريطة».",
      fr: "Les navigateurs n'autorisent la localisation qu'en https:// ou sur localhost. Cette page est en connexion simple : la position en direct est bloquée — utilisez « Me placer sur la carte ».",
    },
  "Asking the browser for one location reading…": {
    zh: "正在向浏览器请求一次定位…",
    bn: "ব্রাউজারের কাছে একবার অবস্থান চাওয়া হচ্ছে…",
    ar: "يُطلب من المتصفح قراءة موقع واحدة…",
    fr: "Demande d'une seule lecture de position au navigateur…",
  },
  "Location is blocked for this site. Open the padlock in the address bar → Site settings → Location → Allow, then reload. You can also place yourself on the map now.":
    {
      zh: "本站点的定位被阻止。打开地址栏的锁形图标 → 网站设置 → 位置 → 允许，然后刷新。你也可以现在就在地图上放置自己。",
      bn: "এই সাইটের অবস্থান ব্লক করা। অ্যাড্রেস বারের তালা খুলুন → সাইট সেটিংস → অবস্থান → অনুমতি দিন, তারপর রিলোড করুন। এখনই ম্যাপে নিজেকে বসাতেও পারেন।",
      ar: "الموقع محظور لهذا الموقع. افتح القفل في شريط العنوان ← إعدادات الموقع ← الموقع ← السماح ثم أعد التحميل. ويمكنك أيضًا تثبيت موقعك على الخريطة الآن.",
      fr: "La localisation est bloquée pour ce site. Ouvrez le cadenas de la barre d'adresse → Paramètres du site → Position → Autoriser, puis rechargez. Vous pouvez aussi vous placer sur la carte maintenant.",
    },
  "Precise location did not answer. Trying a coarse reading…": {
    zh: "精确定位没有响应。正在尝试粗略定位…",
    bn: "সঠিক অবস্থান সাড়া দেয়নি। মোটামুটি রিডিং চেষ্টা করা হচ্ছে…",
    ar: "لم يستجب الموقع الدقيق. تُجرّب قراءة تقريبية…",
    fr: "La position précise n'a pas répondu. Essai d'une lecture approximative…",
  },
  "You declined the location prompt. Allow it in the address bar and press again — or place yourself on the map by hand.":
    {
      zh: "你拒绝了定位请求。请在地址栏允许后再次按下 — 或者手动在地图上放置自己。",
      bn: "আপনি অবস্থানের অনুমতি দেননি। অ্যাড্রেস বারে অনুমতি দিয়ে আবার চাপুন — অথবা হাতে ম্যাপে নিজেকে বসান।",
      ar: "رفضت طلب الموقع. اسمح به من شريط العنوان واضغط مرة أخرى — أو ثبّت موقعك على الخريطة يدويًا.",
      fr: "Vous avez refusé la demande de position. Autorisez-la dans la barre d'adresse et appuyez à nouveau — ou placez-vous à la main sur la carte.",
    },
  "The browser could not get a location from this network. This is common in mainland China, where the network location service is often unreachable. Tap “Place me on the map” — it works offline and is not stored.":
    {
      zh: "浏览器无法从此网络获取位置。这在中国大陆很常见，网络定位服务常常不可达。请点“在地图上标记我”——它可离线使用，也不会被保存。",
      bn: "এই নেটওয়ার্ক থেকে ব্রাউজার অবস্থান পায়নি। মূল ভূখণ্ড চীনে এটি সাধারণ, নেটওয়ার্ক অবস্থান সেবা প্রায়ই পৌঁছায় না। “ম্যাপে আমাকে রাখুন” চাপুন — এটি অফলাইনেও কাজ করে এবং সংরক্ষিত হয় না।",
      ar: "تعذّر على المتصفح الحصول على موقع من هذه الشبكة. هذا شائع في الصين القارية حيث خدمة الموقع الشبكي كثيرًا ما تكون غير متاحة. اضغط «ضعني على الخريطة» — يعمل دون اتصال ولا يُحفظ.",
      fr: "Le navigateur n'a pas obtenu de position sur ce réseau. C'est courant en Chine continentale, où le service de localisation réseau est souvent injoignable. Touchez « Me placer sur la carte » — cela fonctionne hors ligne et n'est pas conservé.",
    },
  "Location timed out. Try again near a window, or place yourself on the map by hand.":
    {
      zh: "定位超时。请在窗边重试，或手动在地图上放置自己。",
      bn: "অবস্থান সময় শেষ। জানালার কাছে আবার চেষ্টা করুন, বা হাতে ম্যাপে নিজেকে বসান।",
      ar: "انتهت مهلة الموقع. أعد المحاولة قرب نافذة، أو ثبّت موقعك على الخريطة يدويًا.",
      fr: "La localisation a expiré. Réessayez près d'une fenêtre, ou placez-vous à la main sur la carte.",
    },
  "The map library could not load on this network. The saved map below still works.":
    {
      zh: "地图库无法在此网络加载。下方的保存地图仍然可用。",
      bn: "এই নেটওয়ার্কে ম্যাপ লাইব্রেরি লোড হয়নি। নিচের সংরক্ষিত ম্যাপ কাজ করবে।",
      ar: "تعذّر تحميل مكتبة الخريطة على هذه الشبكة. الخريطة المحفوظة أدناه تعمل.",
      fr: "La bibliothèque de cartes n'a pas pu se charger sur ce réseau. La carte enregistrée ci-dessous fonctionne.",
    },
  "Use my location first, then choose where you are going.": {
    zh: "先使用我的位置，然后选择你要去的地方。",
    bn: "আগে আমার অবস্থান ব্যবহার করুন, তারপর গন্তব্য বাছুন।",
    ar: "استخدم موقعي أولًا ثم اختر وجهتك.",
    fr: "Utilisez d'abord ma position, puis choisissez votre destination.",
  },
  "Finding a walking route…": {
    zh: "正在查找步行路线…",
    bn: "হাঁটার রুট খোঁজা হচ্ছে…",
    ar: "يُبحث عن مسار للمشي…",
    fr: "Recherche d'un itinéraire à pied…",
  },
  "Finding an e-bike route…": {
    zh: "正在查找电动车路线…",
    bn: "ই-বাইক রুট খোঁজা হচ্ছে…",
    ar: "يُبحث عن مسار للدراجة الكهربائية…",
    fr: "Recherche d'un itinéraire à vélo électrique…",
  },
  "No route found between these two points. Try a closer destination.": {
    zh: "这两点之间没有找到路线。请试试更近的目的地。",
    bn: "এই দুই বিন্দুর মধ্যে রুট পাওয়া যায়নি। কাছের গন্তব্য চেষ্টা করুন।",
    ar: "لم يُعثر على مسار بين هاتين النقطتين. جرّب وجهة أقرب.",
    fr: "Aucun itinéraire entre ces deux points. Essayez une destination plus proche.",
  },
  "Route ready. The line is a suggestion from OpenStreetMap.": {
    zh: "路线已就绪。这条线是 OpenStreetMap 的建议。",
    bn: "রুট প্রস্তুত। লাইনটি OpenStreetMap-এর একটি পরামর্শ।",
    ar: "المسار جاهز. الخط اقتراح من OpenStreetMap.",
    fr: "Itinéraire prêt. La ligne est une suggestion d'OpenStreetMap.",
  },
  minute: { zh: "分钟", bn: "মিনিট", ar: "دقيقة", fr: "minute" },
  "Find your way around {university}. Walking and e-bike directions, and your position on your device only.":
    {
      zh: "在 {university} 找到方向。步行与电动车路线，位置仅保留在你的设备上。",
      bn: "{university}-এ পথ খুঁজুন। হাঁটা ও ই-বাইক রুট, আর আপনার অবস্থান শুধু আপনার ডিভাইসে।",
      ar: "اعثر على طريقك في {university}. اتجاهات للمشي والدراجة الكهربائية، وموقعك على جهازك فقط.",
      fr: "Repérez-vous sur le campus de {university}. Itinéraires à pied et à vélo électrique ; votre position reste sur votre appareil.",
    },
  "English building names are drawn by AcademiA+. The OpenStreetMap tiles underneath keep their original place labels; only named buildings with a confirmed position get an English label.":
    {
      zh: "英文建筑名称由 AcademiA+ 绘制。底层的 OpenStreetMap 瓦片保留原始地名标签；只有位置已确认的建筑才会有英文标签。",
      bn: "ইংরেজি ভবনের নাম AcademiA+ নিজেই আঁকে। নিচের OpenStreetMap টাইলগুলো মূল স্থানের নামই রাখে; যেসব ভবনের অবস্থান নিশ্চিত, শুধু সেগুলোতেই ইংরেজি লেবেল দেখা যায়।",
      ar: "أسماء المباني الإنجليزية ترسمها AcademiA+. تحتفظ بلاطات OpenStreetMap بتسمياتها الأصلية؛ ولا تحصل على تسمية إنجليزية إلا المباني ذات الموقع المؤكد.",
      fr: "Les noms anglais des bâtiments sont dessinés par AcademiA+. Les tuiles OpenStreetMap conservent leurs libellés d'origine ; seuls les bâtiments dont la position est confirmée reçoivent un libellé anglais.",
    },
  "English names": {
    zh: "英文名称",
    bn: "ইংরেজি নাম",
    ar: "أسماء إنجليزية",
    fr: "Noms anglais",
  },
  "Search a building or room": {
    zh: "搜索建筑或教室",
    bn: "ভবন বা রুম খুঁজুন",
    ar: "ابحث عن مبنى أو قاعة",
    fr: "Rechercher un bâtiment ou une salle",
  },
  "Show on map": {
    zh: "在地图上显示",
    bn: "ম্যাপে দেখান",
    ar: "أظهر على الخريطة",
    fr: "Afficher sur la carte",
  },
  "Confirm position": {
    zh: "确认位置",
    bn: "অবস্থান নিশ্চিত করুন",
    ar: "تأكيد الموقع",
    fr: "Confirmer la position",
  },
  "Tap the map now…": {
    zh: "现在点地图…",
    bn: "এখন ম্যাপে ট্যাপ করুন…",
    ar: "اضغط الخريطة الآن…",
    fr: "Touchez la carte maintenant…",
  },
  "Tap the middle of {name} on the map.": {
    zh: "点地图上 {name} 的中心。",
    bn: "ম্যাপে {name}-এর মাঝখানে ট্যাপ করুন।",
    ar: "اضغط منتصف {name} على الخريطة.",
    fr: "Touchez le centre de {name} sur la carte.",
  },
  "Position noted for {name}. Copy it when you are ready.": {
    zh: "已记录 {name} 的位置。准备好后即可复制。",
    bn: "{name}-এর অবস্থান লেখা হলো। প্রস্তুত হলে কপি করুন।",
    ar: "سُجّل موقع {name}. انسخه عندما تكون جاهزًا.",
    fr: "Position notée pour {name}. Copiez-la quand vous êtes prêt.",
  },
  "Check on OpenStreetMap": {
    zh: "在 OpenStreetMap 上核对",
    bn: "OpenStreetMap-এ মিলিয়ে দেখুন",
    ar: "تحقق على OpenStreetMap",
    fr: "Vérifier sur OpenStreetMap",
  },
  "No building matches that search.": {
    zh: "没有匹配该搜索的建筑。",
    bn: "এই খোঁজের সাথে কোনো ভবন মেলেনি।",
    ar: "لا يوجد مبنى يطابق هذا البحث.",
    fr: "Aucun bâtiment ne correspond à cette recherche.",
  },
  "Positions you confirm stay in this browser. Copy them into the campus data to place the markers for everyone.":
    {
      zh: "你确认的位置只保存在此浏览器中。将它们复制到校园数据中，即可为所有人放置标记。",
      bn: "আপনার নিশ্চিত করা অবস্থান এই ব্রাউজারেই থাকে। সবার জন্য মার্কার বসাতে সেগুলো ক্যাম্পাস ডেটায় কপি করুন।",
      ar: "المواقع التي تؤكدها تبقى في هذا المتصفح. انسخها إلى بيانات الحرم لتظهر العلامات للجميع.",
      fr: "Les positions que vous confirmez restent dans ce navigateur. Copiez-les dans les données du campus pour afficher les repères pour tous.",
    },
  "Copy {n} confirmed positions": {
    zh: "复制 {n} 个已确认位置",
    bn: "{n}টি নিশ্চিত অবস্থান কপি করুন",
    ar: "نسخ {n} موقعًا مؤكدًا",
    fr: "Copier {n} positions confirmées",
  },
  "Campus places": {
    zh: "校园地点",
    bn: "ক্যাম্পাসের জায়গা",
    ar: "أماكن الحرم",
    fr: "Lieux du campus",
  },
  Teaching: {
    zh: "教学",
    bn: "শিক্ষণ",
    ar: "التدريس",
    fr: "Enseignement",
  },
  Dining: { zh: "餐饮", bn: "খাবার", ar: "المطاعم", fr: "Restauration" },
  Sports: { zh: "体育", bn: "ক্রীড়া", ar: "الرياضة", fr: "Sport" },
  Landmarks: { zh: "地标", bn: "ল্যান্ডমার্ক", ar: "المعالم", fr: "Lieux" },
  Services: { zh: "服务", bn: "সেবা", ar: "الخدمات", fr: "Services" },
  Go: { zh: "出发", bn: "যাও", ar: "اذهب", fr: "Aller" },
  "{n} on the map": {
    zh: "地图上 {n} 个",
    bn: "ম্যাপে {n}টি",
    ar: "{n} على الخريطة",
    fr: "{n} sur la carte",
  },
  "Search a building, place or room": {
    zh: "搜索建筑、地点或教室",
    bn: "ভবন, জায়গা বা রুম খুঁজুন",
    ar: "ابحث عن مبنى أو مكان أو قاعة",
    fr: "Rechercher un bâtiment, un lieu ou une salle",
  },
  "Show {n} more": {
    zh: "再显示 {n} 个",
    bn: "আরও {n}টি দেখান",
    ar: "عرض {n} أخرى",
    fr: "Afficher {n} de plus",
  },
  "Not placed yet": {
    zh: "尚未定位",
    bn: "এখনও বসানো হয়নি",
    ar: "لم يُحدَّد موقعه بعد",
    fr: "Pas encore placé",
  },
  "Set its position": {
    zh: "设定它的位置",
    bn: "এর অবস্থান ঠিক করুন",
    ar: "حدّد موقعه",
    fr: "Définir sa position",
  },
  "Nothing selected yet": {
    zh: "尚未选择",
    bn: "এখনও কিছু বাছা হয়নি",
    ar: "لم يُختر شيء بعد",
    fr: "Rien de sélectionné",
  },
  "Use my location first, then choose a place from the list below.": {
    zh: "先使用我的位置，然后从下面的列表中选择一个地点。",
    bn: "আগে আমার অবস্থান ব্যবহার করুন, তারপর নিচের তালিকা থেকে একটি জায়গা বাছুন।",
    ar: "استخدم موقعي أولًا ثم اختر مكانًا من القائمة أدناه.",
    fr: "Utilisez d'abord ma position, puis choisissez un lieu dans la liste ci-dessous.",
  },
  "Building positions come from OpenStreetMap, so each pin sits on the real footprint. The tiles underneath keep their original place labels; the English names are drawn by AcademiA+.":
    {
      zh: "建筑位置来自 OpenStreetMap，因此每个标记都落在真实轮廓上。底层的瓦片保留原始地名标签；英文名称由 AcademiA+ 绘制。",
      bn: "ভবনের অবস্থান OpenStreetMap থেকে, তাই প্রতিটি মার্কার আসল ফুটপ্রিন্টে বসে। নিচের টাইলগুলো নিজের স্থানের নামই রাখে; ইংরেজি নাম AcademiA+ আঁকে।",
      ar: "مواضع المباني مأخوذة من OpenStreetMap، لذا تقع كل علامة على البصمة الحقيقية. تحتفظ البلاطات بتسمياتها الأصلية؛ والأسماء الإنجليزية ترسمها AcademiA+.",
      fr: "Les positions des bâtiments viennent d'OpenStreetMap : chaque repère se place sur l'empreinte réelle. Les tuiles conservent leurs libellés d'origine ; les noms anglais sont dessinés par AcademiA+.",
    },
  "Results are not invented here. They appear once your university publishes the official records.":
    {
      zh: "这里不会编造成绩。大学发布官方记录后，成绩才会显示。",
      bn: "এখানে ফলাফল বানানো হয় না। বিশ্ববিদ্যালয় সরকারি রেকর্ড প্রকাশ করলেই ফলাফল দেখা যাবে।",
      ar: "لا تُختلق النتائج هنا. تظهر فور نشر جامعتك للسجلات الرسمية.",
      fr: "Les résultats ne sont pas inventés ici. Ils apparaissent dès que votre université publie les relevés officiels.",
    },
  "The plan needs the official semester course list for your department. Nothing is filled in with guessed courses.":
    {
      zh: "该计划需要你所在院系的官方学期课程列表，不会用猜测的课程填充。",
      bn: "এই প্ল্যানের জন্য আপনার বিভাগের সরকারি সেমিস্টার কোর্স তালিকা দরকার। অনুমানের কোনো কোর্স যোগ করা হয় না।",
      ar: "تحتاج الخطة إلى قائمة المقررات الرسمية للفصل في قسمك. لا تُضاف مقررات مُخمّنة.",
      fr: "Le plan nécessite la liste officielle des cours du semestre de votre département. Aucun cours n'est deviné.",
    },
  "Bike paths, not e-bike law: the route uses OpenStreetMap's bicycle profile. Check campus rules before riding.":
    {
      zh: "这是自行车路网，不是电动车法规：路线使用 OpenStreetMap 的自行车配置。骑行前请确认校园规定。",
      bn: "এটি সাইকেল পথ, ই-বাইক আইন নয়: রুটটি OpenStreetMap-এর বাইসাইকেল প্রোফাইল ব্যবহার করে। চালানোর আগে ক্যাম্পাসের নিয়ম দেখুন।",
      ar: "مسارات دراجات لا قوانين دراجات كهربائية: يستخدم المسار ملف OpenStreetMap للدراجات. تحقق من قواعد الحرم قبل القيادة.",
      fr: "Pistes cyclables, pas réglementation des vélos électriques : l'itinéraire utilise le profil vélo d'OpenStreetMap. Vérifiez le règlement du campus.",
    },
  "Tap a building or the map to set a destination.": {
    zh: "点一栋建筑或地图来设定目的地。",
    bn: "গন্তব্য ঠিক করতে একটি ভবন বা ম্যাপে ট্যাপ করুন।",
    ar: "اضغط مبنى أو الخريطة لتحديد وجهة.",
    fr: "Touchez un bâtiment ou la carte pour définir une destination.",
  },
  "Waiting for verified coordinates": {
    zh: "等待核实坐标",
    bn: "যাচাইকৃত কোঅর্ডিনেটের অপেক্ষায়",
    ar: "في انتظار إحداثيات موثّقة",
    fr: "En attente de coordonnées vérifiées",
  },
  "Name only, from the official timetable": {
    zh: "仅名称，来自官方课程表",
    bn: "শুধু নাম, সরকারি রুটিন থেকে",
    ar: "الاسم فقط، من الجدول الرسمي",
    fr: "Nom seul, d'après l'emploi du temps officiel",
  },
  "Coordinates for each building still need to be confirmed, so only the names are listed. Tap the map to copy a point. [need from NK]":
    {
      zh: "每栋建筑的坐标仍需确认，因此只列出名称。点地图可复制一个点。[need from NK]",
      bn: "প্রতিটি ভবনের কোঅর্ডিনেট এখনও নিশ্চিত করতে হবে, তাই শুধু নাম দেওয়া আছে। একটি বিন্দু কপি করতে ম্যাপে ট্যাপ করুন। [need from NK]",
      ar: "إحداثيات كل مبنى تحتاج إلى تأكيد، لذا تُعرض الأسماء فقط. اضغط الخريطة لنسخ نقطة. [need from NK]",
      fr: "Les coordonnées de chaque bâtiment restent à confirmer ; seuls les noms sont listés. Touchez la carte pour copier un point. [need from NK]",
    },
  "Copy coordinates": {
    zh: "复制坐标",
    bn: "কোঅর্ডিনেট কপি",
    ar: "نسخ الإحداثيات",
    fr: "Copier les coordonnées",
  },
  Copied: { zh: "已复制", bn: "কপি হয়েছে", ar: "تم النسخ", fr: "Copié" },

  /* ---------- Course plan / leave extras ---------- */
  leave: { zh: "请假", bn: "ছুটি", ar: "إجازة", fr: "congé" },
  Approved: { zh: "已批准", bn: "অনুমোদিত", ar: "مقبول", fr: "Approuvée" },
  Rejected: { zh: "已拒绝", bn: "প্রত্যাখ্যাত", ar: "مرفوض", fr: "Refusée" },
  department: { zh: "院系", bn: "বিভাগ", ar: "القسم", fr: "département" },
  Programme: { zh: "培养计划", bn: "প্রোগ্রাম", ar: "البرنامج", fr: "Programme" },
  Holiday: { zh: "假期", bn: "ছুটি", ar: "عطلة", fr: "Jour férié" },
  "Review / exam": {
    zh: "复习 / 考试",
    bn: "রিভিউ / পরীক্ষা",
    ar: "مراجعة / امتحان",
    fr: "Révision / examen",
  },

  /* ---------- Staff consoles ---------- */
  Overview: {
    zh: "概览",
    bn: "সারসংক্ষেপ",
    ar: "نظرة عامة",
    fr: "Vue d'ensemble",
  },
  People: { zh: "人员", bn: "ব্যবহারকারী", ar: "الأشخاص", fr: "Personnes" },
  Classes: { zh: "班级", bn: "ক্লাস", ar: "الفصول", fr: "Classes" },
  Universities: {
    zh: "大学",
    bn: "বিশ্ববিদ্যালয়",
    ar: "الجامعات",
    fr: "Universités",
  },
  "Audit trail": {
    zh: "审计记录",
    bn: "অডিট লগ",
    ar: "سجل التدقيق",
    fr: "Journal d'audit",
  },
  "At risk": {
    zh: "风险学生",
    bn: "ঝুঁকিতে",
    ar: "في خطر",
    fr: "À risque",
  },
  Leave: { zh: "请假", bn: "ছুটি", ar: "الإجازة", fr: "Congé" },
  Messages: { zh: "消息", bn: "বার্তা", ar: "الرسائل", fr: "Messages" },
  Progress: { zh: "学习进度", bn: "অগ্রগতি", ar: "التقدّم", fr: "Progression" },
  "Study progress": {
    zh: "学习进度",
    bn: "পড়াশোনার অগ্রগতি",
    ar: "تقدّم الدراسة",
    fr: "Progression des études",
  },
  "new messages": {
    zh: "条新消息",
    bn: "টি নতুন বার্তা",
    ar: "رسائل جديدة",
    fr: "nouveaux messages",
  },
  "new message": {
    zh: "条新消息",
    bn: "টি নতুন বার্তা",
    ar: "رسالة جديدة",
    fr: "nouveau message",
  },
  Students: { zh: "学生", bn: "শিক্ষার্থী", ar: "الطلاب", fr: "Étudiants" },
  Staff: { zh: "教职工", bn: "কর্মী", ar: "الموظفون", fr: "Personnel" },
  Campus: {
    zh: "校园",
    bn: "ক্যাম্পাস",
    ar: "الحرم الجامعي",
    fr: "Campus",
  },
  Governance: {
    zh: "治理",
    bn: "পরিচালনা",
    ar: "الحوكمة",
    fr: "Gouvernance",
  },
  Administration: {
    zh: "行政管理",
    bn: "প্রশাসন",
    ar: "الإدارة",
    fr: "Administration",
  },
  "Faculty workspace": {
    zh: "教师工作台",
    bn: "শিক্ষক কর্মক্ষেত্র",
    ar: "مساحة عمل هيئة التدريس",
    fr: "Espace enseignant",
  },
  "Signed in at": {
    zh: "登录院校",
    bn: "সাইন ইন করা হয়েছে",
    ar: "مسجّل الدخول في",
    fr: "Connecté à",
  },

  /* ---------- About footer ---------- */
  "AcademiA+ is one login for the whole student day: attendance, routine, notices, leave documents, quizzes, results, a campus map and EMA — built by five Software Engineering students at Zhengzhou University. Results and coordinates are never invented; they appear when the university supplies them.":
    {
      zh: "AcademiA+ 用一个登录覆盖学生的全天：考勤、课程表、通知、请假文件、测验、成绩、校园地图和 EMA — 由郑州大学五名软件工程学生开发。成绩和坐标绝不编造；大学提供后才会显示。",
      bn: "AcademiA+ পুরো শিক্ষার্থী-জীবনের এক লগইন: উপস্থিতি, রুটিন, নোটিশ, ছুটির নথি, কুইজ, ফলাফল, ক্যাম্পাস ম্যাপ ও EMA — ঝেংঝো বিশ্ববিদ্যালয়ের পাঁচ সফটওয়্যার ইঞ্জিনিয়ারিং শিক্ষার্থীর তৈরি। ফলাফল ও কোঅর্ডিনেট কখনও বানানো হয় না; বিশ্ববিদ্যালয় দিলে দেখা যায়।",
      ar: "AcademiA+ تسجيل دخول واحد ليوم الطالب كاملًا: الحضور والجدول والإعلانات ومستندات الإجازة والاختبارات والنتائج وخريطة الحرم وEMA — بناه خمسة طلاب هندسة برمجيات في جامعة تشنغتشو. لا تُختلق النتائج أو الإحداثيات؛ تظهر عندما توفّرها الجامعة.",
      fr: "AcademiA+ réunit toute la journée étudiante en un seul accès : présence, emploi du temps, annonces, documents de congé, quiz, résultats, plan du campus et EMA — développé par cinq étudiants en génie logiciel de l'université de Zhengzhou. Résultats et coordonnées ne sont jamais inventés ; ils apparaissent quand l'université les fournit.",
    },

  /* ---------- Profile, documents and the support panel (16 Dec) ---------- */
  "Document":
    {
      zh: "文件",
      bn: "নথি",
      ar: "مستند",
      fr: "Document",
    },

  "Manage passport, visa and residence permit in Profile":
    {
      zh: "在个人资料中管理护照、签证和居留许可",
      bn: "প্রোফাইলে পাসপোর্ট, ভিসা ও বসবাসের অনুমতিপত্র দেখুন",
      ar: "أدر جواز السفر والتأشيرة وتصريح الإقامة في الملف الشخصي",
      fr: "Gérer le passeport, le visa et le permis de séjour dans le profil",
    },


  "AcademiA+ Support":
    {
      zh: "AcademiA+ 支持",
      bn: "AcademiA+ সহায়তা",
      ar: "دعم AcademiA+",
      fr: "Assistance AcademiA+",
    },
  "AcademiA+ contact and support":
    {
      zh: "AcademiA+ 联系与支持",
      bn: "AcademiA+ যোগাযোগ ও সহায়তা",
      ar: "التواصل والدعم في AcademiA+",
      fr: "Contact et assistance AcademiA+",
    },
  "Address":
    {
      zh: "地址",
      bn: "ঠিকানা",
      ar: "العنوان",
      fr: "Adresse",
    },
  "An X1 visa requires a residence permit within 30 days of entry. Once your teacher records the permit, this page tracks how long you may stay — the visa itself has no stay expiry.":
    {
      zh: "X1 签证要求在入境后 30 天内办理居留许可。老师记录居留许可后，本页就会跟踪你可以停留多久——签证本身没有停留期限。",
      bn: "X1 ভিসায় প্রবেশের ৩০ দিনের মধ্যে বসবাসের অনুমতিপত্র নিতে হয়। শিক্ষক পারমিট রেকর্ড করলে এই পেজ বুঝতে পারে আপনি কত দিন থাকতে পারবেন — ভিসার নিজের কোনো থাকার মেয়াদ নেই।",
      ar: "تأشيرة X1 تتطلب تصريح إقامة خلال 30 يومًا من الدخول. بعد أن يسجّل معلمك التصريح، تتتبّع هذه الصفحة مدة بقائك — التأشيرة نفسها ليس لها تاريخ انتهاء للإقامة.",
      fr: "Un visa X1 exige un permis de séjour dans les 30 jours suivant l'entrée. Dès que votre enseignant enregistre le permis, cette page suit la durée de votre séjour — le visa lui-même n'a pas de date d'expiration de séjour.",
    },
  "Ask EMA":
    {
      zh: "询问 EMA",
      bn: "EMA-কে জিজ্ঞাসা করুন",
      ar: "اسأل EMA",
      fr: "Demander à EMA",
    },
  "Attach a {document} scan":
    {
      zh: "附上{document}扫描件",
      bn: "{document}-এর স্ক্যান সংযুক্ত করুন",
      ar: "أرفق مسحًا ضوئيًا — {document}",
      fr: "Joindre un scan de {document}",
    },
  "Attach scan":
    {
      zh: "附上扫描件",
      bn: "স্ক্যান সংযুক্ত করুন",
      ar: "أرفق المسح",
      fr: "Joindre un scan",
    },
  "Authority":
    {
      zh: "签发机关",
      bn: "ইস্যুকারী কর্তৃপক্ষ",
      ar: "جهة الإصدار",
      fr: "Autorité",
    },
  "Cannot access your account? Contact the university administrator who created it. AcademiA+ has no public sign-up.":
    {
      zh: "无法登录账户？请联系创建账户的大学管理员。AcademiA+ 没有公开注册。",
      bn: "অ্যাকাউন্টে ঢুকতে পারছেন না? যে বিশ্ববিদ্যালয় প্রশাসক অ্যাকাউন্টটি তৈরি করেছেন তাঁর সঙ্গে যোগাযোগ করুন। AcademiA+-এ প্রকাশ্য সাইন-আপ নেই।",
      ar: "لا تستطيع الوصول إلى حسابك؟ تواصل مع مسؤول الجامعة الذي أنشأه. لا يوجد تسجيل عام في AcademiA+.",
      fr: "Vous ne pouvez pas accéder à votre compte ? Contactez l'administrateur universitaire qui l'a créé. AcademiA+ n'a pas d'inscription publique.",
    },
  "Category":
    {
      zh: "类别",
      bn: "শ্রেণি",
      ar: "الفئة",
      fr: "Catégorie",
    },
  "Change photo":
    {
      zh: "更换照片",
      bn: "ছবি পরিবর্তন করুন",
      ar: "تغيير الصورة",
      fr: "Changer la photo",
    },
  "Choose your university and role to open your workspace.":
    {
      zh: "选择你的大学和角色以打开工作区。",
      bn: "আপনার ওয়ার্কস্পেস খুলতে বিশ্ববিদ্যালয় ও ভূমিকা বেছে নিন।",
      ar: "اختر جامعتك ودورك لفتح مساحة عملك.",
      fr: "Choisissez votre université et votre rôle pour ouvrir votre espace de travail.",
    },
  "Close AcademiA+ support":
    {
      zh: "关闭 AcademiA+ 支持",
      bn: "AcademiA+ সহায়তা বন্ধ করুন",
      ar: "إغلاق دعم AcademiA+",
      fr: "Fermer l'assistance AcademiA+",
    },
  "Close contact panel":
    {
      zh: "关闭联系面板",
      bn: "যোগাযোগ প্যানেল বন্ধ করুন",
      ar: "إغلاق لوحة التواصل",
      fr: "Fermer le panneau de contact",
    },
  "Contact":
    {
      zh: "联系方式",
      bn: "যোগাযোগ",
      ar: "التواصل",
      fr: "Contact",
    },
  "Contact AcademiA+ support":
    {
      zh: "联系 AcademiA+ 支持",
      bn: "AcademiA+ সহায়তায় যোগাযোগ করুন",
      ar: "تواصل مع دعم AcademiA+",
      fr: "Contacter l'assistance AcademiA+",
    },
  "Contact and support":
    {
      zh: "联系与支持",
      bn: "যোগাযোগ ও সহায়তা",
      ar: "التواصل والدعم",
      fr: "Contact et assistance",
    },
  "Profile and visa details are view-only. Ask your teacher to correct them if anything is wrong.":
    {
      zh: "个人资料和签证信息仅供查看。如有错误，请让你的老师更正。",
      bn: "প্রোফাইল ও ভিসার তথ্য শুধু দেখার জন্য। কিছু ভুল থাকলে তোমার শিক্ষককে সংশোধন করতে বলো।",
      ar: "تفاصيل الملف الشخصي والتأشيرة للاطلاع فقط. اطلب من معلمك تصحيحها إن كان فيها خطأ.",
      fr: "Les détails du profil et du visa sont en lecture seule. Demandez à votre enseignant de les corriger en cas d'erreur.",
    },
  "Contact, account access and technical help":
    {
      zh: "联系、账户访问与技术帮助",
      bn: "যোগাযোগ, অ্যাকাউন্ট অ্যাক্সেস ও কারিগরি সহায়তা",
      ar: "التواصل والوصول إلى الحساب والمساعدة الفنية",
      fr: "Contact, accès au compte et aide technique",
    },
  "Country":
    {
      zh: "国家",
      bn: "দেশ",
      ar: "البلد",
      fr: "Pays",
    },
  "Covered by your residence permit below. The permit is the stay authorisation now — the visa only set the original entry deadline.":
    {
      zh: "已由下方的居留许可涵盖。现在居留许可就是停留授权——签证只确定了最初的入境期限。",
      bn: "নিচের বসবাসের অনুমতিপত্রই এটি কভার করে। এখন পারমিটই থাকার অনুমতি — ভিসা শুধু শুরুর প্রবেশ-সময়সীমা ঠিক করেছিল।",
      ar: "يغطيه تصريح الإقامة أدناه. التصريح هو إذن البقاء الآن — التأشيرة حدّدت فقط مهلة الدخول الأصلية.",
      fr: "Couvert par votre permis de séjour ci-dessous. Le permis est désormais l'autorisation de séjour — le visa n'a fixé que la date limite d'entrée initiale.",
    },
  "Current semester":
    {
      zh: "当前学期",
      bn: "বর্তমান সেমিস্টার",
      ar: "الفصل الحالي",
      fr: "Semestre actuel",
    },
  "Date of birth":
    {
      zh: "出生日期",
      bn: "জন্মতারিখ",
      ar: "تاريخ الميلاد",
      fr: "Date de naissance",
    },
  "Details only — no scan yet":
    {
      zh: "仅有详情——尚无扫描件",
      bn: "শুধু বিবরণ — স্ক্যান এখনও নেই",
      ar: "التفاصيل فقط — لا مسح بعد",
      fr: "Détails seulement — pas encore de scan",
    },
  "Duration of each stay":
    {
      zh: "每次停留期限",
      bn: "প্রতিবার থাকার মেয়াদ",
      ar: "مدة كل إقامة",
      fr: "Durée de chaque séjour",
    },
  "Email":
    {
      zh: "电子邮件",
      bn: "ইমেইল",
      ar: "البريد الإلكتروني",
      fr: "E-mail",
    },
  "Email Team {team}":
    {
      zh: "给 {team} 团队发邮件",
      bn: "{team} টিমকে ইমেইল করুন",
      ar: "أرسل بريدًا إلى فريق {team}",
      fr: "Écrire à l'équipe {team}",
    },
  "Enter before":
    {
      zh: "须在此日期前入境",
      bn: "এই তারিখের আগে প্রবেশ",
      ar: "الدخول قبل",
      fr: "Entrer avant",
    },
  "Enter by {date}":
    {
      zh: "须在 {date} 前入境",
      bn: "{date}-এর আগে প্রবেশ করতে হবে",
      ar: "الدخول بحلول {date}",
      fr: "Entrer avant le {date}",
    },
  "Entries":
    {
      zh: "入境次数",
      bn: "প্রবেশসংখ্যা",
      ar: "عدد مرات الدخول",
      fr: "Entrées",
    },
  "Entry deadline passed":
    {
      zh: "入境期限已过",
      bn: "প্রবেশের সময়সীমা পেরিয়েছে",
      ar: "انتهت مهلة الدخول",
      fr: "Délai d'entrée dépassé",
    },
  "Entry deadline, not the length of stay":
    {
      zh: "这是入境期限，不是停留期限",
      bn: "এটি প্রবেশের সময়সীমা, থাকার মেয়াদ নয়",
      ar: "مهلة الدخول، وليست مدة الإقامة",
      fr: "Date limite d'entrée, pas la durée du séjour",
    },
  "Expired {n} days ago":
    {
      zh: "已于 {n} 天前过期",
      bn: "{n} দিন আগে মেয়াদোত্তীর্ণ",
      ar: "انتهت الصلاحية منذ {n} يومًا",
      fr: "Expiré il y a {n} jours",
    },
  "Expires on":
    {
      zh: "到期日",
      bn: "মেয়াদ শেষের তারিখ",
      ar: "ينتهي في",
      fr: "Expire le",
    },
  "Expires today":
    {
      zh: "今天到期",
      bn: "আজ মেয়াদ শেষ",
      ar: "ينتهي اليوم",
      fr: "Expire aujourd'hui",
    },
  "Full name":
    {
      zh: "姓名",
      bn: "পূর্ণ নাম",
      ar: "الاسم الكامل",
      fr: "Nom complet",
    },
  "Issued at":
    {
      zh: "签发地",
      bn: "ইস্যুর স্থান",
      ar: "مكان الإصدار",
      fr: "Délivré à",
    },
  "Issued on":
    {
      zh: "签发日期",
      bn: "ইস্যুর তারিখ",
      ar: "تاريخ الإصدار",
      fr: "Délivré le",
    },
  "Live chat with Team {team}":
    {
      zh: "与 {team} 团队在线聊天",
      bn: "{team} টিমের সঙ্গে লাইভ চ্যাট",
      ar: "محادثة مباشرة مع فريق {team}",
      fr: "Chat en direct avec l'équipe {team}",
    },
  "National ID card":
    {
      zh: "国民身份证",
      bn: "জাতীয় পরিচয়পত্র",
      ar: "بطاقة الهوية الوطنية",
      fr: "Carte d'identité nationale",
    },
  "Nationality":
    {
      zh: "国籍",
      bn: "জাতীয়তা",
      ar: "الجنسية",
      fr: "Nationalité",
    },
  "No passport on file":
    {
      zh: "档案中没有护照",
      bn: "কোনো পাসপোর্ট সংরক্ষিত নেই",
      ar: "لا يوجد جواز سفر مسجّل",
      fr: "Aucun passeport enregistré",
    },
  "No residence permit on file":
    {
      zh: "档案中没有居留许可",
      bn: "কোনো বসবাসের অনুমতিপত্র সংরক্ষিত নেই",
      ar: "لا يوجد تصريح إقامة مسجّل",
      fr: "Aucun permis de séjour enregistré",
    },
  "No visa on file":
    {
      zh: "档案中没有签证",
      bn: "কোনো ভিসা সংরক্ষিত নেই",
      ar: "لا توجد تأشيرة مسجّلة",
      fr: "Aucun visa enregistré",
    },
  "Open scan":
    {
      zh: "打开扫描件",
      bn: "স্ক্যান খুলুন",
      ar: "افتح المسح",
      fr: "Ouvrir le scan",
    },
  "Open the project issue tracker on GitHub.":
    {
      zh: "在 GitHub 上打开项目问题跟踪器。",
      bn: "GitHub-এ প্রজেক্টের ইস্যু ট্র্যাকার খুলুন।",
      ar: "افتح متتبّع مشكلات المشروع على GitHub.",
      fr: "Ouvrir le suivi des problèmes du projet sur GitHub.",
    },
  "PDF, JPG or PNG, up to 8 MB. Only you and an administrator can open it.":
    {
      zh: "PDF、JPG 或 PNG，最大 8 MB。只有你和管理员可以打开。",
      bn: "PDF, JPG বা PNG, সর্বোচ্চ ৮ MB। শুধু আপনি ও একজন প্রশাসক এটি খুলতে পারেন।",
      ar: "PDF أو JPG أو PNG، حتى 8 ميغابايت. لا يفتحه سواك وسوى مسؤول.",
      fr: "PDF, JPG ou PNG, jusqu'à 8 Mo. Seuls vous et un administrateur pouvez l'ouvrir.",
    },
  "Passport details":
    {
      zh: "护照详情",
      bn: "পাসপোর্টের বিবরণ",
      ar: "بيانات جواز السفر",
      fr: "Détails du passeport",
    },
  "Phone number":
    {
      zh: "电话号码",
      bn: "ফোন নম্বর",
      ar: "رقم الهاتف",
      fr: "Numéro de téléphone",
    },
  "Photo updated.":
    {
      zh: "照片已更新。",
      bn: "ছবি আপডেট হয়েছে।",
      ar: "تم تحديث الصورة.",
      fr: "Photo mise à jour.",
    },
  "Place of birth":
    {
      zh: "出生地",
      bn: "জন্মস্থান",
      ar: "مكان الميلاد",
      fr: "Lieu de naissance",
    },
  "Profile & documents":
    {
      zh: "个人资料与文件",
      bn: "প্রোফাইল ও নথি",
      ar: "الملف الشخصي والمستندات",
      fr: "Profil et documents",
    },
  "Profile photo":
    {
      zh: "个人照片",
      bn: "প্রোফাইল ছবি",
      ar: "صورة الملف الشخصي",
      fr: "Photo de profil",
    },
  "Profile photo (JPG or PNG, max 5 MB)":
    {
      zh: "个人照片（JPG 或 PNG，最大 5 MB）",
      bn: "প্রোফাইল ছবি (JPG বা PNG, সর্বোচ্চ ৫ MB)",
      ar: "صورة الملف الشخصي (JPG أو PNG، حتى 5 ميغابايت)",
      fr: "Photo de profil (JPG ou PNG, 5 Mo max)",
    },
  "Replace scan":
    {
      zh: "替换扫描件",
      bn: "স্ক্যান প্রতিস্থাপন করুন",
      ar: "استبدل المسح",
      fr: "Remplacer le scan",
    },
  "Report a technical issue":
    {
      zh: "报告技术问题",
      bn: "কারিগরি সমস্যা জানান",
      ar: "أبلغ عن مشكلة فنية",
      fr: "Signaler un problème technique",
    },
  "Residence permit":
    {
      zh: "居留许可",
      bn: "বসবাসের অনুমতিপত্র",
      ar: "تصريح الإقامة",
      fr: "Permis de séjour",
    },
  "Scan attached":
    {
      zh: "已附扫描件",
      bn: "স্ক্যান সংযুক্ত",
      ar: "المسح مرفق",
      fr: "Scan joint",
    },
  "Scan saved to your documents.":
    {
      zh: "扫描件已保存到你的文件。",
      bn: "স্ক্যান আপনার নথিতে সংরক্ষিত হয়েছে।",
      ar: "تم حفظ المسح في مستنداتك.",
      fr: "Scan enregistré dans vos documents.",
    },
  "Sex":
    {
      zh: "性别",
      bn: "লিঙ্গ",
      ar: "الجنس",
      fr: "Sexe",
    },
  "Signed-in users can chat with the project administrator.":
    {
      zh: "已登录用户可与项目管理员聊天。",
      bn: "লগ-ইন করা ব্যবহারকারীরা প্রজেক্ট প্রশাসকের সঙ্গে চ্যাট করতে পারেন।",
      ar: "يمكن للمستخدمين المسجّلين محادثة مسؤول المشروع.",
      fr: "Les utilisateurs connectés peuvent discuter avec l'administrateur du projet.",
    },
  "Still to add":
    {
      zh: "仍需补充",
      bn: "এখনও যোগ করতে হবে",
      ar: "لا يزال مطلوبًا إضافته",
      fr: "Reste à ajouter",
    },
  "Student ID":
    {
      zh: "学号",
      bn: "শিক্ষার্থী আইডি",
      ar: "الرقم الجامعي",
      fr: "Numéro d'étudiant",
    },
  "Students can ask about their own attendance, classes and records.":
    {
      zh: "学生可以询问自己的出勤、课程和记录。",
      bn: "শিক্ষার্থীরা নিজেদের উপস্থিতি, ক্লাস ও রেকর্ড সম্পর্কে জিজ্ঞাসা করতে পারেন।",
      ar: "يمكن للطلاب السؤال عن حضورهم وحصصهم وسجلاتهم.",
      fr: "Les étudiants peuvent poser des questions sur leur présence, leurs cours et leurs dossiers.",
    },
  "Upload failed.":
    {
      zh: "上传失败。",
      bn: "আপলোড ব্যর্থ হয়েছে।",
      ar: "فشل الرفع.",
      fr: "Échec du téléversement.",
    },
  "Uploading…":
    {
      zh: "上传中…",
      bn: "আপলোড হচ্ছে…",
      ar: "جارٍ الرفع…",
      fr: "Téléversement…",
    },
  "Visa or residence permit":
    {
      zh: "签证或居留许可",
      bn: "ভিসা বা বসবাসের অনুমতিপত্র",
      ar: "تأشيرة أو تصريح إقامة",
      fr: "Visa ou permis de séjour",
    },
  "Your contact details, passport and visa. Every student in your class sees this same page; only the records differ.":
    {
      zh: "你的联系方式、护照和签证。班上每位学生看到的是同一个页面，只是记录不同。",
      bn: "আপনার যোগাযোগের তথ্য, পাসপোর্ট ও ভিসা। আপনার ক্লাসের প্রত্যেক শিক্ষার্থী এই একই পেজ দেখেন; শুধু রেকর্ড আলাদা।",
      ar: "بيانات تواصلك وجواز سفرك وتأشيرتك. كل طالب في صفك يرى الصفحة نفسها؛ تختلف السجلات فقط.",
      fr: "Vos coordonnées, votre passeport et votre visa. Chaque étudiant de votre classe voit cette même page ; seuls les dossiers diffèrent.",
    },
  "Your name, roll number and email can only be changed by an administrator.":
    {
      zh: "你的姓名、学号和邮箱只能由管理员更改。",
      bn: "আপনার নাম, রোল নম্বর ও ইমেইল শুধু একজন প্রশাসক পরিবর্তন করতে পারেন।",
      ar: "لا يغيّر اسمك ورقمك الجامعي وبريدك إلا مسؤول.",
      fr: "Votre nom, votre numéro et votre e-mail ne peuvent être modifiés que par un administrateur.",
    },
  "Your passport number, issue and expiry dates appear here once your teacher records them.":
    {
      zh: "护照号码、签发日期和到期日期由老师记录后会显示在这里。",
      bn: "পাসপোর্ট নম্বর, ইস্যু ও মেয়াদের তারিখ তোমার শিক্ষক রেকর্ড করলে এখানে দেখা যাবে।",
      ar: "يظهر رقم جواز سفرك وتاريخا إصداره وانتهائه هنا بمجرد أن يسجّلها معلمك.",
      fr: "Votre numéro de passeport et ses dates d'émission et d'expiration apparaissent ici dès que votre enseignant les enregistre.",
    },
  "Your record is complete: contact details, documents and scans.":
    {
      zh: "你的档案已完整：联系方式、文件和扫描件。",
      bn: "আপনার রেকর্ড সম্পূর্ণ: যোগাযোগের তথ্য, নথি ও স্ক্যান।",
      ar: "سجلك مكتمل: بيانات التواصل والمستندات والمسوحات.",
      fr: "Votre dossier est complet : coordonnées, documents et scans.",
    },
  "Your visa category, number and entry deadline appear here once your teacher records them.":
    {
      zh: "签证类别、号码和入境期限由老师记录后会显示在这里。",
      bn: "ভিসার শ্রেণি, নম্বর ও প্রবেশের সময়সীমা তোমার শিক্ষক রেকর্ড করলে এখানে দেখা যাবে।",
      ar: "تظهر فئة تأشيرتك ورقمها ومهلة الدخول هنا بمجرد أن يسجّلها معلمك.",
      fr: "La catégorie, le numéro et la date limite d'entrée de votre visa apparaissent ici dès que votre enseignant les enregistre.",
    },
  "opens your email application":
    {
      zh: "打开你的邮件应用",
      bn: "আপনার ইমেইল অ্যাপ খোলে",
      ar: "يفتح تطبيق البريد لديك",
      fr: "ouvre votre application de messagerie",
    },
  "{document} scan":
    {
      zh: "{document}扫描件",
      bn: "{document} স্ক্যান",
      ar: "مسح {document}",
      fr: "Scan de {document}",
    },
  "{n} days from today":
    {
      zh: "距今天 {n} 天",
      bn: "আজ থেকে {n} দিন",
      ar: "{n} يومًا من اليوم",
      fr: "{n} jours à partir d'aujourd'hui",
    },
  "{n} days left":
    {
      zh: "还剩 {n} 天",
      bn: "{n} দিন বাকি",
      ar: "بقي {n} يومًا",
      fr: "{n} jours restants",
    },
  "Passport number":
    {
      zh: "护照号码",
      bn: "পাসপোর্ট নম্বর",
      ar: "رقم جواز السفر",
      fr: "Numéro de passeport",
    },
  "Visa number":
    {
      zh: "签证号码",
      bn: "ভিসা নম্বর",
      ar: "رقم التأشيرة",
      fr: "Numéro de visa",
    },
  "Permit number":
    {
      zh: "居留许可号码",
      bn: "পারমিট নম্বর",
      ar: "رقم التصريح",
      fr: "Numéro de permis",
    },
  "Document number":
    {
      zh: "证件号码",
      bn: "নথি নম্বর",
      ar: "رقم المستند",
      fr: "Numéro du document",
    },
  /* ---------- Labels found untranslated in the QA run of 15 Dec (DEF-05) ---------- */
  Activities: { zh: "活动", bn: "কার্যক্রম", ar: "الأنشطة", fr: "Activités" },
  Profile: { zh: "个人资料", bn: "প্রোফাইল", ar: "الملف الشخصي", fr: "Profil" },
  Present: { zh: "出勤", bn: "উপস্থিত", ar: "حاضر", fr: "Présent" },
  Absent: { zh: "缺勤", bn: "অনুপস্থিত", ar: "غائب", fr: "Absent" },
  Late: { zh: "迟到", bn: "বিলম্বে", ar: "متأخر", fr: "En retard" },
  Excused: { zh: "请假", bn: "ছুটি", ar: "بعذر", fr: "Excusé" },
  Attended: { zh: "已出勤", bn: "উপস্থিত", ar: "حاضر", fr: "Présent" },
  Missed: { zh: "缺勤", bn: "অনুপস্থিত", ar: "غائب", fr: "Manqué" },
  "{m} missed": {
    zh: "{m} 次缺勤",
    bn: "{m} অনুপস্থিত",
    ar: "غاب {m}",
    fr: "{m} manqué",
  },
  "{a} attended": {
    zh: "{a} 次出勤",
    bn: "{a} উপস্থিত",
    ar: "حضر {a}",
    fr: "{a} présent",
  },
  "{n} sessions held": {
    zh: "共 {n} 次课",
    bn: "মোট {n} টি ক্লাস",
    ar: "{n} جلسة",
    fr: "{n} séances",
  },
  "{n} session held": {
    zh: "共 {n} 次课",
    bn: "মোট {n} টি ক্লাস",
    ar: "{n} جلسة",
    fr: "{n} séance",
  },
  "{n} excused by approved leave": {
    zh: "其中 {n} 次为已批准的请假",
    bn: "{n} টি অনুমোদিত ছুটির কারণে",
    ar: "{n} بإجازة معتمدة",
    fr: "{n} couvert par un congé approuvé",
  },
  "Absences by class": {
    zh: "按课程的缺勤",
    bn: "কোর্স অনুযায়ী অনুপস্থিতি",
    ar: "الغياب حسب المقرر",
    fr: "Absences par cours",
  },
  "Counted per class from closed sessions only: attended is blue, missed is red — including a session you never marked. A session still open is not counted yet.":
    {
      zh: "仅按已结束的课堂统计：蓝色为出勤，红色为缺勤——包括你从未签到的那一次。仍在进行中的课堂暂不统计。",
      bn: "শুধু শেষ হওয়া ক্লাস ধরে গণনা: নীল = উপস্থিত, লাল = অনুপস্থিত — যে ক্লাসে তুমি কখনো উপস্থিতি দাওনি সেটিও ধরা হয়। যে ক্লাস এখনো চলছে সেটি এখনো গণনায় আসেনি।",
      ar: "يُحتسب لكل مقرر من الجلسات المغلقة فقط: الأزرق حضور والأحمر غياب — بما في ذلك جلسة لم تسجّل فيها. الجلسة المفتوحة لا تُحتسب بعد.",
      fr: "Compté par cours sur les séances closes uniquement : le bleu est la présence, le rouge l'absence — y compris une séance jamais pointée. Une séance encore ouverte n'est pas comptée.",
    },
  "Evidence (PDF, JPG or PNG, max 10 MB)": {
    zh: "证明材料（PDF、JPG 或 PNG，最大 10 MB）",
    bn: "প্রমাণ (PDF, JPG বা PNG, সর্বোচ্চ ১০ MB)",
    ar: "المستند (PDF أو JPG أو PNG، بحد أقصى 10 ميغابايت)",
    fr: "Justificatif (PDF, JPG ou PNG, 10 Mo maximum)",
  },
  "Only PDF, JPEG and PNG files are accepted.": {
    zh: "仅接受 PDF、JPEG 和 PNG 文件。",
    bn: "শুধু PDF, JPEG ও PNG ফাইল গ্রহণ করা হয়।",
    ar: "تُقبل ملفات PDF وJPEG وPNG فقط.",
    fr: "Seuls les fichiers PDF, JPEG et PNG sont acceptés.",
  },
  "Request submitted. Your teacher will review it under “Your requests”.": {
    zh: "申请已提交。老师会在“你的申请”中审核。",
    bn: "আবেদন জমা হয়েছে। শিক্ষক “আপনার আবেদন”-এ এটি পর্যালোচনা করবেন।",
    ar: "تم إرسال الطلب. سيراجعه المعلم في «طلباتك».",
    fr: "Demande envoyée. Votre enseignant l'examinera dans « Vos demandes ».",
  },
  "That file is larger than 10 MB. Choose a smaller copy.": {
    zh: "该文件超过 10 MB，请选择较小的副本。",
    bn: "ফাইলটি ১০ MB-এর চেয়ে বড়। ছোট একটি কপি বেছে নাও।",
    ar: "حجم الملف أكبر من 10 ميغابايت. اختر نسخة أصغر.",
    fr: "Ce fichier dépasse 10 Mo. Choisissez une copie plus petite.",
  },
  "Attach a PDF, JPEG or PNG — a scan, the signed form or a clear photograph.":
    {
      zh: "附上 PDF、JPEG 或 PNG —— 扫描件、签字表格或清晰照片。",
      bn: "একটি PDF, JPEG বা PNG সংযুক্ত করো — স্ক্যান, সই করা ফর্ম বা পরিষ্কার ছবি।",
      ar: "أرفق PDF أو JPEG أو PNG — نسخة ممسوحة أو النموذج الموقّع أو صورة واضحة.",
      fr: "Joignez un PDF, JPEG ou PNG — un scan, le formulaire signé ou une photo nette.",
    },
  "Medical evidence can be a PDF, JPEG or PNG. The file is stored privately and shared only with the reviewer.":
    {
      zh: "医疗证明可以是 PDF、JPEG 或 PNG。文件私密保存，只与审核人共享。",
      bn: "চিকিৎসার প্রমাণ PDF, JPEG বা PNG হতে পারে। ফাইলটি গোপনে সংরক্ষিত থাকে এবং শুধু পর্যালোচকের সঙ্গে ভাগ হয়।",
      ar: "يمكن أن يكون المستند الطبي PDF أو JPEG أو PNG. يُخزَّن الملف بشكل خاص ولا يُشارك إلا مع المراجع.",
      fr: "Le justificatif médical peut être un PDF, JPEG ou PNG. Le fichier est stocké en privé et partagé uniquement avec le relecteur.",
    },
  "No place matches that search.": {
    zh: "没有符合该搜索的地点。",
    bn: "এই অনুসন্ধানে কোনো স্থান মেলেনি।",
    ar: "لا يوجد مكان يطابق هذا البحث.",
    fr: "Aucun lieu ne correspond à cette recherche.",
  },
  "Key points · AI-assisted, teacher reviewed": {
    zh: "要点 · AI 辅助，教师审核",
    bn: "মূল পয়েন্ট · AI-সহায়ক, শিক্ষক যাচাইকৃত",
    ar: "النقاط الأساسية · بمساعدة الذكاء الاصطناعي ومراجعة المعلم",
    fr: "Points clés · assisté par IA, relu par l'enseignant",
  },
  "Add your passport details and scan": {
    zh: "添加护照信息与扫描件",
    bn: "পাসপোর্টের তথ্য ও স্ক্যান যোগ করো",
    ar: "أضف بيانات جواز السفر والنسخة الممسوحة",
    fr: "Ajoutez les détails et le scan du passeport",
  },
  "Add your visa or residence permit": {
    zh: "添加签证或居留许可",
    bn: "ভিসা বা বসবাসের অনুমতি যোগ করো",
    ar: "أضف التأشيرة أو تصريح الإقامة",
    fr: "Ajoutez le visa ou le titre de séjour",
  },
  "An X1 visa only sets an entry deadline, not how long you may stay. Add your residence permit so its expiry can be tracked.":
    {
      zh: "X1 签证只规定入境期限，不决定可停留多久。添加居留许可，以便跟踪到期时间。",
      bn: "X1 ভিসা শুধু প্রবেশের সময়সীমা দেয়, কতদিন থাকতে পারবে তা নয়। বসবাসের অনুমতি যোগ করো যাতে মেয়াদ শেষের তারিখ দেখা যায়।",
      ar: "تأشيرة X1 تحدد موعد الدخول فقط، لا مدة الإقامة. أضف تصريح الإقامة لتتبّع انتهائه.",
      fr: "Un visa X1 fixe seulement une date limite d'entrée, pas la durée de séjour. Ajoutez votre titre de séjour pour suivre son expiration.",
    },
  "Expires {date} · {n} days left": {
    zh: "有效期至 {date} · 剩余 {n} 天",
    bn: "মেয়াদ শেষ {date} · বাকি {n} দিন",
    ar: "ينتهي {date} · تبقّى {n} يومًا",
    fr: "Expire le {date} · {n} jours restants",
  },
  "No expiry recorded": {
    zh: "未记录到期日",
    bn: "মেয়াদের তারিখ নেই",
    ar: "لا يوجد تاريخ انتهاء",
    fr: "Aucune expiration enregistrée",
  },
  "No identity documents on file yet": {
    zh: "尚无身份证明文件",
    bn: "এখনো কোনো পরিচয়পত্র সংরক্ষিত নেই",
    ar: "لا توجد مستندات هوية بعد",
    fr: "Aucun document d'identité enregistré",
  },
  "Not on file": {
    zh: "未存档",
    bn: "সংরক্ষিত নেই",
    ar: "غير محفوظ",
    fr: "Non enregistré",
  },
  "Open profile": {
    zh: "打开个人资料",
    bn: "প্রোফাইল খোলো",
    ar: "افتح الملف الشخصي",
    fr: "Ouvrir le profil",
  },
  Passport: {
    zh: "护照",
    bn: "পাসপোর্ট",
    ar: "جواز السفر",
    fr: "Passeport",
  },
  "Passport, visa & contact": {
    zh: "护照、签证与联系方式",
    bn: "পাসপোর্ট, ভিসা ও যোগাযোগ",
    ar: "الجواز والتأشيرة والاتصال",
    fr: "Passeport, visa et contact",
  },
  Permit: {
    zh: "居留许可",
    bn: "বসবাসের অনুমতি",
    ar: "تصريح الإقامة",
    fr: "Titre de séjour",
  },
  Phone: { zh: "电话", bn: "ফোন", ar: "الهاتف", fr: "Téléphone" },
  "Residence permit not on file": {
    zh: "居留许可未存档",
    bn: "বসবাসের অনুমতি সংরক্ষিত নেই",
    ar: "تصريح الإقامة غير محفوظ",
    fr: "Titre de séjour non enregistré",
  },
  "Residence permit on file": {
    zh: "居留许可已存档",
    bn: "বসবাসের অনুমতি সংরক্ষিত আছে",
    ar: "تصريح الإقامة محفوظ",
    fr: "Titre de séjour enregistré",
  },
  Visa: { zh: "签证", bn: "ভিসা", ar: "التأشيرة", fr: "Visa" },
  "Your passport, visa and phone number appear here once they are recorded. Open your profile to attach a scan.":
    {
      zh: "护照、签证和电话号码记录后会显示在这里。打开个人资料即可附上扫描件。",
      bn: "পাসপোর্ট, ভিসা ও ফোন নম্বর রেকর্ড হলে এখানে দেখা যাবে। স্ক্যান যোগ করতে প্রোফাইল খোলো।",
      ar: "يظهر جواز سفرك وتأشيرتك ورقم هاتفك هنا بعد تسجيلها. افتح ملفك الشخصي لإرفاق نسخة ممسوحة.",
      fr: "Votre passeport, votre visa et votre numéro de téléphone apparaîtront ici une fois enregistrés. Ouvrez votre profil pour joindre un scan.",
    },
  "valid until": {
    zh: "有效期至",
    bn: "মেয়াদ পর্যন্ত",
    ar: "صالح حتى",
    fr: "valable jusqu'au",
  },
  "One attempt only. Closes {date}.": {
    zh: "仅一次尝试。截止 {date}。",
    bn: "শুধু একবার চেষ্টা। শেষ {date}।",
    ar: "محاولة واحدة فقط. يُغلق {date}.",
    fr: "Une seule tentative. Ferme le {date}.",
  },
  "Opens later": {
    zh: "稍后开放",
    bn: "পরে খুলবে",
    ar: "يفتح لاحقًا",
    fr: "Ouvre plus tard",
  },
  "opens {date}": {
    zh: "{date} 开放",
    bn: "{date} খুলবে",
    ar: "يفتح {date}",
    fr: "ouvre le {date}",
  },
  "Create the first administrator": {
    zh: "创建第一位管理员",
    bn: "প্রথম অ্যাডমিন তৈরি করো",
    ar: "أنشئ أول مسؤول",
    fr: "Créer le premier administrateur",
  },
  "Email or student / staff ID": {
    zh: "邮箱或学号／工号",
    bn: "ইমেইল বা শিক্ষার্থী/স্টাফ আইডি",
    ar: "البريد أو رقم الطالب/الموظف",
    fr: "E-mail ou identifiant étudiant / personnel",
  },
  "Forgot password? Reset by email": {
    zh: "忘记密码？通过邮件重置",
    bn: "পাসওয়ার্ড ভুলে গেছ? ইমেইলে রিসেট করো",
    ar: "نسيت كلمة المرور؟ أعد التعيين بالبريد",
    fr: "Mot de passe oublié ? Réinitialiser par e-mail",
  },
  "Hide password — visible for 3 seconds": {
    zh: "隐藏密码 —— 显示 3 秒",
    bn: "পাসওয়ার্ড লুকাও — ৩ সেকেন্ড দেখা যাবে",
    ar: "إخفاء كلمة المرور — تظهر 3 ثوانٍ",
    fr: "Masquer le mot de passe — visible 3 secondes",
  },
  "Remember my email on this device (never my password)": {
    zh: "在此设备上记住我的邮箱（绝不记住密码）",
    bn: "এই ডিভাইসে আমার ইমেইল মনে রাখো (পাসওয়ার্ড কখনো নয়)",
    ar: "تذكّر بريدي على هذا الجهاز (لا كلمة المرور أبدًا)",
    fr: "Mémoriser mon e-mail sur cet appareil (jamais mon mot de passe)",
  },
  "Setting up a university for the first time?": {
    zh: "首次为一所大学部署？",
    bn: "প্রথমবার একটি বিশ্ববিদ্যালয় চালু করছ?",
    ar: "تجهّز جامعة لأول مرة؟",
    fr: "Vous installez une université pour la première fois ?",
  },
  "Sign in / Log in": {
    zh: "登录",
    bn: "সাইন ইন",
    ar: "تسجيل الدخول",
    fr: "Se connecter",
  },
  "Sign in / Log in as {role}": {
    zh: "以 {role} 身份登录",
    bn: "{role} হিসেবে সাইন ইন",
    ar: "تسجيل الدخول بصفة {role}",
    fr: "Se connecter en tant que {role}",
  },
  "Use a phone instead": {
    zh: "改用手机",
    bn: "বরং ফোন ব্যবহার করো",
    ar: "استخدم الهاتف بدلًا من ذلك",
    fr: "Utiliser un téléphone à la place",
  },
  "Use the {name} account your administrator registered for you.": {
    zh: "使用管理员为你注册的 {name} 账号。",
    bn: "অ্যাডমিন তোমার জন্য যে {name} অ্যাকাউন্ট খুলেছে সেটি ব্যবহার করো।",
    ar: "استخدم حساب {name} الذي سجّله لك المسؤول.",
    fr: "Utilisez le compte {name} que votre administrateur a créé pour vous.",
  },
  "Your account is created by the administrator. Sign in with your university email or the roll number they gave you.":
    {
      zh: "账号由管理员创建。请用学校邮箱或管理员给你的学号登录。",
      bn: "অ্যাকাউন্ট অ্যাডমিন তৈরি করেন। বিশ্ববিদ্যালয়ের ইমেইল বা দেওয়া রোল নম্বর দিয়ে সাইন ইন করো।",
      ar: "ينشئ المسؤول حسابك. سجّل الدخول ببريد جامعتك أو برقم القيد الذي أعطاك إياه.",
      fr: "Votre compte est créé par l'administrateur. Connectez-vous avec l'e-mail de l'université ou le numéro de matricule fourni.",
    },
  "AcademiA+ is one login for the whole campus day: attendance, routine, notices, leave documents, quizzes, results, a campus map and EMA — built by five Software Engineering students at Zhengzhou University. Numbers on this page are counted from the database, never estimated.":
    {
      zh: "AcademiA+ 用一个登录覆盖整个校园的一天：考勤、课程表、通知、请假文件、测验、成绩、校园地图和 EMA — 由郑州大学五名软件工程学生开发。本页的数字均来自数据库统计，绝不估算。",
      bn: "AcademiA+ পুরো ক্যাম্পাস-দিনের এক লগইন: উপস্থিতি, রুটিন, নোটিশ, ছুটির নথি, কুইজ, ফলাফল, ক্যাম্পাস ম্যাপ ও EMA — ঝেংঝো বিশ্ববিদ্যালয়ের পাঁচ সফটওয়্যার ইঞ্জিনিয়ারিং শিক্ষার্থীর তৈরি। এই পেজের সংখ্যা ডেটাবেস থেকে গণনা করা, কখনো অনুমান নয়।",
      ar: "AcademiA+ تسجيل دخول واحد ليوم الحرم كاملًا: الحضور والجدول والإعلانات ومستندات الإجازة والاختبارات والنتائج وخريطة الحرم وEMA — بناه خمسة طلاب هندسة برمجيات في جامعة تشنغتشو. أرقام هذه الصفحة محسوبة من قاعدة البيانات ولا تُقدَّر أبدًا.",
      fr: "AcademiA+ réunit toute la journée du campus en un seul accès : présence, emploi du temps, annonces, documents de congé, quiz, résultats, plan du campus et EMA — développé par cinq étudiants en génie logiciel de l'université de Zhengzhou. Les nombres de cette page sont comptés depuis la base de données, jamais estimés.",
    },
  /* ---------- Administration console ---------- */
  Register: { zh: "注册", bn: "নিবন্ধন", ar: "تسجيل", fr: "Inscription" },
  Search: { zh: "搜索", bn: "খুঁজুন", ar: "بحث", fr: "Recherche" },
  "Bulk register": {
    zh: "批量注册",
    bn: "বাল্ক নিবন্ধন",
    ar: "تسجيل جماعي",
    fr: "Inscription en lot",
  },
  Academics: {
    zh: "教学",
    bn: "একাডেমিক",
    ar: "الشؤون الأكاديمية",
    fr: "Vie académique",
  },
  "Leave overview": {
    zh: "请假概览",
    bn: "ছুটির সারসংক্ষেপ",
    ar: "نظرة عامة على الإجازات",
    fr: "Aperçu des congés",
  },
  "Support inbox": {
    zh: "支持收件箱",
    bn: "সহায়তা ইনবক্স",
    ar: "صندوق الدعم",
    fr: "Boîte de support",
  },
  "Support chat": {
    zh: "支持聊天",
    bn: "সহায়তা চ্যাট",
    ar: "دردشة الدعم",
    fr: "Chat de support",
  },
  Announcements: {
    zh: "公告",
    bn: "ঘোষণা",
    ar: "الإعلانات",
    fr: "Annonces",
  },
  "Feedback inbox": {
    zh: "反馈收件箱",
    bn: "মতামত ইনবক্স",
    ar: "صندوق الملاحظات",
    fr: "Boîte de retours",
  },
  Exports: { zh: "导出", bn: "এক্সপোর্ট", ar: "التصدير", fr: "Exports" },
  Security: { zh: "安全", bn: "নিরাপত্তা", ar: "الأمان", fr: "Sécurité" },
  "AI monitor": {
    zh: "AI 监控",
    bn: "AI মনিটর",
    ar: "مراقبة الذكاء الاصطناعي",
    fr: "Supervision IA",
  },
  "System health": {
    zh: "系统状态",
    bn: "সিস্টেম স্বাস্থ্য",
    ar: "صحة النظام",
    fr: "Santé du système",
  },
  "Admin guide": {
    zh: "管理员指南",
    bn: "অ্যাডমিন গাইড",
    ar: "دليل المسؤول",
    fr: "Guide administrateur",
  },
  Operations: {
    zh: "运营",
    bn: "কার্যক্রম",
    ar: "العمليات",
    fr: "Opérations",
  },
  "Send feedback": {
    zh: "发送反馈",
    bn: "মতামত পাঠাও",
    ar: "أرسل ملاحظات",
    fr: "Envoyer un retour",
  },
  Feedback: { zh: "反馈", bn: "মতামত", ar: "الملاحظات", fr: "Retour" },
  Maintenance: {
    zh: "维护",
    bn: "রক্ষণাবেক্ষণ",
    ar: "الصيانة",
    fr: "Maintenance",
  },
  "Skip to content": {
    zh: "跳到主要内容",
    bn: "মূল কনটেন্টে যান",
    ar: "الانتقال إلى المحتوى",
    fr: "Aller au contenu",
  },
  "Open menu": {
    zh: "打开菜单",
    bn: "মেনু খুলুন",
    ar: "فتح القائمة",
    fr: "Ouvrir le menu",
  },
  "Close menu": {
    zh: "关闭菜单",
    bn: "মেনু বন্ধ করুন",
    ar: "إغلاق القائمة",
    fr: "Fermer le menu",
  },
  Navigation: {
    zh: "导航",
    bn: "নেভিগেশন",
    ar: "التنقل",
    fr: "Navigation",
  },
  "Something went wrong": {
    zh: "出错了",
    bn: "কিছু একটা ভুল হয়েছে",
    ar: "حدث خطأ ما",
    fr: "Une erreur est survenue",
  },
  "This page does not exist": {
    zh: "此页面不存在",
    bn: "এই পৃষ্ঠাটি নেই",
    ar: "هذه الصفحة غير موجودة",
    fr: "Cette page n'existe pas",
  },
  "Try again": {
    zh: "重试",
    bn: "আবার চেষ্টা করুন",
    ar: "حاول مرة أخرى",
    fr: "Réessayer",
  },
  "Back to start": {
    zh: "返回首页",
    bn: "শুরুতে ফিরুন",
    ar: "العودة إلى البداية",
    fr: "Retour au début",
  },
  "Back to my dashboard": {
    zh: "返回我的仪表盘",
    bn: "আমার ড্যাশবোর্ডে ফিরুন",
    ar: "العودة إلى لوحتي",
    fr: "Retour à mon tableau de bord",
  },
  "The page could not be loaded. Your data has not been changed. Try again, and if it keeps happening send the reference below to the administrator.":
    {
      zh: "页面无法加载。你的数据未被更改。请重试；若问题持续，请将下方参考编号发给管理员。",
      bn: "পৃষ্ঠাটি লোড করা যায়নি। আপনার ডেটা পরিবর্তন হয়নি। আবার চেষ্টা করুন, আর বারবার হলে নিচের রেফারেন্সটি অ্যাডমিনিস্টারকে পাঠান।",
      ar: "تعذّر تحميل الصفحة. لم تتغيّر بياناتك. حاول مرة أخرى، وإذا تكرّر ذلك فأرسل المرجع أدناه إلى المسؤول.",
      fr: "La page n'a pas pu être chargée. Vos données n'ont pas été modifiées. Réessayez et, si le problème persiste, envoyez la référence ci-dessous à l'administrateur.",
    },
  "Reference:": {
    zh: "参考编号",
    bn: "রেফারেন্স",
    ar: "المرجع",
    fr: "Référence",
  },
  "The address may be mistyped, or the page may have moved. Your account and your data are unaffected.":
    {
      zh: "地址可能输入有误，或页面已移动。你的账户和数据不受影响。",
      bn: "ঠিকানাটি ভুল হতে পারে, বা পৃষ্ঠাটি সরানো হয়েছে। আপনার অ্যাকাউন্ট ও ডেটা অক্ষত আছে।",
      ar: "قد يكون العنوان مكتوبًا خطأً، أو ربما نُقلت الصفحة. حسابك وبياناتك غير متأثرين.",
      fr: "L'adresse est peut-être mal saisie ou la page a été déplacée. Votre compte et vos données ne sont pas affectés.",
    },
  "Open system health": {
    zh: "打开系统健康",
    bn: "সিস্টেম হেলথ খুলুন",
    ar: "فتح صحة النظام",
    fr: "Ouvrir l'état du système",
  },
  "Tap anywhere to continue": {
    zh: "点击任意处继续",
    bn: "চালিয়ে যেতে যেকোনো জায়গায় ট্যাপ করুন",
    ar: "انقر في أي مكان للمتابعة",
    fr: "Touchez n'importe où pour continuer",
  },
  "Needs your attention": {
    zh: "需要你留意",
    bn: "আপনার মনোযোগ প্রয়োজন",
    ar: "يحتاج إلى انتباهك",
    fr: "À votre attention",
  },
  "You're all caught up.": {
    zh: "目前没有需要处理的事项。",
    bn: "এই মুহূর্তে আপনার কোনো বাকি কাজ নেই।",
    ar: "لا يوجد ما يستدعي انتباهك الآن.",
    fr: "Vous êtes à jour.",
  },
  "Mark attendance": {
    zh: "标记出勤",
    bn: "উপস্থিতি দিন",
    ar: "تسجيل الحضور",
    fr: "Marquer la présence",
  },
  "All your tools, one login": {
    zh: "所有工具，一次登录",
    bn: "সব টুল, এক লগইন",
    ar: "كل أدواتك بتسجيل دخول واحد",
    fr: "Tous vos outils, une seule connexion",
  },
  "Private note to a teacher": {
    zh: "给老师的私信",
    bn: "শিক্ষককে ব্যক্তিগত বার্তা",
    ar: "رسالة خاصة إلى أستاذك",
    fr: "Message privé à un enseignant",
  },
  "Leave decisions and warnings": {
    zh: "请假决定与提醒",
    bn: "ছুটির সিদ্ধান্ত ও সতর্কতা",
    ar: "قرارات الإجازة والتنبيهات",
    fr: "Décisions de congé et alertes",
  },
  "Expiring soon": {
    zh: "即将到期",
    bn: "শিগগিরই মেয়াদ শেষ",
    ar: "تنتهي قريبًا",
    fr: "Expire bientôt",
  },
  "Awaiting review": {
    zh: "等待审核",
    bn: "পর্যালোচনার অপেক্ষায়",
    ar: "قيد المراجعة",
    fr: "En attente de validation",
  },
};

function interpolate(text: string, vars?: Record<string, string | number>) {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, key) =>
    key in vars ? String(vars[key]) : match,
  );
}

/**
 * Translate one English sentence. Unknown phrases and English itself return
 * the source unchanged, which keeps every page readable during a rollout.
 */
export function translate(
  locale: Locale,
  source: string,
  vars?: Record<string, string | number>,
) {
  if (locale === "en") return interpolate(source, vars);
  const entry = phrases[source];
  return interpolate(entry?.[locale] ?? source, vars);
}

/** Locale-aware dates. Falls back to en-GB for anything unusual. */
export function dateLocale(locale: Locale) {
  return {
    en: "en-GB",
    zh: "zh-CN",
    bn: "bn-BD",
    ar: "ar-EG",
    fr: "fr-FR",
  }[locale];
}
