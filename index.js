
const { Telegraf, Markup, session } = require("telegraf");
const axios = require("axios");
require("dotenv").config();

const TELEGRAM_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODEL = process.env.OPENROUTER_MODEL || "openai/gpt-4o-mini";

if (!TELEGRAM_TOKEN) {
  throw new Error("TELEGRAM_BOT_TOKEN is missing.");
}

if (!OPENROUTER_API_KEY) {
  throw new Error("OPENROUTER_API_KEY is missing.");
}

const bot = new Telegraf(TELEGRAM_TOKEN);

// ==========================================
// 2. CONFIGURATION
// ==========================================

const languages = [
  "English",
  "Russian",
  "Uzbek",
  "Spanish",
  "French",
  "German",
  "Italian",
  "Japanese",
  "Korean",
  "Chinese",
  "Arabic",
  "Turkish",
  "Thai",
  "Portuguese"
];

const messages = {
  English: {
    targetPrompt: "Great! Your native language is {language}.\n\nNow, which language would you like to learn?",
    lengthPrompt: "How would you like to determine the text length?",
    sentenceOption: "Number of sentences",
    wordOption: "Approximate number of words",
    askSentences: "How many sentences should the text contain?\n\nChoose a number between {min} and {max}.",
    askWords: "Approximately how many words should the text contain?\n\nChoose a number between {min} and {max}.",
    invalidNumber: "Please enter a valid whole number.",
    sentenceRange: "Please enter a number between {min} and {max}.",
    wordRange: "Please enter a number between {min} and {max}.",
    generating: "Finding a random topic and creating your text...",
    improving: "Improving your text...",
    paymentError: "OpenRouter could not generate your text because the API account has no available balance. Add credits to your OpenRouter account, then try again.",
    generationError: "Something went wrong while generating your text. Please try again in a moment.",
    wait: "Please wait! I'm already generating your text.",
    firstText: "Please generate your first text using /start.",
    newText: "🔄 New text",
    improve: "📈 Improve",
    translate: "🌐 Translate",
    test: "🧠 Test",
    translateLoading: "Preparing a vocabulary list from the latest text...",
    testLoading: "Preparing a vocabulary question...",
    testCorrect: "✅ Correct!",
    testIncorrect: "❌ Not quite. The correct answer is: {answer}",
    testNext: "Next question",
    testFinish: "Finish test",
    testFinished: "Test finished. Keep practicing!",
    settingsPrompt: "Let's configure your languages again.\n\nWhat's your native language?",
    help: "LanguageFlow Help\n\n/start - Start or restart the bot\n/help - Show this message\n\nNew text - Generate a completely new topic.\nImprove - Gradually increase the learning-language share, then switch to fully immersive text.\nTranslate - List target-language words from the latest text with their native-language meanings.\nTest - Practice vocabulary from the latest text."
  },
  Russian: {
    targetPrompt: "Отлично! Ваш родной язык — {language}.\n\nКакой язык вы хотите изучать?",
    lengthPrompt: "Как вы хотите задать длину текста?",
    sentenceOption: "Количество предложений",
    wordOption: "Примерное количество слов",
    askSentences: "Сколько предложений должно быть в тексте?\n\nВведите число от {min} до {max}.",
    askWords: "Примерно сколько слов должно быть в тексте?\n\nВведите число от {min} до {max}.",
    invalidNumber: "Введите целое число.",
    sentenceRange: "Введите число от {min} до {max}.",
    wordRange: "Введите число от {min} до {max}.",
    generating: "Выбираю случайную тему и создаю текст...",
    improving: "Улучшаю ваш текст...",
    paymentError: "OpenRouter не смог создать текст: на API-аккаунте нет средств. Пополните баланс OpenRouter и попробуйте снова.",
    generationError: "Не удалось создать текст. Пожалуйста, попробуйте ещё раз позже.",
    wait: "Подождите, я уже создаю для вас текст.",
    firstText: "Сначала создайте текст с помощью команды /start.",
    newText: "🔄 Новый текст",
    improve: "📈 Улучшить",
    settings: "⚙️ Изменить настройки",
    settingsPrompt: "Давайте настроим языки заново.\n\nКакой у вас родной язык?",
    help: "Справка LanguageFlow\n\n/start — начать или перезапустить бота\n/help — показать эту справку\n\nНовый текст — создать текст на новую тему.\nУлучшить — постепенно увеличить долю изучаемого языка.\nПеревести — показать слова на изучаемом языке из последнего текста с их значениями на родном языке.\nТест — проверить слова из последнего текста."
  },
  Uzbek: {
    targetPrompt: "Ajoyib! Ona tilingiz — {language}.\n\nQaysi tilni o‘rganmoqchisiz?",
    lengthPrompt: "Matn uzunligini qanday belgilamoqchisiz?",
    sentenceOption: "Gaplar soni",
    wordOption: "Taxminiy so‘zlar soni",
    askSentences: "Matn nechta gapdan iborat bo‘lsin?\n\n{min} dan {max} gacha son kiriting.",
    askWords: "Matn taxminan nechta so‘zdan iborat bo‘lsin?\n\n{min} dan {max} gacha son kiriting.",
    invalidNumber: "Iltimos, butun son kiriting.",
    sentenceRange: "Iltimos, {min} dan {max} gacha son kiriting.",
    wordRange: "Iltimos, {min} dan {max} gacha son kiriting.",
    generating: "Tasodifiy mavzu tanlanmoqda va matn yaratilmoqda...",
    improving: "Matningiz yaxshilanmoqda...",
    paymentError: "OpenRouter matn yarata olmadi: API hisobida mablag‘ mavjud emas. OpenRouter hisobingizni to‘ldirib, qayta urinib ko‘ring.",
    generationError: "Matn yaratishda xatolik yuz berdi. Birozdan keyin qayta urinib ko‘ring.",
    wait: "Iltimos, kuting! Matn allaqachon yaratilmoqda.",
    firstText: "Avval /start buyrug‘i orqali birinchi matnni yarating.",
    newText: "🔄 Yangi matn",
    improve: "📈 Yaxshilash",
    settings: "⚙️ Sozlamalarni o‘zgartirish",
    settingsPrompt: "Keling, tillarni qayta sozlaymiz.\n\nOna tilingiz qaysi?",
    help: "LanguageFlow yordami\n\n/start — botni boshlash yoki qayta ishga tushirish\n/help — yordamni ko‘rsatish\n\nYangi matn — yangi mavzuda matn yaratish.\nYaxshilash — o‘rganilayotgan til ulushini oshirish.\nTarjima — oxirgi matndagi o‘rganilayotgan til so‘zlarini ona tilidagi ma’nolari bilan ko‘rsatish.\nTest — oxirgi matndagi so‘zlarni tekshirish."
  },
  Spanish: {
    targetPrompt: "¡Genial! Tu idioma nativo es {language}.\n\n¿Qué idioma te gustaría aprender?",
    lengthPrompt: "¿Cómo quieres definir la longitud del texto?",
    sentenceOption: "Número de oraciones",
    wordOption: "Número aproximado de palabras",
    askSentences: "¿Cuántas oraciones debe tener el texto?\n\nElige un número entre {min} y {max}.",
    askWords: "¿Aproximadamente cuántas palabras debe tener el texto?\n\nElige un número entre {min} y {max}.",
    invalidNumber: "Introduce un número entero válido.",
    sentenceRange: "Introduce un número entre {min} y {max}.",
    wordRange: "Introduce un número entre {min} y {max}.",
    generating: "Buscando un tema aleatorio y creando tu texto...",
    improving: "Mejorando tu texto...",
    paymentError: "OpenRouter no pudo generar el texto porque la cuenta de API no tiene saldo disponible. Añade saldo a tu cuenta de OpenRouter e inténtalo de nuevo.",
    generationError: "Se produjo un error al generar el texto. Inténtalo de nuevo más tarde.",
    wait: "¡Espera! Ya estoy generando tu texto.",
    firstText: "Genera tu primer texto con /start.",
    newText: "🔄 Texto nuevo",
    improve: "📈 Mejorar",
    settings: "⚙️ Cambiar ajustes",
    settingsPrompt: "Volvamos a configurar los idiomas.\n\n¿Cuál es tu idioma nativo?",
    help: "Ayuda de LanguageFlow\n\n/start - Iniciar o reiniciar el bot\n/help - Mostrar esta ayuda\n\nTexto nuevo - Crear un texto sobre otro tema.\nMejorar - Aumentar gradualmente el uso del idioma que estudias.\nTraducir - Mostrar palabras del idioma que estudias del último texto con su significado en tu idioma nativo.\nPrueba - Practicar vocabulario del último texto."
  },
  French: {
    targetPrompt: "Super ! Votre langue maternelle est {language}.\n\nQuelle langue souhaitez-vous apprendre ?",
    lengthPrompt: "Comment souhaitez-vous définir la longueur du texte ?",
    sentenceOption: "Nombre de phrases",
    wordOption: "Nombre approximatif de mots",
    askSentences: "Combien de phrases le texte doit-il contenir ?\n\nChoisissez un nombre entre {min} et {max}.",
    askWords: "Combien de mots environ le texte doit-il contenir ?\n\nChoisissez un nombre entre {min} et {max}.",
    invalidNumber: "Veuillez saisir un nombre entier valide.",
    sentenceRange: "Veuillez saisir un nombre entre {min} et {max}.",
    wordRange: "Veuillez saisir un nombre entre {min} et {max}.",
    generating: "Je cherche un sujet au hasard et je crée votre texte...",
    improving: "Amélioration de votre texte...",
    paymentError: "OpenRouter n’a pas pu générer le texte : le compte API n’a plus de crédit disponible. Ajoutez du crédit à votre compte OpenRouter, puis réessayez.",
    generationError: "Une erreur s’est produite lors de la création du texte. Veuillez réessayer plus tard.",
    wait: "Veuillez patienter, je suis déjà en train de créer votre texte.",
    firstText: "Veuillez d’abord créer votre premier texte avec /start.",
    newText: "🔄 Nouveau texte",
    improve: "📈 Améliorer",
    settings: "⚙️ Modifier les paramètres",
    settingsPrompt: "Configurons à nouveau vos langues.\n\nQuelle est votre langue maternelle ?",
    help: "Aide LanguageFlow\n\n/start - Démarrer ou redémarrer le bot\n/help - Afficher cette aide\n\nNouveau texte - Créer un texte sur un nouveau sujet.\nAméliorer - Augmenter progressivement la part de la langue étudiée.\nTraduire - Afficher les mots de la langue étudiée présents dans le dernier texte avec leur sens dans votre langue maternelle.\nQuiz - Pratiquer le vocabulaire du dernier texte."
  },
  German: {
    targetPrompt: "Super! Deine Muttersprache ist {language}.\n\nWelche Sprache möchtest du lernen?",
    lengthPrompt: "Wie möchtest du die Textlänge festlegen?",
    sentenceOption: "Anzahl der Sätze",
    wordOption: "Ungefähre Wortanzahl",
    askSentences: "Wie viele Sätze soll der Text enthalten?\n\nWähle eine Zahl zwischen {min} und {max}.",
    askWords: "Wie viele Wörter soll der Text ungefähr enthalten?\n\nWähle eine Zahl zwischen {min} und {max}.",
    invalidNumber: "Bitte gib eine gültige ganze Zahl ein.",
    sentenceRange: "Bitte gib eine Zahl zwischen {min} und {max} ein.",
    wordRange: "Bitte gib eine Zahl zwischen {min} und {max} ein.",
    generating: "Ich suche ein zufälliges Thema und schreibe deinen Text...",
    improving: "Dein Text wird verbessert...",
    paymentError: "OpenRouter konnte den Text nicht erstellen, da das API-Konto kein verfügbares Guthaben hat. Lade dein OpenRouter-Konto auf und versuche es erneut.",
    generationError: "Beim Erstellen des Textes ist ein Fehler aufgetreten. Bitte versuche es später erneut.",
    wait: "Bitte warte! Ich erstelle bereits deinen Text.",
    firstText: "Bitte erstelle zuerst mit /start deinen ersten Text.",
    newText: "🔄 Neuer Text",
    improve: "📈 Verbessern",
    settings: "⚙️ Einstellungen ändern",
    settingsPrompt: "Richten wir deine Sprachen erneut ein.\n\nWas ist deine Muttersprache?",
    help: "LanguageFlow-Hilfe\n\n/start - Bot starten oder neu starten\n/help - Diese Hilfe anzeigen\n\nNeuer Text - Einen Text zu einem neuen Thema erstellen.\nVerbessern - Den Anteil der Lernsprache schrittweise erhöhen.\nÜbersetzen - Wörter aus der Lernsprache im letzten Text mit ihrer Bedeutung in deiner Muttersprache anzeigen.\nQuiz - Vokabeln aus dem letzten Text üben."
  },
  Italian: {
    targetPrompt: "Ottimo! La tua lingua madre è {language}.\n\nQuale lingua vorresti imparare?",
    lengthPrompt: "Come vuoi stabilire la lunghezza del testo?",
    sentenceOption: "Numero di frasi",
    wordOption: "Numero approssimativo di parole",
    askSentences: "Quante frasi deve contenere il testo?\n\nScegli un numero tra {min} e {max}.",
    askWords: "Quante parole circa deve contenere il testo?\n\nScegli un numero tra {min} e {max}.",
    invalidNumber: "Inserisci un numero intero valido.",
    sentenceRange: "Inserisci un numero tra {min} e {max}.",
    wordRange: "Inserisci un numero tra {min} e {max}.",
    generating: "Sto scegliendo un argomento casuale e creando il testo...",
    improving: "Sto migliorando il tuo testo...",
    paymentError: "OpenRouter non ha potuto generare il testo perché l'account API non ha credito disponibile. Aggiungi credito al tuo account OpenRouter e riprova.",
    generationError: "Si è verificato un errore durante la creazione del testo. Riprova più tardi.",
    wait: "Attendi! Sto già creando il tuo testo.",
    firstText: "Crea prima il tuo primo testo con /start.",
    newText: " Nuovo testo",
    improve: "Migliora",
    settings: "Modifica impostazioni",
    settingsPrompt: "Configuriamo di nuovo le lingue.\n\nQual è la tua lingua madre?",
    help: "Guida LanguageFlow\n\n/start - Avvia o riavvia il bot\n/help - Mostra questa guida\n\nNuovo testo - Crea un testo su un nuovo argomento.\nMigliora - Aumenta gradualmente la presenza della lingua che studi.\nTraduci - Mostra le parole della lingua che studi presenti nell'ultimo testo con il loro significato nella tua lingua madre.\nQuiz - Esercitati con le parole dell'ultimo testo."
  },
  Japanese: {
    targetPrompt: "いいですね！母語は{language}ですね。\n\nどの言語を学びたいですか？",
    lengthPrompt: "文章の長さをどのように指定しますか？",
    sentenceOption: "文の数",
    wordOption: "おおよその単語数",
    askSentences: "文章は何文にしますか？\n\n{min}〜{max}の数字を入力してください。",
    askWords: "文章はおよそ何語にしますか？\n\n{min}〜{max}の数字を入力してください。",
    invalidNumber: "有効な整数を入力してください。",
    sentenceRange: "{min}〜{max}の数字を入力してください。",
    wordRange: "{min}〜{max}の数字を入力してください。",
    generating: "ランダムなテーマを選んで文章を作成しています...",
    improving: "文章を改善しています...",
    paymentError: "OpenRouterのAPIアカウントに利用可能な残高がないため、文章を作成できませんでした。アカウントにチャージして、もう一度お試しください。",
    generationError: "文章の作成中にエラーが発生しました。しばらくしてからもう一度お試しください。",
    wait: "文章を作成中です。少々お待ちください。",
    firstText: "まず /start から最初の文章を作成してください。",
    newText: "🔄 新しい文章",
    improve: "📈 改善する",
    settings: "⚙️ 設定を変更",
    settingsPrompt: "言語をもう一度設定しましょう。\n\n母語は何ですか？",
    help: "LanguageFlow ヘルプ\n\n/start - ボットを開始または再起動\n/help - このヘルプを表示\n\n新しい文章 - 新しいテーマで文章を作成します。\n改善する - 学習中の言語の割合を段階的に増やします。\n翻訳 - 最新の文章に含まれる学習言語の単語と母語での意味を表示します。\nテスト - 最新の文章の語彙を練習します。"
  },
  Korean: {
    targetPrompt: "좋아요! 모국어는 {language}입니다.\n\n어떤 언어를 배우고 싶으신가요?",
    lengthPrompt: "글의 길이를 어떻게 정할까요?",
    sentenceOption: "문장 수",
    wordOption: "대략적인 단어 수",
    askSentences: "글에 문장을 몇 개 넣을까요?\n\n{min}에서 {max} 사이의 숫자를 입력하세요.",
    askWords: "글에 단어를 대략 몇 개 넣을까요?\n\n{min}에서 {max} 사이의 숫자를 입력하세요.",
    invalidNumber: "올바른 정수를 입력해 주세요.",
    sentenceRange: "{min}에서 {max} 사이의 숫자를 입력해 주세요.",
    wordRange: "{min}에서 {max} 사이의 숫자를 입력해 주세요.",
    generating: "무작위 주제를 골라 글을 만들고 있어요...",
    improving: "글을 개선하고 있어요...",
    paymentError: "OpenRouter API 계정에 사용 가능한 잔액이 없어 글을 만들지 못했습니다. OpenRouter 계정에 크레딧을 충전한 후 다시 시도해 주세요.",
    generationError: "글을 생성하는 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
    wait: "잠시만 기다려 주세요. 이미 글을 만들고 있어요.",
    firstText: "먼저 /start를 사용해 첫 글을 만들어 주세요.",
    newText: "🔄 새 글",
    improve: "📈 개선",
    settings: "⚙️ 설정 변경",
    settingsPrompt: "언어를 다시 설정할게요.\n\n모국어가 무엇인가요?",
    help: "LanguageFlow 도움말\n\n/start - 봇 시작 또는 재시작\n/help - 도움말 표시\n\n새 글 - 새로운 주제로 글을 만듭니다.\n개선 - 학습 언어의 비율을 점차 높입니다.\n번역 - 최신 글에 포함된 학습 언어 단어와 모국어 뜻을 표시합니다.\n퀴즈 - 최신 글의 어휘를 연습합니다."
  },
  Chinese: {
    targetPrompt: "太好了！您的母语是{language}。\n\n您想学习哪种语言？",
    lengthPrompt: "您想如何设定文本长度？",
    sentenceOption: "句子数量",
    wordOption: "大约的单词数量",
    askSentences: "文本需要包含多少个句子？\n\n请输入 {min} 到 {max} 之间的数字。",
    askWords: "文本大约需要多少个单词？\n\n请输入 {min} 到 {max} 之间的数字。",
    invalidNumber: "请输入有效的整数。",
    sentenceRange: "请输入 {min} 到 {max} 之间的数字。",
    wordRange: "请输入 {min} 到 {max} 之间的数字。",
    generating: "正在选择随机主题并撰写文本...",
    improving: "正在改进您的文本...",
    paymentError: "OpenRouter API 账户余额不足，无法生成文本。请为 OpenRouter 账户充值后重试。",
    generationError: "生成文本时出错，请稍后重试。",
    wait: "请稍等，正在为您生成文本。",
    firstText: "请先使用 /start 生成第一篇文本。",
    newText: "🔄 新文本",
    improve: "📈 改进",
    settings: "⚙️ 更改设置",
    settingsPrompt: "让我们重新设置语言。\n\n您的母语是什么？",
    help: "LanguageFlow 帮助\n\n/start - 启动或重启机器人\n/help - 显示此帮助\n\n新文本 - 创建全新主题的文本。\n改进 - 逐步增加学习语言的比例。\n翻译 - 列出最新文本中的学习语言词汇及其母语释义。\n测验 - 练习最新文本中的词汇。"
  },
  Arabic: {
    targetPrompt: "رائع! لغتك الأم هي {language}.\n\nما اللغة التي ترغب في تعلمها؟",
    lengthPrompt: "كيف تود تحديد طول النص؟",
    sentenceOption: "عدد الجمل",
    wordOption: "عدد الكلمات التقريبي",
    askSentences: "كم جملة تريد أن يحتوي النص؟\n\nاختر رقمًا بين {min} و{max}.",
    askWords: "كم كلمة تقريبًا تريد أن يحتوي النص؟\n\nاختر رقمًا بين {min} و{max}.",
    invalidNumber: "يرجى إدخال عدد صحيح صالح.",
    sentenceRange: "يرجى إدخال رقم بين {min} و{max}.",
    wordRange: "يرجى إدخال رقم بين {min} و{max}.",
    generating: "جارٍ اختيار موضوع عشوائي وإنشاء النص...",
    improving: "جارٍ تحسين النص...",
    paymentError: "تعذّر على OpenRouter إنشاء النص لعدم وجود رصيد متاح في حساب API. أضف رصيدًا إلى حساب OpenRouter ثم حاول مجددًا.",
    generationError: "حدث خطأ أثناء إنشاء النص. يرجى المحاولة لاحقًا.",
    wait: "يرجى الانتظار، جارٍ إنشاء النص بالفعل.",
    firstText: "يرجى إنشاء النص الأول باستخدام /start.",
    newText: "🔄 نص جديد",
    improve: "📈 تحسين",
    settings: "⚙️ تغيير الإعدادات",
    settingsPrompt: "لنعِد إعداد اللغات.\n\nما لغتك الأم؟",
    help: "مساعدة LanguageFlow\n\n/start - بدء الروبوت أو إعادة تشغيله\n/help - عرض هذه المساعدة\n\nنص جديد - إنشاء نص بموضوع جديد.\nتحسين - زيادة نسبة اللغة التي تتعلمها تدريجيًا.\nترجمة - عرض كلمات لغة التعلّم الواردة في أحدث نص مع معانيها بلغتك الأم.\nاختبار - التدرّب على مفردات أحدث نص."
  },
  Turkish: {
    targetPrompt: "Harika! Ana diliniz {language}.\n\nHangi dili öğrenmek istersiniz?",
    lengthPrompt: "Metin uzunluğunu nasıl belirlemek istersiniz?",
    sentenceOption: "Cümle sayısı",
    wordOption: "Yaklaşık kelime sayısı",
    askSentences: "Metin kaç cümle içermeli?\n\n{min} ile {max} arasında bir sayı seçin.",
    askWords: "Metin yaklaşık kaç kelime içermeli?\n\n{min} ile {max} arasında bir sayı seçin.",
    invalidNumber: "Lütfen geçerli bir tam sayı girin.",
    sentenceRange: "Lütfen {min} ile {max} arasında bir sayı girin.",
    wordRange: "Lütfen {min} ile {max} arasında bir sayı girin.",
    generating: "Rastgele bir konu seçiliyor ve metniniz oluşturuluyor...",
    improving: "Metniniz geliştiriliyor...",
    paymentError: "OpenRouter, API hesabında kullanılabilir bakiye olmadığı için metin oluşturamadı. OpenRouter hesabınıza kredi ekleyip tekrar deneyin.",
    generationError: "Metin oluşturulurken bir hata oluştu. Lütfen daha sonra tekrar deneyin.",
    wait: "Lütfen bekleyin! Metniniz zaten oluşturuluyor.",
    firstText: "Lütfen önce /start ile ilk metninizi oluşturun.",
    newText: "🔄 Yeni metin",
    improve: "📈 Geliştir",
    settings: "⚙️ Ayarları değiştir",
    settingsPrompt: "Dilleri yeniden ayarlayalım.\n\nAna diliniz nedir?",
    help: "LanguageFlow Yardım\n\n/start - Botu başlat veya yeniden başlat\n/help - Bu yardımı göster\n\nYeni metin - Yeni bir konuda metin oluştur.\nGeliştir - Öğrendiğin dilin oranını kademeli olarak artır.\nÇevir - Son metindeki öğrenilen dil kelimelerini ana dilindeki anlamlarıyla listele.\nTest - Son metindeki kelimeleri çalış."
  },
  Thai: {
    targetPrompt: "เยี่ยมเลย! ภาษาแม่ของคุณคือ{language}\n\nคุณต้องการเรียนภาษาอะไร?",
    lengthPrompt: "ต้องการกำหนดความยาวของข้อความอย่างไร?",
    sentenceOption: "จำนวนประโยค",
    wordOption: "จำนวนคำโดยประมาณ",
    askSentences: "ต้องการให้ข้อความมีกี่ประโยค?\n\nเลือกตัวเลขระหว่าง {min} ถึง {max}",
    askWords: "ต้องการให้ข้อความมีประมาณกี่คำ?\n\nเลือกตัวเลขระหว่าง {min} ถึง {max}",
    invalidNumber: "โปรดป้อนจำนวนเต็มที่ถูกต้อง",
    sentenceRange: "โปรดป้อนตัวเลขระหว่าง {min} ถึง {max}",
    wordRange: "โปรดป้อนตัวเลขระหว่าง {min} ถึง {max}",
    generating: "กำลังสุ่มหัวข้อและสร้างข้อความ...",
    improving: "กำลังปรับปรุงข้อความของคุณ...",
    paymentError: "OpenRouter สร้างข้อความไม่ได้เนื่องจากบัญชี API มียอดเงินไม่เพียงพอ โปรดเติมเครดิตในบัญชี OpenRouter แล้วลองอีกครั้ง",
    generationError: "เกิดข้อผิดพลาดขณะสร้างข้อความ โปรดลองอีกครั้งในภายหลัง",
    wait: "โปรดรอสักครู่ กำลังสร้างข้อความอยู่",
    firstText: "โปรดสร้างข้อความแรกด้วยคำสั่ง /start",
    newText: "🔄 ข้อความใหม่",
    improve: "📈 ปรับปรุง",
    settings: "⚙️ เปลี่ยนการตั้งค่า",
    settingsPrompt: "มาตั้งค่าภาษาใหม่กัน\n\nภาษาแม่ของคุณคือภาษาอะไร?",
    help: "ช่วยเหลือ LanguageFlow\n\n/start - เริ่มหรือเริ่มบอตใหม่\n/help - แสดงข้อความช่วยเหลือนี้\n\nข้อความใหม่ - สร้างข้อความในหัวข้อใหม่\nปรับปรุง - เพิ่มสัดส่วนภาษาที่กำลังเรียนทีละน้อย\nแปล - แสดงคำศัพท์ภาษาที่กำลังเรียนจากข้อความล่าสุดพร้อมความหมายในภาษาแม่\nทดสอบ - ฝึกคำศัพท์จากข้อความล่าสุด"
  },
  Portuguese: {
    targetPrompt: "Ótimo! Seu idioma nativo é {language}.\n\nQual idioma você gostaria de aprender?",
    lengthPrompt: "Como você quer definir o tamanho do texto?",
    sentenceOption: "Número de frases",
    wordOption: "Número aproximado de palavras",
    askSentences: "Quantas frases o texto deve conter?\n\nEscolha um número entre {min} e {max}.",
    askWords: "Aproximadamente quantas palavras o texto deve conter?\n\nEscolha um número entre {min} e {max}.",
    invalidNumber: "Digite um número inteiro válido.",
    sentenceRange: "Digite um número entre {min} e {max}.",
    wordRange: "Digite um número entre {min} e {max}.",
    generating: "Escolhendo um tema aleatório e criando seu texto...",
    improving: "Melhorando seu texto...",
    paymentError: "A OpenRouter não conseguiu gerar o texto porque a conta da API não tem saldo disponível. Adicione créditos à sua conta OpenRouter e tente novamente.",
    generationError: "Ocorreu um erro ao gerar o texto. Tente novamente daqui a pouco.",
    wait: "Aguarde! Já estou gerando seu texto.",
    firstText: "Gere seu primeiro texto usando /start.",
    newText: " Novo texto",
    improve: " Melhorar",
    settings: " Alterar configurações",
    settingsPrompt: "Vamos configurar os idiomas novamente.\n\nQual é seu idioma nativo?",
    help: "Ajuda do LanguageFlow\n\n/start - Iniciar ou reiniciar o bot\n/help - Mostrar esta ajuda\n\nNovo texto - Criar um texto sobre um novo tema.\nMelhorar - Aumentar gradualmente a presença do idioma que você está aprendendo.\nTraduzir - Listar palavras do idioma que você está aprendendo presentes no último texto com seus significados no seu idioma nativo.\nTeste - Praticar vocabulário do último texto."
  }
};

function t(ctx, key, values = {}) {
  const locale = messages[ctx.session?.nativeLanguage] || messages.English;
  return (locale[key] || messages.English[key]).replace(
    /\{(\w+)\}/g,
    (match, name) => values[name] ?? match
  );
}

const nativeButtonLabels = {
  English: { translate: "🌐 Translate", test: "🧠 Test", next: "Next question", finish: "Finish test" },
  Russian: { translate: "🌐 Перевести", test: "🧠 Тест", next: "Следующий вопрос", finish: "Завершить тест" },
  Uzbek: { translate: "🌐 Tarjima", test: "🧠 Test", next: "Keyingi savol", finish: "Testni tugatish" },
  Spanish: { translate: "🌐 Traducir", test: "🧠 Prueba", next: "Siguiente pregunta", finish: "Terminar prueba" },
  French: { translate: "🌐 Traduire", test: "🧠 Quiz", next: "Question suivante", finish: "Terminer le quiz" },
  German: { translate: "🌐 Übersetzen", test: "🧠 Quiz", next: "Nächste Frage", finish: "Quiz beenden" },
  Italian: { translate: "🌐 Traduci", test: "🧠 Quiz", next: "Domanda successiva", finish: "Termina il quiz" },
  Japanese: { translate: "🌐 翻訳", test: "🧠 テスト", next: "次の問題", finish: "テストを終了" },
  Korean: { translate: "🌐 번역", test: "🧠 퀴즈", next: "다음 문제", finish: "퀴즈 종료" },
  Chinese: { translate: "🌐 翻译", test: "🧠 测验", next: "下一题", finish: "结束测验" },
  Arabic: { translate: "🌐 ترجمة", test: "🧠 اختبار", next: "السؤال التالي", finish: "إنهاء الاختبار" },
  Turkish: { translate: "🌐 Çevir", test: "🧠 Test", next: "Sonraki soru", finish: "Testi bitir" },
  Thai: { translate: "🌐 แปล", test: "🧠 ทดสอบ", next: "คำถามถัดไป", finish: "จบแบบทดสอบ" },
  Portuguese: { translate: "🌐 Traduzir", test: "🧠 Teste", next: "Próxima pergunta", finish: "Terminar teste" }
};

bot.use(session());
function languageKeyboard(type, excluded = null) {
  const available = languages.filter(
    language => language !== excluded
  );

  const buttons = available.map(language =>
    Markup.button.callback(
      language,
      `${type}:${language}`
    )
  );

  return Markup.inlineKeyboard(buttons, {
    columns: 2
  });
}

function mainKeyboard(ctx) {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback(t(ctx, "newText"), "new_text"),
      Markup.button.callback(t(ctx, "improve"), "improve")
    ],
    [
      Markup.button.callback(
        nativeButtonLabels[ctx.session.nativeLanguage]?.translate || "🌐 Translate",
        "translate"
      )
    ],
    [
      Markup.button.callback(
        nativeButtonLabels[ctx.session.nativeLanguage]?.test || "🧠 Test",
        "test"
      )
    ]
  ]);
}

async function requestOpenRouter(prompt, options = {}) {
  const request = {
    model: MODEL,
    messages: [{ role: "user", content: prompt }],
    temperature: options.temperature ?? 0.2,
    max_completion_tokens: options.maxCompletionTokens ?? 3000
  };

  if (options.responseFormat) {
    request.response_format = options.responseFormat;
  }

  const response = await axios.post(
    OPENROUTER_API_URL,
    request,
    {
      headers: {
        "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.OPENROUTER_REFERRER || "http://localhost",
        "X-Title": "LanguageFlow"
      },
      timeout: 60000
    }
  );

  const result = response.data?.choices?.[0]?.message?.content?.trim();
  if (!result) {
    throw new Error("OpenRouter returned an empty response.");
  }

  return result;
}

bot.start(async (ctx) => {
  ctx.session = {};

  await ctx.reply(
    "Welcome to LanguageFlow!\n\n" +
    "I'll help you learn a new language through " +
    "interesting texts that naturally combine two languages.\n\n" +
    "First, what's your native language?",
    languageKeyboard("native")
  );

  ctx.session.step = "native";
});
bot.action(/^native:(.+)$/, async (ctx) => {
  await ctx.answerCbQuery();

  const language = ctx.match[1];

  ctx.session.nativeLanguage = language;
  ctx.session.step = "target";

  await ctx.editMessageText(
    t(ctx, "targetPrompt", { language }),
    languageKeyboard("target", language)
  );
});
bot.action(/^target:(.+)$/, async (ctx) => {
  await ctx.answerCbQuery();

  const language = ctx.match[1];

  ctx.session.targetLanguage = language;
  ctx.session.step = "length_type";

  await ctx.editMessageText(
    `${language}!\n\n${t(ctx, "lengthPrompt")}`,
    Markup.inlineKeyboard([
      [
        Markup.button.callback(
          t(ctx, "sentenceOption"),
          "length:sentences"
        )
      ],
      [
        Markup.button.callback(
          t(ctx, "wordOption"),
          "length:words"
        )
      ]
    ])
  );
});
bot.action(/^length:(sentences|words)$/, async (ctx) => {
  await ctx.answerCbQuery();

  const type = ctx.match[1];

  ctx.session.lengthType = type;
  ctx.session.step = "length_value";

  if (type === "sentences") {
    await ctx.editMessageText(
      t(ctx, "askSentences", { min: 3, max: 50 })
    );
  } else {
    await ctx.editMessageText(
      t(ctx, "askWords", { min: 30, max: 1000 })
    );
  }
});
async function generateText(ctx, improve = false) {

  const {
    nativeLanguage,
    targetLanguage,
    lengthType,
    lengthValue,
    previousText,
    improveCount
  } = ctx.session;

  let prompt;

  if (!improve) {

    const lengthInstruction =
      lengthType === "sentences"
        ? `Write exactly ${lengthValue} sentences.`
        : `Write approximately ${lengthValue} words.`;

    prompt = `
You are an expert multilingual language-learning writer.

Create a completely random, interesting, coherent text.

LANGUAGE SETTINGS:
- Native language: ${nativeLanguage}
- Learning language: ${targetLanguage}

IMPORTANT LANGUAGE MIXING RULES:

1. Approximately 40% of the text must be in ${targetLanguage}.
2. Approximately 60% must be in ${nativeLanguage}.
3. Mix both languages naturally WITHIN sentences.
4. Do NOT alternate entire paragraphs or sentences between languages.
5. The text must feel like one continuous, natural conversation or story.
6. Use ${nativeLanguage} for the main sentence structure.
7. Naturally incorporate ${targetLanguage} words and expressions.
8. Preserve grammar and make the text easy to understand.
9. Do not translate the same sentence twice.
10. Do not add translations, explanations, titles about the languages, or vocabulary lists.

TOPIC:
Choose a completely random topic yourself.
It can be about travel, science, everyday life, history, technology,
food, friendships, nature, interesting events, or anything else.

LENGTH:
${lengthInstruction}

DIFFICULTY:
Use understandable, everyday vocabulary.
Avoid unnecessarily complicated expressions.

The result must sound like a real person speaking naturally.

Return ONLY the generated text.
`;

  } else {
    const improvementNumber = (improveCount || 0) + 1;
    const targetShare = improvementNumber >= 6
      ? 50
      : Math.min(48, 40 + improvementNumber * 2);
    const immersionInstructions = improvementNumber >= 9
      ? `Write the entire text in ${targetLanguage}. Translate every remaining ${nativeLanguage} word or sentence into natural ${targetLanguage}. The result must be 100% in ${targetLanguage}, except proper names and unavoidable loanwords.`
      : `Aim for approximately ${targetShare}% of the text in ${targetLanguage} and the rest in ${nativeLanguage}. Add 3-4 new meaningful words or short expressions in ${targetLanguage}. Gradually replace suitable ${nativeLanguage} words with natural ${targetLanguage} equivalents.`;

    prompt = `
You are an expert language-learning writer.

Your task is to improve an existing text while following the current immersion level.

NATIVE LANGUAGE: ${nativeLanguage}
LEARNING LANGUAGE: ${targetLanguage}

PREVIOUS TEXT:
${previousText}

IMPROVEMENT LEVEL:
${improvementNumber}

INSTRUCTIONS:

1. Preserve the original story, topic, characters, and meaning.
2. Keep the same approximate length.
3. ${immersionInstructions}
4. Maintain natural grammar and sentence structure.
5. Keep the text seamless and easy to read.
6. Do not add a vocabulary list, explanations, or unrelated information.

Return ONLY the improved text.
`;
  }

  const result = await requestOpenRouter(prompt);

  ctx.session.previousText = result;
  ctx.session.activeQuiz = null;

  if (!improve) {
    ctx.session.improveCount = 0;
  } else {
    ctx.session.improveCount =
      (ctx.session.improveCount || 0) + 1;
  }

  return result;
}

async function translateLatestText(ctx) {
  if (ctx.session.busy) {
    return ctx.reply(t(ctx, "wait"));
  }

  ctx.session.busy = true;
  try {
    await ctx.reply(t(ctx, "translateLoading"));
    const vocabularyList = await requestOpenRouter(`
Extract meaningful words and short expressions written in ${ctx.session.targetLanguage}
from the text below. Do not translate or rewrite the full text. For each item,
give its meaning or a natural synonym in ${ctx.session.nativeLanguage}.
Include only items that actually appear in the text. Return only a plain list,
one item per line, using exactly this format:
${ctx.session.targetLanguage} word - ${ctx.session.nativeLanguage} meaning or synonym
Do not add a title, introduction, explanation, or any other text.

TEXT:
${ctx.session.previousText}
`, { temperature: 0.2 });

    const chunks = vocabularyList.match(/[\s\S]{1,3900}/g) || [];
    for (let i = 0; i < chunks.length; i++) {
      await ctx.reply(
        chunks[i],
        i === chunks.length - 1 ? mainKeyboard(ctx) : undefined
      );
    }
  } catch (error) {
    logGenerationError(error, "Translation error:");
    await ctx.reply(t(ctx, generationErrorKey(error)));
  } finally {
    ctx.session.busy = false;
  }
}

async function sendQuizQuestion(ctx) {
  if (ctx.session.busy) {
    return ctx.reply(t(ctx, "wait"));
  }

  ctx.session.busy = true;
  try {
    await ctx.reply(t(ctx, "testLoading"));
    const response = await requestOpenRouter(`
Create one multiple-choice vocabulary question based only on the text below.
Ask in ${ctx.session.nativeLanguage} what a meaningful word or short expression
from the text means. Provide four distinct answer choices in ${ctx.session.targetLanguage}
and identify the correct choice using a zero-based index.
Return a JSON object with exactly these fields:
{"question":"...","options":["...","...","...","..."],"correctIndex":0}
Do not include markdown or any text outside the JSON object.

TEXT:
${ctx.session.previousText}
`, {
      temperature: 0.2,
      maxCompletionTokens: 500,
      responseFormat: { type: "json_object" }
    });

    let quiz;
    try {
      quiz = JSON.parse(response);
    } catch (error) {
      throw new Error("OpenRouter returned invalid quiz JSON.", { cause: error });
    }

    if (
      typeof quiz.question !== "string" ||
      !quiz.question.trim() ||
      !Array.isArray(quiz.options) ||
      quiz.options.length !== 4 ||
      quiz.options.some(option => typeof option !== "string" || !option.trim()) ||
      new Set(quiz.options.map(option => option.trim())).size !== 4 ||
      !Number.isInteger(quiz.correctIndex) ||
      quiz.correctIndex < 0 ||
      quiz.correctIndex > 3
    ) {
      throw new Error("OpenRouter returned an invalid quiz question.");
    }

    ctx.session.activeQuiz = {
      question: quiz.question.trim(),
      options: quiz.options.map(option => option.trim()),
      correctIndex: quiz.correctIndex,
      answered: false
    };

    await ctx.reply(
      ctx.session.activeQuiz.question,
      Markup.inlineKeyboard(
        ctx.session.activeQuiz.options.map((option, index) => [
          Markup.button.callback(option, `quiz:answer:${index}`)
        ])
      )
    );
  } catch (error) {
    logGenerationError(error, "Quiz error:");
    await ctx.reply(t(ctx, generationErrorKey(error)));
  } finally {
    ctx.session.busy = false;
  }
}

function logGenerationError(error, label) {
  const status = axios.isAxiosError(error) ? error.response?.status : undefined;
  const apiErrorCode = axios.isAxiosError(error)
    ? error.response?.data?.error?.code
    : undefined;
  console.error(label, {
    status,
    apiErrorCode,
    message: error instanceof Error ? error.message : String(error)
  });
}

function generationErrorKey(error) {
  const status = axios.isAxiosError(error) ? error.response?.status : undefined;
  const apiErrorCode = axios.isAxiosError(error)
    ? error.response?.data?.error?.code
    : undefined;

  return status === 402 || apiErrorCode === "insufficient_quota"
    ? "paymentError"
    : "generationError";
}

async function createAndSendText(ctx, improve = false) {

  if (ctx.session.busy) {
    return ctx.reply(
      t(ctx, "wait")
    );
  }

  ctx.session.busy = true;

  try {

    await ctx.reply(
      t(ctx, improve ? "improving" : "generating")
    );

    const text = await generateText(ctx, improve);

    const header = ctx.session.improveCount >= 9
      ? `${ctx.session.targetLanguage}\n\n`
      : `${ctx.session.targetLanguage} + ` +
        `${ctx.session.nativeLanguage}\n\n`;

    const fullText = header + text;

    // Telegram messages have a 4096-character limit.
    const chunks = fullText.match(/[\s\S]{1,3900}/g) || [];

    for (let i = 0; i < chunks.length; i++) {

      const isLast = i === chunks.length - 1;

      await ctx.reply(
        chunks[i],
        isLast ? mainKeyboard(ctx) : undefined
      );
    }

  } catch (error) {
    logGenerationError(error, "Generation error:");
    await ctx.reply(t(ctx, generationErrorKey(error)));

  } finally {
    ctx.session.busy = false;
  }
}
bot.on("text", async (ctx) => {

  if (ctx.message.text.startsWith("/")) return;

  if (ctx.session.step !== "length_value") {
    return;
  }

  const value = Number(ctx.message.text);

  if (!Number.isInteger(value)) {
    return ctx.reply(t(ctx, "invalidNumber"));
  }

  if (ctx.session.lengthType === "sentences") {

    if (value < 3 || value > 50) {
      return ctx.reply(
        t(ctx, "sentenceRange", { min: 3, max: 50 })
      );
    }

  } else {

    if (value < 30 || value > 1000) {
      return ctx.reply(
        t(ctx, "wordRange", { min: 30, max: 1000 })
      );
    }
  }

  ctx.session.lengthValue = value;
  ctx.session.step = "ready";

  await createAndSendText(ctx, false);
});
bot.action("new_text", async (ctx) => {

  await ctx.answerCbQuery();

  if (!ctx.session.previousText) {
    return ctx.reply(t(ctx, "firstText"));
  }

  ctx.session.improveCount = 0;

  await createAndSendText(ctx, false);
});

// ==========================================
// 12. IMPROVE BUTTON
// ==========================================

bot.action("improve", async (ctx) => {

  await ctx.answerCbQuery();

  if (!ctx.session.previousText) {
    return ctx.reply(t(ctx, "firstText"));
  }

  await createAndSendText(ctx, true);
});

bot.action("translate", async (ctx) => {
  await ctx.answerCbQuery();

  if (!ctx.session.previousText) {
    return ctx.reply(t(ctx, "firstText"));
  }

  await translateLatestText(ctx);
});

bot.action("test", async (ctx) => {
  await ctx.answerCbQuery();

  if (!ctx.session.previousText) {
    return ctx.reply(t(ctx, "firstText"));
  }

  await sendQuizQuestion(ctx);
});

bot.action(/^quiz:answer:([0-3])$/, async (ctx) => {
  await ctx.answerCbQuery();

  const quiz = ctx.session.activeQuiz;
  if (!quiz || quiz.answered) return;

  const selectedIndex = Number(ctx.match[1]);
  quiz.answered = true;

  const feedback = selectedIndex === quiz.correctIndex
    ? t(ctx, "testCorrect")
    : t(ctx, "testIncorrect", { answer: quiz.options[quiz.correctIndex] });

  await ctx.editMessageText(
    `${quiz.question}\n\n${feedback}`,
    Markup.inlineKeyboard([
      [
        Markup.button.callback(
          nativeButtonLabels[ctx.session.nativeLanguage]?.next || t(ctx, "testNext"),
          "quiz:next"
        )
      ],
      [
        Markup.button.callback(
          nativeButtonLabels[ctx.session.nativeLanguage]?.finish || t(ctx, "testFinish"),
          "quiz:finish"
        )
      ]
    ])
  );
});

bot.action("quiz:next", async (ctx) => {
  await ctx.answerCbQuery();
  ctx.session.activeQuiz = null;
  await sendQuizQuestion(ctx);
});

bot.action("quiz:finish", async (ctx) => {
  await ctx.answerCbQuery();
  ctx.session.activeQuiz = null;
  await ctx.editMessageText(t(ctx, "testFinished"));
});

// ==========================================
// 13. SETTINGS
// ==========================================

bot.action("settings", async (ctx) => {

  await ctx.answerCbQuery();

  const nativeLanguage = ctx.session.nativeLanguage;
  ctx.session = { nativeLanguage };

  ctx.session.step = "native";

  await ctx.reply(
    t(ctx, "settingsPrompt"),
    languageKeyboard("native")
  );
});

// ==========================================
// 14. HELP COMMAND
// ==========================================

bot.help(async (ctx) => {

  await ctx.reply(
    t(ctx, "help")
  );
});
bot.catch((error, ctx) => {

  console.error(
    `Error for user ${ctx.from?.id}:`,
    error
  );
});
bot.launch();
console.log(`LanguageFlow bot is running with OpenRouter (${MODEL}).`);
process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
const http = require("http");
const port = process.env.PORT || 10000;
http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("Bot is running");
}).listen(port, "0.0.0.0", () => {
  console.log(`Health check server listening on port ${port}`);
});